/**
 * Multi-Peer Mesh Connection Manager
 * Coordinates multiple RTCPeerConnections and RTCDataChannels for full-mesh topology.
 * Handles incoming message parsing, security validation, Lamport ordering,
 * deduplication, latency pinging, and peer lifecycle events.
 */

import { PeerConnectionWrapper } from './peerConnection';
import { DataChannelWrapper } from './dataChannel';
import { safeParseIncoming, MESSAGE_TYPES } from '../messaging/messageValidation';
import { lamportClock } from '../messaging/messageOrdering';
import { deduplicationService } from '../messaging/deduplication';
import { saveMessage } from '../storage/messageStorage';
import { handleSyncRequest, handleSyncResponse } from '../messaging/messageSync';

export class ConnectionManager {
  constructor(localProfile, roomId) {
    this.localProfile = localProfile;
    this.roomId = roomId;

    // Map of peerId -> PeerRecord
    this.peers = new Map();

    // Event callbacks
    this.onPeersUpdated = null;
    this.onChatMessage = null;
    this.onFileTransferMessage = null;
    this.onWhiteboardMessage = null;
    this.onSystemMessage = null;
    this.onHistorySyncComplete = null;

    // Latency heartbeat interval
    this.pingInterval = null;
    this.pendingPings = new Map(); // token -> timestamp

    this.startHeartbeat();
  }

  startHeartbeat() {
    this.pingInterval = setInterval(() => {
      this.sendHeartbeatPings();
      this.refreshDiagnostics();
    }, 10000);
  }

