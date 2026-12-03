import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import SafeQRCode from '../components/common/SafeQRCode';
import { useApp } from '../context/AppContext';
import { PeerConnectionWrapper } from '../services/webrtc/peerConnection';
import { DataChannelWrapper } from '../services/webrtc/dataChannel';
import { encodeSignalToken, decodeSignalToken } from '../services/webrtc/signaling';
import QRScannerModal from '../components/common/QRScannerModal';
import {
  Sparkles,
  Copy,
  Check,
  QrCode,
  ArrowRight,
  ShieldAlert,
  Loader2,
  Users,
  Camera,
  Info,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function CreateRoomPage() {
  const navigate = useNavigate();
  const { profile, enterRoom, updateProfileName, addToast } = useApp();

  const [step, setStep] = useState(1); // 1: Setup Details, 2: Offer Generated / Share, 3: Paste Answer
  const [roomName, setRoomName] = useState('Operating Systems Group Study');
  const [displayName, setDisplayName] = useState(profile?.displayName || 'Student');
  const [roomId, setRoomId] = useState('');

  // WebRTC setup state
  const [pcWrapper, setPcWrapper] = useState(null);
  const [channelWrapper, setChannelWrapper] = useState(null);
  const [offerToken, setOfferToken] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // BroadcastChannel for seamless two-window pairing on same device
  const broadcastChannelRef = useRef(null);

  useEffect(() => {
    if (profile?.displayName) {
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  // Listen for automatic local answer exchange via BroadcastChannel
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('peerstudy_signaling');
      broadcastChannelRef.current = bc;

      bc.onmessage = (event) => {
        const data = event.data;
        if (data && data.type === 'ANSWER_BROADCAST' && data.roomId === roomId && data.answerToken) {
          addToast(`Received automatic Answer from local peer (${data.peerName || 'Peer'})!`, 'success');
          setAnswerInput(data.answerToken);
          setStep(3);
        }
      };

      return () => {
        bc.close();
      };
    }
  }, [roomId, addToast]);

  /**
   * One-click Instant Room Creation: Enters study room immediately as host
   */
  const handleCreateAndEnterDirectly = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!roomName.trim()) {
      addToast('Please enter a room name', 'warning');
      return;
    }

    setIsGenerating(true);
    try {
      if (displayName !== profile?.displayName) {
        await updateProfileName(displayName);
      }

      const newRoomId = (crypto.randomUUID ? crypto.randomUUID() : 'room-' + Date.now());
      
      // Save room to IndexedDB and initialize as Creator
      await enterRoom(newRoomId, roomName.trim(), true);
      
      addToast('Study room created! You are the host.', 'success');
      navigate(`/room/${newRoomId}`);
    } catch (err) {
      console.error('Failed to create room:', err);
      addToast('Failed to create room: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Step 1 -> Step 2: Initialize RTCPeerConnection and create Offer
   */
  const handleGenerateOffer = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!roomName.trim()) {
      addToast('Please enter a room name', 'warning');
      return;
    }

    setIsGenerating(true);

    try {
      let currentProfile = profile;
      if (displayName !== currentProfile?.displayName) {
        currentProfile = await updateProfileName(displayName);
      }
      const myPeerId = currentProfile?.peerId || profile?.peerId || 'peer-' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now());

      const newRoomId = (crypto.randomUUID ? crypto.randomUUID() : 'room-' + Date.now());
      setRoomId(newRoomId);

      // Create PeerConnection instance
      const pc = new PeerConnectionWrapper();

      // Initiator creates DataChannel
      const rawDc = pc.createDataChannel('peerstudy-data', { ordered: true });
      const dc = new DataChannelWrapper(rawDc);

      // Create Offer and wait for ICE candidates
      const offerData = await pc.createOffer();

      const signalPayload = {
        type: 'OFFER',
        version: 1,
        roomId: newRoomId,
        roomName: roomName.trim(),
        creatorId: myPeerId,
        creatorName: displayName.trim(),
        sdp: offerData.sdp,
        candidates: offerData.candidates
      };

      const encodedToken = encodeSignalToken(signalPayload);
      setOfferToken(encodedToken);
      setPcWrapper(pc);
      setChannelWrapper(dc);
      setStep(2);

      // Broadcast on local channel for instant two-window pairing
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({
          type: 'OFFER_BROADCAST',
          roomId: newRoomId,
          offerToken: encodedToken
        });
      }

      addToast('Room offer generated with ICE candidates!', 'success');
    } catch (err) {
      console.error('Error generating offer:', err);
      addToast('Failed to create WebRTC offer: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  /**
   * Step 3: Apply Peer's Answer Token to complete the connection handshake
   */
  const handleApplyAnswer = async (overrideToken) => {
    const tokenToUse = overrideToken || answerInput.trim();
    if (!tokenToUse || !pcWrapper) {
      addToast('Please paste the Answer token from your peer', 'warning');
      return;
    }

    setIsConnecting(true);

    try {
      const decodedAnswer = decodeSignalToken(tokenToUse);

      if (decodedAnswer.type !== 'ANSWER') {
        throw new Error('Expected an ANSWER token, but received: ' + decodedAnswer.type);
      }

      // Apply remote description & candidates
      await pcWrapper.setRemoteDescription(decodedAnswer.sdp, decodedAnswer.candidates);

      addToast('Answer applied! Establishing direct WebRTC channel...', 'info');

      // Initialize room in context and REGISTER initial peer connection!
      await enterRoom(roomId, roomName, true, {
        peerId: decodedAnswer.peerId || 'peer-' + Date.now(),
        displayName: decodedAnswer.peerName || 'Peer',
        pcWrapper,
        channelWrapper,
        isInitiator: true
      });

      // Confetti celebration
      try {
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
      } catch (e) {
        // Ignore
      }

      addToast(`Connected with ${decodedAnswer.peerName || 'Peer'}! Opening workspace...`, 'success');

      setTimeout(() => {
        navigate(`/room/${roomId}`);
      }, 800);

    } catch (err) {
      console.error('Error applying answer:', err);
      addToast('Invalid Answer code: ' + err.message, 'error');
      setIsConnecting(false);
    }
  };

  const handleEnterRoomSolo = async () => {
    setIsGenerating(true);
    try {
      if (displayName !== profile?.displayName) {
        await updateProfileName(displayName);
      }
      const rId = roomId || (crypto.randomUUID ? crypto.randomUUID() : 'room-' + Date.now());
      await enterRoom(rId, roomName.trim(), true);
      addToast('Entered study room as host! You can invite peers anytime from inside.', 'success');
      navigate(`/room/${rId}`);
    } catch (err) {
      console.error('Failed to enter room solo:', err);
      addToast('Error entering room: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(offerToken);
    setCopied(true);
    addToast('Invitation code copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleOpenPartnerWindow = () => {
    const targetUrl = `${window.location.origin}${window.location.pathname}#/join?auto=1&offer=${encodeURIComponent(offerToken)}`;
    window.open(targetUrl, '_blank', 'width=680,height=800');
    addToast('Opened partner window! It will automatically generate and return an answer.', 'info');
    setStep(3);
  };

  const handleScanSuccess = (decodedText) => {
    setAnswerInput(decodedText);
    addToast('Scanned Answer code from camera!', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-milano-600" />
          Host A Room
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">Create a Study Room</h1>
        <p className="mt-1.5 text-stone-600 text-xs sm:text-sm">
          Decentralised WebRTC study room. Exchange connection metadata to link directly with your peers.
        </p>
      </div>

      {/* Stepper indicator */}
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-6 sm:mb-8">
        <div
          className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition ${
            step === 1 ? 'bg-milano-600 text-white shadow-milano' : 'bg-chiffon-100 text-stone-700 border border-chiffon-200'
          }`}
        >
          <span>1. Details</span>
        </div>
        <div className="w-6 sm:w-8 h-0.5 bg-stone-200"></div>
        <div
          className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition ${
            step === 2 ? 'bg-milano-600 text-white shadow-milano' : 'bg-chiffon-100 text-stone-700 border border-chiffon-200'
          }`}
        >
          <span>2. Invitation Code / QR</span>
        </div>
        <div className="w-6 sm:w-8 h-0.5 bg-stone-200"></div>
        <div
          className={`flex items-center gap-1.5 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full text-xs font-bold transition ${
            step === 3 ? 'bg-milano-600 text-white shadow-milano' : 'bg-chiffon-100 text-stone-700 border border-chiffon-200'
          }`}
        >
          <span>3. Connect Peer</span>
        </div>
      </div>

      {/* Step 1: Form */}
      {step === 1 && (
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8">
          <form onSubmit={handleGenerateOffer} className="space-y-5 sm:space-y-6">
            <div>
              <label className="block text-sm font-bold text-stone-800 mb-2">
                Study Room Topic / Subject
              </label>
              <input
                type="text"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="e.g. Distributed Systems Assignment 1"
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500 focus:border-milano-500 text-stone-800 placeholder-stone-400 text-sm shadow-xs transition"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-stone-800 mb-2">
                Your Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Alice"
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500 focus:border-milano-500 text-stone-800 placeholder-stone-400 text-sm shadow-xs transition"
              />
            </div>

            <div className="p-4 rounded-2xl bg-chiffon-100/70 border border-chiffon-300 flex items-start gap-3">
              <Info className="w-5 h-5 text-milano-600 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 leading-relaxed">
                <strong>Zero Server Signalling:</strong> Generating this room will query STUN servers for public reflexives and package an atomic SDP Offer token. You will share this with your study partner via QR or copyable token.
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleCreateAndEnterDirectly}
                disabled={isGenerating}
                className="flex-1 flex items-center justify-center gap-2 py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-milano-600 via-milano-700 to-rose-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm sm:text-base shadow-milano hover:shadow-milano-lg transition transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-chiffon-200" />
                    <span>Creating Room...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-chiffon-300" />
                    <span>Create &amp; Enter Study Room</span>
                    <ArrowRight className="w-4 h-4 text-chiffon-300" />
                  </>
                )}
              </button>

              <button
                type="submit"
                disabled={isGenerating}
                className="flex items-center justify-center gap-2 py-3.5 sm:py-4 px-5 rounded-2xl border-2 border-chiffon-300 bg-chiffon-100 hover:bg-chiffon-200 text-milano-900 font-bold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50"
                title="Generate WebRTC offer token and QR code before entering"
              >
                <QrCode className="w-4 h-4 text-milano-600" />
                <span>Get Invite QR First</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 2: Share Offer QR / Token */}
      {step === 2 && (
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-5 sm:p-8 space-y-5">
          <div className="text-center">
            <h2 className="text-lg sm:text-xl font-black text-slate-900">Share Room Invitation</h2>
            <p className="text-xs text-stone-500 mt-1">
              Have your study partner scan this QR code or paste the token into their <strong>Join Room</strong> page.
            </p>
          </div>

          {/* Quick Two-Window Test helper button */}
          <div className="p-3.5 rounded-2xl bg-gradient-to-r from-milano-50 via-chiffon-50 to-stone-50 border border-chiffon-300 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-milano-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-xs text-stone-800">
                <strong>Testing on this device?</strong> Open a partner test window in 1 click!
              </div>
            </div>
            <button
              onClick={handleOpenPartnerWindow}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-milano-600 hover:bg-milano-700 text-white text-xs font-bold shadow-milano transition flex-shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5 text-chiffon-200" />
              <span>Launch Test Partner Window</span>
            </button>
          </div>

          {/* QR Code in Lemon Chiffon frame */}
          <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-chiffon-50/80 rounded-3xl border-2 border-chiffon-200">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-stone-200">
              <SafeQRCode
                value={offerToken}
                size={180}
              />
            </div>
            <div className="mt-2.5 text-xs text-stone-500 font-medium text-center">
              Scan with mobile camera or PeerStudy QR scanner
            </div>
          </div>

          {/* Token string */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Invitation Token (Offer SDP + STUN Candidates)
              </label>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 text-xs font-bold text-milano-600 hover:text-milano-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Token'}</span>
              </button>
            </div>
            <textarea
              readOnly
              value={offerToken}
              onClick={(e) => e.target.select()}
              rows={3}
              className="w-full font-mono text-xs p-3 rounded-2xl bg-stone-50 border border-stone-200 text-stone-700 select-all focus:outline-none focus:ring-1 focus:ring-milano-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-3">
            <button
              onClick={handleEnterRoomSolo}
              disabled={isGenerating}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano transition"
            >
              <CheckCircle2 className="w-4 h-4 text-chiffon-300" />
              <span>Enter Study Room Now (Host)</span>
              <ArrowRight className="w-4 h-4 text-chiffon-300" />
            </button>
            <button
              onClick={() => setStep(3)}
              className="py-3.5 px-5 rounded-2xl border-2 border-chiffon-300 bg-chiffon-100 hover:bg-chiffon-200 text-milano-900 text-xs font-bold transition"
            >
              <span>Wait &amp; Paste Peer Answer</span>
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Complete Handshake by Pasting Peer's Answer */}
      {step === 3 && (
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="text-center">
            <h2 className="text-xl font-black text-slate-900">Complete Connection Handshake</h2>
            <p className="text-xs text-stone-500 mt-1">
              When your peer joins, they will generate an <strong>Answer Token</strong>. Paste or scan it below.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Paste Peer's Answer Token
              </label>
              <button
                onClick={() => setIsScannerOpen(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-milano-600 hover:text-milano-700 transition"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Scan Answer QR</span>
              </button>
            </div>
            <textarea
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Paste the PEER1: token or JSON answer here..."
              rows={4}
              className="w-full font-mono text-xs p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-milano-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <button
              onClick={() => handleApplyAnswer()}
              disabled={isConnecting || !answerInput.trim()}
              className="w-full sm:flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano transition disabled:opacity-50"
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-chiffon-200" />
                  <span>Establishing P2P DataChannel...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-chiffon-300" />
                  <span>Connect &amp; Open Room</span>
                </>
              )}
            </button>

            <button
              onClick={handleEnterRoomSolo}
              disabled={isConnecting}
              className="w-full sm:w-auto py-3.5 px-4 rounded-2xl border-2 border-chiffon-300 bg-chiffon-100 hover:bg-chiffon-200 text-milano-900 text-xs font-bold transition"
            >
              Enter Solo (Connect Later)
            </button>

            <button
              onClick={() => setStep(2)}
              className="w-full sm:w-auto py-3.5 px-4 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold transition"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {/* QR Scanner Modal */}
      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanSuccess={handleScanSuccess}
      />
    </div>
  );
}
