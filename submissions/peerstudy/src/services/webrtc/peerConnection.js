/**
 * WebRTC PeerConnection Wrapper
 * Handles RTCPeerConnection lifecycle, ICE gathering, candidate negotiation,
 * diagnostics, stats gathering, and ICE restart.
 */

import { getRTCConfiguration, parseCandidateType } from './iceConfig';
import { waitForIceGatheringComplete } from './signaling';

export class PeerConnectionWrapper {
  constructor(options = {}) {
    this.options = options;
    this.config = options.config || getRTCConfiguration();
    this.pc = new RTCPeerConnection(this.config);

    this.localCandidates = [];
    this.remoteCandidates = [];
    this.connectionState = this.pc.connectionState || 'new';
    this.iceConnectionState = this.pc.iceConnectionState || 'new';

    this.onStateChange = options.onStateChange || null;
    this.onDataChannel = options.onDataChannel || null;
    this.onCandidate = options.onCandidate || null;

    this.setupListeners();
  }

  setupListeners() {
    this.pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.localCandidates.push(event.candidate.toJSON());
        if (this.onCandidate) {
          this.onCandidate(event.candidate);
        }
      }
    };

    this.pc.onconnectionstatechange = () => {
      this.connectionState = this.pc.connectionState;
      if (this.onStateChange) {
        this.onStateChange('connectionState', this.pc.connectionState);
      }
    };

    this.pc.oniceconnectionstatechange = () => {
      this.iceConnectionState = this.pc.iceConnectionState;
      if (this.onStateChange) {
        this.onStateChange('iceConnectionState', this.pc.iceConnectionState);
      }
    };

    this.pc.ondatachannel = (event) => {
      if (this.onDataChannel) {
        this.onDataChannel(event.channel);
      }
    };
  }

  createDataChannel(label = 'peerstudy-data', options = { ordered: true }) {
    return this.pc.createDataChannel(label, options);
  }

  /**
   * Create an SDP offer and wait for initial ICE candidate gathering
   */
  async createOffer(offerOptions = {}) {
    const offer = await this.pc.createOffer(offerOptions);
    await this.pc.setLocalDescription(offer);

    // Wait for candidate gathering so invitation token is self-contained
    await waitForIceGatheringComplete(this.pc, 2500);

    return {
      sdp: this.pc.localDescription,
      candidates: this.localCandidates
    };
  }

  /**
   * Create an SDP answer and wait for ICE gathering
   */
  async createAnswer(answerOptions = {}) {
    const answer = await this.pc.createAnswer(answerOptions);
    await this.pc.setLocalDescription(answer);

    await waitForIceGatheringComplete(this.pc, 2500);

    return {
      sdp: this.pc.localDescription,
      candidates: this.localCandidates
    };
  }

  /**
   * Set remote SDP description and add remote ICE candidates
   */
  async setRemoteDescription(sdp, candidates = []) {
    await this.pc.setRemoteDescription(new RTCSessionDescription(sdp));

    if (Array.isArray(candidates)) {
      for (const cand of candidates) {
        try {
          if (cand && cand.candidate) {
            await this.pc.addIceCandidate(new RTCIceCandidate(cand));
            this.remoteCandidates.push(cand);
          }
        } catch (err) {
          console.warn('Failed to add individual remote ICE candidate:', err);
        }
      }
    }
  }

  /**
   * Add a single remote ICE candidate
   */
  async addIceCandidate(candidate) {
    if (!candidate) return;
    try {
      await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      this.remoteCandidates.push(candidate);
    } catch (err) {
      console.warn('Could not add ICE candidate:', err);
    }
  }

  /**
   * Trigger ICE restart for connection recovery
   */
  async restartIce() {
    return this.createOffer({ iceRestart: true });
  }

  /**
   * Inspect active candidate pair and diagnostic statistics
   */
  async getDiagnostics() {
    try {
      const stats = await this.pc.getStats();
      let activeCandidatePair = null;
      let localCandidate = null;
      let remoteCandidate = null;

      stats.forEach((report) => {
        if (report.type === 'transport' && report.selectedCandidatePairId) {
          activeCandidatePair = stats.get(report.selectedCandidatePairId);
        } else if (report.type === 'candidate-pair' && report.selected) {
          activeCandidatePair = report;
        }
      });

      if (activeCandidatePair) {
        localCandidate = stats.get(activeCandidatePair.localCandidateId);
        remoteCandidate = stats.get(activeCandidatePair.remoteCandidateId);
      }

      const localType = localCandidate ? (localCandidate.candidateType || parseCandidateType(localCandidate.candidateType)) : 'unknown';
      const remoteType = remoteCandidate ? (remoteCandidate.candidateType || parseCandidateType(remoteCandidate.candidateType)) : 'unknown';
      const currentRtt = activeCandidatePair ? (activeCandidatePair.currentRoundTripTime ? Math.round(activeCandidatePair.currentRoundTripTime * 1000) : null) : null;

      return {
        connectionState: this.pc.connectionState,
        iceConnectionState: this.pc.iceConnectionState,
        iceGatheringState: this.pc.iceGatheringState,
        localCandidateType: localType,
        remoteCandidateType: remoteType,
        roundTripTimeMs: currentRtt,
        isRelayed: localType === 'relay' || remoteType === 'relay'
      };
    } catch (err) {
      return {
        connectionState: this.pc.connectionState,
        iceConnectionState: this.pc.iceConnectionState,
        iceGatheringState: this.pc.iceGatheringState,
        localCandidateType: 'unknown',
        remoteCandidateType: 'unknown',
        roundTripTimeMs: null,
        isRelayed: false
      };
    }
  }

  close() {
    try {
      this.pc.close();
    } catch (e) {
      // Ignore
    }
  }
}