  stopHeartbeat() {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  /**
   * Register a new peer connection in the mesh
   */
  addPeer({ peerId, displayName, pcWrapper, channelWrapper, isInitiator }) {
    // If peer already exists, clean up old connection
    if (this.peers.has(peerId)) {
      this.removePeer(peerId);
    }

    const peerRecord = {
      peerId,
      displayName: displayName || 'Anonymous Peer',
      pcWrapper,
      channelWrapper: null,
      isInitiator: !!isInitiator,
      state: 'connecting',
      rttMs: null,
      candidateType: 'unknown',
      isRelayed: false,
      joinedAt: new Date().toISOString()
    };

    this.peers.set(peerId, peerRecord);

    // Setup PC listeners
    pcWrapper.onStateChange = (type, state) => {
      if (type === 'connectionState') {
        if (state === 'connected') {
          peerRecord.state = 'connected';
        } else if (state === 'disconnected' || state === 'failed' || state === 'closed') {
          peerRecord.state = state;
          this.notifySystem(`${peerRecord.displayName} connection ${state}`);
        }
        this.notifyPeersChanged();
      }
    };

    // If channel is already provided (e.g. initiator created it)
    if (channelWrapper) {
      this.attachDataChannel(peerId, channelWrapper);
    } else {
      // Joiner waits for onDataChannel from initiator
      pcWrapper.onDataChannel = (rawChannel) => {
        const wrappedChannel = new DataChannelWrapper(rawChannel);
        this.attachDataChannel(peerId, wrappedChannel);
      };
    }

    this.notifyPeersChanged();
    return peerRecord;
  }

  /**
   * Bind event handlers to a peer's DataChannel
   */
  attachDataChannel(peerId, channelWrapper) {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    peer.channelWrapper = channelWrapper;

    channelWrapper.onOpen = () => {
      peer.state = 'connected';
      this.notifyPeersChanged();
      this.notifySystem(`${peer.displayName} joined the study room`);

      // Exchange peer info
      this.sendTo(peerId, {
        type: MESSAGE_TYPES.PEER_INFO,
        payload: {
          peerId: this.localProfile.peerId,
          displayName: this.localProfile.displayName,
          avatarColor: this.localProfile.avatarColor
        }
      });

      // If we are late joiner or just connected, request history synchronization!
      this.sendTo(peerId, {
        type: MESSAGE_TYPES.SYNC_REQUEST,
        payload: {
          roomId: this.roomId,
          requesterId: this.localProfile.peerId,
          lastKnownLamport: lamportClock.getTime()
        }
      });

      // Also request whiteboard sync
      this.sendTo(peerId, {
        type: MESSAGE_TYPES.WHITEBOARD_SYNC_REQ,
        payload: {
          roomId: this.roomId,
          requesterId: this.localProfile.peerId
        }
      });
    };

    channelWrapper.onClose = () => {
      peer.state = 'disconnected';
      this.notifyPeersChanged();
      this.notifySystem(`${peer.displayName} left the room`);
    };

    channelWrapper.onMessage = (rawData) => {
      this.handleIncomingRawMessage(rawData, peerId);
    };
  }

  /**
   * Process incoming DataChannel messages safely
   */
  async handleIncomingRawMessage(rawData, senderPeerId) {
    const parseResult = safeParseIncoming(rawData, senderPeerId);
    if (!parseResult.valid) {
      console.warn(`[Security] Rejected incoming message from ${senderPeerId}:`, parseResult.error);
      return;
    }

    const { type, payload } = parseResult.data;
    const peer = this.peers.get(senderPeerId);

    switch (type) {
      case MESSAGE_TYPES.CHAT_MESSAGE: {
        // Problem 4: Deduplication
        if (deduplicationService.checkAndRecord(payload.messageId)) {
          // Already seen, drop duplicate
          return;
        }

        // Problem 3: Lamport Clock update
        lamportClock.update(payload.lamportTimestamp);

        // Problem 2: Persist to IndexedDB
        await saveMessage(payload);

        // Forward to UI
        if (this.onChatMessage) {
          this.onChatMessage(payload);
        }
        break;
      }

      case MESSAGE_TYPES.SYNC_REQUEST: {
        // Serve history batches to late joiner
        await handleSyncRequest(payload, (msg) => {
          this.sendTo(senderPeerId, msg);
        });
        break;
      }

      case MESSAGE_TYPES.SYNC_RESPONSE: {
        // Process received history batches
        if (this.onHistorySyncComplete) {
          this.onHistorySyncComplete(payload);
        }
        break;
      }

      case MESSAGE_TYPES.PEER_INFO: {
        if (peer && payload.displayName) {
          peer.displayName = payload.displayName;
          peer.avatarColor = payload.avatarColor;
          this.notifyPeersChanged();
        }
        break;
      }

      case MESSAGE_TYPES.PEER_PING: {
        // Reply immediately with PONG
        this.sendTo(senderPeerId, {
          type: MESSAGE_TYPES.PEER_PONG,
          payload: { token: payload.token }
        });
        break;
      }

      case MESSAGE_TYPES.PEER_PONG: {
        // Compute latency
        const sendTime = this.pendingPings.get(payload.token);
        if (sendTime && peer) {
          peer.rttMs = Math.round(Date.now() - sendTime);
          this.pendingPings.delete(payload.token);
          this.notifyPeersChanged();
        }
        break;
      }

      case MESSAGE_TYPES.FILE_START:
      case MESSAGE_TYPES.FILE_CHUNK:
      case MESSAGE_TYPES.FILE_ACK:
      case MESSAGE_TYPES.FILE_CANCEL: {
        if (this.onFileTransferMessage) {
          this.onFileTransferMessage(type, payload, senderPeerId);
        }
        break;
      }

      case MESSAGE_TYPES.WHITEBOARD_STROKE:
      case MESSAGE_TYPES.WHITEBOARD_STREAM_POINT:
      case MESSAGE_TYPES.WHITEBOARD_CLEAR:
      case MESSAGE_TYPES.WHITEBOARD_SYNC_REQ:
      case MESSAGE_TYPES.WHITEBOARD_SYNC_RES: {
        if (this.onWhiteboardMessage) {
          this.onWhiteboardMessage(type, payload, senderPeerId);
        }
        break;
      }

      default:
        break;
    }
  }

  /**
   * Broadcast message to all connected peers in mesh
   */
  broadcast(envelope) {
    const raw = typeof envelope === 'string' ? envelope : JSON.stringify(envelope);
    let sentCount = 0;

    for (const [peerId, peer] of this.peers.entries()) {
      if (peer.channelWrapper && peer.channelWrapper.readyState === 'open') {
        try {
          peer.channelWrapper.send(raw);
          sentCount += 1;
        } catch (err) {
          console.warn(`Failed to send to peer ${peerId}:`, err);
        }
      }
    }
    return sentCount;
  }

  /**
   * Send message to a specific peer
   */
  sendTo(peerId, envelope) {
    const peer = this.peers.get(peerId);
    if (peer && peer.channelWrapper && peer.channelWrapper.readyState === 'open') {
      const raw = typeof envelope === 'string' ? envelope : JSON.stringify(envelope);
      peer.channelWrapper.send(raw);
      return true;
    }
    return false;
  }

  sendHeartbeatPings() {
    for (const [peerId, peer] of this.peers.entries()) {
      if (peer.channelWrapper && peer.channelWrapper.readyState === 'open') {
        const token = Math.random().toString(36).substring(2, 9);
        this.pendingPings.set(token, Date.now());
        this.sendTo(peerId, {
          type: MESSAGE_TYPES.PEER_PING,
          payload: { token }
        });
      }
    }
  }

  async refreshDiagnostics() {
    for (const [peerId, peer] of this.peers.entries()) {
      if (peer.pcWrapper) {
        const diag = await peer.pcWrapper.getDiagnostics();
        peer.candidateType = diag.localCandidateType;
        peer.isRelayed = diag.isRelayed;
        if (diag.roundTripTimeMs !== null) {
          peer.rttMs = diag.roundTripTimeMs;
        }
      }
    }
    this.notifyPeersChanged();
  }

  removePeer(peerId) {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    if (peer.channelWrapper) peer.channelWrapper.close();
    if (peer.pcWrapper) peer.pcWrapper.close();

    this.peers.delete(peerId);
    this.notifyPeersChanged();
  }

  getConnectedPeersList() {
    return Array.from(this.peers.values()).map(p => ({
      peerId: p.peerId,
      displayName: p.displayName,
      state: p.state,
      rttMs: p.rttMs,
      candidateType: p.candidateType,
      isRelayed: p.isRelayed,
      joinedAt: p.joinedAt,
      isInitiator: p.isInitiator
    }));
  }

  notifyPeersChanged() {
    if (this.onPeersUpdated) {
      this.onPeersUpdated(this.getConnectedPeersList());
    }
  }

  notifySystem(text) {
    if (this.onSystemMessage) {
      this.onSystemMessage(text);
    }
  }

  destroy() {
    this.stopHeartbeat();
    for (const [peerId, peer] of this.peers.entries()) {
      if (peer.channelWrapper) peer.channelWrapper.close();
      if (peer.pcWrapper) peer.pcWrapper.close();
    }
    this.peers.clear();
  }
}
