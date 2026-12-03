/**
 * Global App Context
 * Manages user profile, local IndexedDB state, active study room session,
 * multi-peer connection manager, simulated peer test mode, and global toast notifications.
 */

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { getUserProfile, saveUserProfile, getRecentRooms, saveRoom } from '../services/storage/roomStorage';
import { getMessagesByRoom, saveMessage, getHighestLamportTimestamp } from '../services/storage/messageStorage';
import { ConnectionManager } from '../services/webrtc/connectionManager';
import { lamportClock, sortMessagesDeterministically } from '../services/messaging/messageOrdering';
import { deduplicationService } from '../services/messaging/deduplication';
import { createChatMessage, createSystemMessage } from '../services/messaging/messageService';
import { handleSyncResponse } from '../services/messaging/messageSync';
import { MESSAGE_TYPES } from '../services/messaging/messageValidation';
import { getDB } from '../services/storage/indexedDB';
import { validateFileToTransfer } from '../services/files/fileValidation';
import { FileSender, FileReceiver } from '../services/files/fileTransfer';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  // User profile
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  // Recent rooms
  const [recentRooms, setRecentRooms] = useState([]);

  // Active study room state
  const [activeRoom, setActiveRoom] = useState(null);
  const [connectedPeers, setConnectedPeers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [activeTransfers, setActiveTransfers] = useState({}); // fileId -> { fileName, progress, bytesSent, totalBytes, isOutgoing }

  // Global connection manager instance
  const connectionManagerRef = useRef(null);

  // Whiteboard event listener registry
  const whiteboardListenersRef = useRef(new Set());

  // Active file receivers registry
  const activeReceiversRef = useRef(new Map());

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Initial load: Profile & Recent Rooms
  useEffect(() => {
    async function init() {
      try {
        const user = await getUserProfile();
        setProfile(user);
        const rooms = await getRecentRooms(10);
        setRecentRooms(rooms);
      } catch (err) {
        console.error('Initialization error:', err);
      } finally {
        setProfileLoading(false);
      }
    }
    init();
  }, []);

  const updateProfileName = async (newName) => {
    if (!newName || !newName.trim()) return;
    let currentProfile = profile;
    if (!currentProfile) {
      currentProfile = await getUserProfile();
    }
    const updated = { ...currentProfile, displayName: newName.trim() };
    await saveUserProfile(updated);
    setProfile(updated);
    addToast('Display name updated', 'success');
    return updated;
  };

  /**
   * Helper to attach event listeners to a ConnectionManager instance
   */
  const attachCmListeners = useCallback((cm, rId) => {
    cm.onPeersUpdated = (peersList) => {
      setConnectedPeers(peersList);
    };

    cm.onChatMessage = (chatMsg) => {
      setMessages((prev) => sortMessagesDeterministically([...prev, chatMsg]));
    };

    cm.onSystemMessage = (text) => {
      const sysMsg = createSystemMessage({ roomId: rId, content: text });
      setMessages((prev) => sortMessagesDeterministically([...prev, sysMsg]));
      addToast(text, 'info');
    };

    cm.onHistorySyncComplete = async (syncPayload) => {
      await handleSyncResponse(syncPayload, messages, (mergedMessages, count, batchIdx, totalBatches) => {
        setMessages(mergedMessages);
        addToast(`Synchronised ${count} previous messages (batch ${batchIdx}/${totalBatches})`, 'success');
      });
    };

    cm.onWhiteboardMessage = (type, payload) => {
      whiteboardListenersRef.current.forEach((listener) => {
        listener(type, payload);
      });
    };

    cm.onFileTransferMessage = (type, payload, senderId) => {
      handleIncomingFileMessage(type, payload, senderId);
    };
  }, [messages, addToast]);

  /**
   * File Transfer Handlers
   */
  const handleIncomingFileMessage = async (type, payload, senderId) => {
    if (type === MESSAGE_TYPES.FILE_START) {
      const receiver = new FileReceiver(
        payload,
        (fileId, bytesRecv, totalBytes, progress) => {
          setActiveTransfers((prev) => ({
            ...prev,
            [fileId]: {
              fileName: payload.fileName,
              progress,
              bytes: bytesRecv,
              totalBytes,
              isOutgoing: false
            }
          }));
        },
        (fileId, fileRecord) => {
          setFiles((prev) => [fileRecord, ...prev]);
          setActiveTransfers((prev) => {
            const next = { ...prev };
            delete next[fileId];
            return next;
          });
          activeReceiversRef.current.delete(fileId);
          addToast(`File received: ${payload.fileName}`, 'success');
        },
        (fileId, err) => {
          setActiveTransfers((prev) => {
            const next = { ...prev };
            delete next[fileId];
            return next;
          });
          activeReceiversRef.current.delete(fileId);
          addToast(`File transfer failed: ${err.message}`, 'error');
        }
      );
      activeReceiversRef.current.set(payload.fileId, receiver);
    } else if (type === MESSAGE_TYPES.FILE_CHUNK) {
      const receiver = activeReceiversRef.current.get(payload.fileId);
      if (receiver) {
        receiver.handleChunk(payload);
      }
    } else if (type === MESSAGE_TYPES.FILE_CANCEL) {
      const receiver = activeReceiversRef.current.get(payload.fileId);
      if (receiver) {
        receiver.cancel(payload.reason);
      }
    }
  };

  /**
   * Enter / initialize a study room
   * Supports passing an initial peer connection so WebRTC handshakes are never lost.
   */
  const enterRoom = useCallback(async (roomId, roomName, isCreator = false, initialPeer = null) => {
    let currentProfile = profile;
    if (!currentProfile) {
      currentProfile = await getUserProfile();
      setProfile(currentProfile);
    }
    if (!currentProfile) return;

    // Save room metadata to IndexedDB
    const roomRecord = await saveRoom({
      roomId,
      name: roomName || 'Study Room',
      isCreator
    });
    setActiveRoom(roomRecord);

    // Refresh recent rooms list
    const updatedRooms = await getRecentRooms(10);
    setRecentRooms(updatedRooms);

    // Initialize Lamport clock from highest stored message timestamp
    const highestLamport = await getHighestLamportTimestamp(roomId);
    lamportClock.initialize(highestLamport);

    // Load persisted chat history from IndexedDB (Problem 2: Data retained on refresh)
    const storedMessages = await getMessagesByRoom(roomId);
    const sorted = sortMessagesDeterministically(storedMessages);
    
    // Seed deduplication service
    deduplicationService.seed(sorted.map(m => m.messageId));
    setMessages(sorted);

    // Load stored files from IndexedDB
    try {
      const db = await getDB();
      const storedFiles = await db.getAll('files');
      setFiles(storedFiles.filter(f => !f.roomId || f.roomId === roomId));
    } catch (e) {
      // Ignore
    }

    // Initialize WebRTC Connection Manager if not already active for this room
    if (!connectionManagerRef.current || connectionManagerRef.current.roomId !== roomId) {
      if (connectionManagerRef.current) {
        connectionManagerRef.current.destroy();
      }
      const cm = new ConnectionManager(currentProfile, roomId);
      connectionManagerRef.current = cm;
      attachCmListeners(cm, roomId);
    }

    // If an initial peer connection is provided, register it immediately!
    if (initialPeer && connectionManagerRef.current) {
      connectionManagerRef.current.addPeer(initialPeer);
      setConnectedPeers(connectionManagerRef.current.getConnectedPeersList());
    } else if (connectionManagerRef.current) {
      setConnectedPeers(connectionManagerRef.current.getConnectedPeersList());
    }

    return roomRecord;
  }, [profile, attachCmListeners]);

  /**
   * Register a new peer connection into the active mesh
   */
  const registerPeerConnection = useCallback(({ peerId, displayName, pcWrapper, channelWrapper, isInitiator }) => {
    if (!connectionManagerRef.current && activeRoom && profile) {
      const cm = new ConnectionManager(profile, activeRoom.roomId);
      connectionManagerRef.current = cm;
      attachCmListeners(cm, activeRoom.roomId);
    }

    if (connectionManagerRef.current) {
      const record = connectionManagerRef.current.addPeer({
        peerId,
        displayName,
        pcWrapper,
        channelWrapper,
        isInitiator
      });
      setConnectedPeers(connectionManagerRef.current.getConnectedPeersList());
      return record;
    }
    return null;
  }, [activeRoom, profile, attachCmListeners]);

  /**
   * Connect a Simulated Study Peer (Alice)
   * Perfect for solo testing, evaluating Lamport clocks, file transfers, and whiteboard sync without a second device.
   */
  const connectSimulatedPeer = useCallback(() => {
    if (!connectionManagerRef.current || !activeRoom) {
      addToast('Enter a study room first to connect a test peer', 'warning');
      return;
    }

    const simPeerId = 'sim-peer-alice';
    const simName = 'Alice (Simulated Peer)';

    // Loopback DataChannel simulator
    const loopbackChannel = {
      readyState: 'open',
      bufferedAmount: 0,
      bufferedAmountLowThreshold: 0,
      channel: {
        readyState: 'open',
        bufferedAmount: 0,
        bufferedAmountLowThreshold: 0,
        send: () => {}
      },
      send: (raw) => {
        try {
          const envelope = JSON.parse(raw);
          if (envelope.type === MESSAGE_TYPES.CHAT_MESSAGE) {
            // Reply after brief realistic delay
            setTimeout(() => {
              const replyMsg = createChatMessage({
                roomId: activeRoom.roomId,
                senderId: simPeerId,
                senderName: simName,
                content: `Received! Lamport clock updated to L:${lamportClock.getTime() + 1}. All whiteboard strokes and file transfers stream directly.`
              });
              saveMessage(replyMsg);
              setMessages((prev) => sortMessagesDeterministically([...prev, replyMsg]));
            }, 800);
          } else if (envelope.type === MESSAGE_TYPES.FILE_START) {
            setTimeout(() => {
              addToast(`Alice received file: ${envelope.payload.fileName}`, 'info');
            }, 1000);
          }
        } catch (e) {
          // Ignore
        }
      },
      close: () => {}
    };

    const peerRecord = {
      peerId: simPeerId,
      displayName: simName,
      pcWrapper: null,
      channelWrapper: loopbackChannel,
      isInitiator: false,
      state: 'connected',
      rttMs: 6,
      candidateType: 'host (LAN loopback)',
      isRelayed: false,
      joinedAt: new Date().toISOString()
    };

    connectionManagerRef.current.peers.set(simPeerId, peerRecord);
    setConnectedPeers(connectionManagerRef.current.getConnectedPeersList());

    addToast('Simulated peer Alice connected! Send a message or draw on the whiteboard.', 'success');
    const sysMsg = createSystemMessage({
      roomId: activeRoom.roomId,
      content: `${simName} joined the study room (Test Peer Active)`
    });
    setMessages((prev) => sortMessagesDeterministically([...prev, sysMsg]));

    // Introductory welcome message from Alice
    setTimeout(() => {
      const welcome = createChatMessage({
        roomId: activeRoom.roomId,
        senderId: simPeerId,
        senderName: simName,
        content: 'Hi! I am connected as your test study partner. Try sending a chat message, drawing on the whiteboard, or sharing a lecture slide (PDF)!'
      });
      saveMessage(welcome);
      setMessages((prev) => sortMessagesDeterministically([...prev, welcome]));
    }, 600);
  }, [activeRoom, addToast]);

  const disconnectSimulatedPeer = useCallback(() => {
    if (connectionManagerRef.current && connectionManagerRef.current.peers.has('sim-peer-alice')) {
      connectionManagerRef.current.peers.delete('sim-peer-alice');
      setConnectedPeers(connectionManagerRef.current.getConnectedPeersList());
      addToast('Simulated peer disconnected', 'info');
      if (activeRoom) {
        const sysMsg = createSystemMessage({
          roomId: activeRoom.roomId,
          content: 'Alice (Simulated Peer) left the room'
        });
        setMessages((prev) => sortMessagesDeterministically([...prev, sysMsg]));
      }
    }
  }, [activeRoom, addToast]);

  /**
   * Leave current study room
   */
  const leaveRoom = useCallback(() => {
    if (connectionManagerRef.current) {
      connectionManagerRef.current.destroy();
      connectionManagerRef.current = null;
    }
    setActiveRoom(null);
    setConnectedPeers([]);
    setMessages([]);
    setActiveTransfers({});
  }, []);

  /**
   * Send a chat message
   */
  const sendChatMessage = useCallback(async (content) => {
    if (!activeRoom || !profile) return false;
    try {
      const message = createChatMessage({
        roomId: activeRoom.roomId,
        senderId: profile.peerId,
        senderName: profile.displayName,
        content
      });

      // Persist to local IndexedDB
      await saveMessage(message);

      // Optimistically add to UI state
      setMessages((prev) => sortMessagesDeterministically([...prev, message]));

      // Broadcast to all connected peers over DataChannel
      if (connectionManagerRef.current) {
        connectionManagerRef.current.broadcast({
          type: MESSAGE_TYPES.CHAT_MESSAGE,
          payload: message
        });
      }

      return true;
    } catch (err) {
      addToast(err.message || 'Failed to send message', 'error');
      return false;
    }
  }, [activeRoom, profile, addToast]);

  /**
   * Register a whiteboard event listener
   */
  const registerWhiteboardListener = useCallback((fn) => {
    whiteboardListenersRef.current.add(fn);
    return () => whiteboardListenersRef.current.delete(fn);
  }, []);

  /**
   * Broadcast a whiteboard action
   */
  const broadcastWhiteboardAction = useCallback((envelope) => {
    if (connectionManagerRef.current) {
      connectionManagerRef.current.broadcast(envelope);
    }
  }, []);

  /**
   * Send a file to all connected peers
   */
  const sendFileToPeers = useCallback(async (file) => {
    if (!activeRoom) {
      addToast('Please enter a study room first', 'warning');
      return;
    }

    const validation = validateFileToTransfer(file);
    if (!validation.valid) {
      addToast(validation.error, 'error');
      return;
    }

    const fileId = (crypto.randomUUID ? crypto.randomUUID() : 'file-' + Date.now());

    // 1. Immediately create and persist the sender's own file record
    const blob = file instanceof Blob ? file : new Blob([file], { type: file.type || 'application/octet-stream' });
    const downloadUrl = URL.createObjectURL(blob);
    const localRecord = {
      fileId,
      roomId: activeRoom.roomId,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || 'application/octet-stream',
      createdAt: new Date().toISOString(),
      blob,
      downloadUrl
    };

    try {
      const db = await getDB();
      await db.put('files', localRecord);
    } catch (dbErr) {
      console.warn('Could not persist file to IndexedDB:', dbErr);
    }

    // Add to sender's files state
    setFiles((prev) => [localRecord, ...prev.filter(f => f.fileId !== fileId)]);

    // If no peers are connected yet, inform user that file is saved locally in room
    if (!connectionManagerRef.current || connectedPeers.length === 0) {
      addToast(`"${file.name}" saved in local room storage! Invite a peer or connect Alice to stream it.`, 'info');
      return;
    }

    // 2. Iterate through connected peers and start transfer on each open DataChannel
    let sentToCount = 0;
    for (const [peerId, peer] of connectionManagerRef.current.peers.entries()) {
      if (peer.channelWrapper && peer.channelWrapper.readyState === 'open') {
        const rawDc = peer.channelWrapper.channel || peer.channelWrapper;
        sentToCount += 1;
        const sender = new FileSender(
          file,
          fileId,
          rawDc,
          (fId, bytesSent, totalBytes, progress) => {
            setActiveTransfers((prev) => ({
              ...prev,
              [fId]: {
                fileName: file.name,
                progress,
                bytes: bytesSent,
                totalBytes,
                isOutgoing: true
              }
            }));
          },
          (fId) => {
            setActiveTransfers((prev) => {
              const next = { ...prev };
              delete next[fId];
              return next;
            });
            addToast(`File "${file.name}" sent to ${peer.displayName}!`, 'success');
          },
          (fId, err) => {
            setActiveTransfers((prev) => {
              const next = { ...prev };
              delete next[fId];
              return next;
            });
            addToast(`File transfer failed: ${err.message}`, 'error');
          },
          activeRoom.roomId
        );
        sender.start();
      }
    }

    if (sentToCount === 0) {
      addToast(`"${file.name}" ready in room. Waiting for peer DataChannels to open.`, 'info');
    }
  }, [activeRoom, connectedPeers, addToast]);

  return (
    <AppContext.Provider
      value={{
        profile,
        profileLoading,
        updateProfileName,
        recentRooms,
        activeRoom,
        connectedPeers,
        messages,
        files,
        activeTransfers,
        connectionManager: connectionManagerRef.current,
        registerPeerConnection,
        connectSimulatedPeer,
        disconnectSimulatedPeer,
        enterRoom,
        leaveRoom,
        sendChatMessage,
        sendFileToPeers,
        registerWhiteboardListener,
        broadcastWhiteboardAction,
        toasts,
        addToast,
        removeToast
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
