import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SafeQRCode from '../components/common/SafeQRCode';
import { useApp } from '../context/AppContext';
import { PeerConnectionWrapper } from '../services/webrtc/peerConnection';
import { encodeSignalToken, decodeSignalToken } from '../services/webrtc/signaling';
import QRScannerModal from '../components/common/QRScannerModal';
import {
  LogIn,
  Camera,
  Copy,
  Check,
  ArrowRight,
  Loader2,
  ShieldAlert,
  CheckCircle2,
  Wifi,
  Sparkles,
  Zap
} from 'lucide-react';
import confetti from 'canvas-confetti';

export default function JoinRoomPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, enterRoom, updateProfileName, addToast } = useApp();

  const [step, setStep] = useState(1); // 1: Input Code / Details, 2: Answer Generated / Share with Host
  const [displayName, setDisplayName] = useState(profile?.displayName || 'Student');
  const [invitationInput, setInvitationInput] = useState('');
  const [parsedOffer, setParsedOffer] = useState(null);

  // Connection state
  const [pcWrapper, setPcWrapper] = useState(null);
  const [answerToken, setAnswerToken] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const broadcastChannelRef = useRef(null);

  useEffect(() => {
    if (profile?.displayName) {
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  // Check URL query parameters for auto-join
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const offerParam = searchParams.get('offer');
    const autoParam = searchParams.get('auto');

    if (offerParam) {
      setInvitationInput(offerParam);
      if (autoParam === '1') {
        setTimeout(() => {
          processOfferToken(offerParam);
        }, 300);
      }
    }
  }, [location.search]);

  // Listen for local room broadcast
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('peerstudy_signaling');
      broadcastChannelRef.current = bc;

      bc.onmessage = (event) => {
        const data = event.data;
        if (data && data.type === 'OFFER_BROADCAST' && data.offerToken && !invitationInput) {
          setInvitationInput(data.offerToken);
          addToast('Detected local study room offer from partner window!', 'info');
        }
      };

      return () => {
        bc.close();
      };
    }
  }, [invitationInput, addToast]);

  const processOfferToken = async (rawOffer) => {
    const tokenToProcess = rawOffer || invitationInput.trim();
    if (!tokenToProcess) {
      addToast('Please enter an invitation code or scan a QR code', 'warning');
      return;
    }

    setIsProcessing(true);

    try {
      let currentProfile = profile;
      if (displayName !== currentProfile?.displayName) {
        currentProfile = await updateProfileName(displayName);
      }
      const myPeerId = currentProfile?.peerId || profile?.peerId || 'peer-' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now());

      // 1. Decode Offer Token
      const offer = decodeSignalToken(tokenToProcess);
      if (offer.type !== 'OFFER') {
        throw new Error('This is not an OFFER token. Make sure you pasted the room invitation.');
      }
      setParsedOffer(offer);

      // 2. Create PeerConnection
      const pc = new PeerConnectionWrapper();

      // 3. Set Remote Description from Offer
      await pc.setRemoteDescription(offer.sdp, offer.candidates);

      // 4. Create Answer and gather ICE candidates
      const answerData = await pc.createAnswer();

      const answerPayload = {
        type: 'ANSWER',
        version: 1,
        roomId: offer.roomId,
        roomName: offer.roomName,
        peerId: myPeerId,
        peerName: displayName.trim(),
        sdp: answerData.sdp,
        candidates: answerData.candidates
      };

      const encodedAnswer = encodeSignalToken(answerPayload);
      setAnswerToken(encodedAnswer);
      setPcWrapper(pc);
      setStep(2);

      // Broadcast answer back locally for instant auto-pairing
      if (broadcastChannelRef.current) {
        broadcastChannelRef.current.postMessage({
          type: 'ANSWER_BROADCAST',
          roomId: offer.roomId,
          peerId: myPeerId,
          peerName: displayName.trim(),
          answerToken: encodedAnswer
        });
      }

      addToast('WebRTC Answer generated! Share it with the room creator.', 'success');
    } catch (err) {
      console.error('Error joining room:', err);
      addToast('Failed to join room: ' + err.message, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  /**
   * Step 1 -> Step 2: Handle form submit
   */
  const handleProcessOffer = async (e) => {
    if (e) e.preventDefault();
    await processOfferToken();
  };

  /**
   * Proceed to study room
   */
  const handleEnterRoom = async () => {
    if (!parsedOffer) return;

    // Enter room AND register peer connection so incoming DataChannel is attached!
    await enterRoom(parsedOffer.roomId, parsedOffer.roomName, false, {
      peerId: parsedOffer.creatorId || 'host',
      displayName: parsedOffer.creatorName || 'Host',
      pcWrapper,
      channelWrapper: null, // Joiner waits for DataChannel from initiator via onDataChannel
      isInitiator: false
    });

    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } catch (e) {
      // Ignore
    }

    addToast(`Entering ${parsedOffer.roomName}... Waiting for host connection.`, 'info');
    navigate(`/room/${parsedOffer.roomId}`);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(answerToken);
    setCopied(true);
    addToast('Answer code copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleScanSuccess = (decodedText) => {
    setInvitationInput(decodedText);
    addToast('Scanned invitation code from camera!', 'success');
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-milano-600" />
          Join A Room
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">Join a Study Room</h1>
        <p className="mt-1.5 text-stone-600 text-xs sm:text-sm">
          Enter an invitation token or scan a QR code provided by the room creator.
        </p>
      </div>

      {/* Step 1: Input invitation code */}
      {step === 1 && (
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8">
          <form onSubmit={handleProcessOffer} className="space-y-5 sm:space-y-6">
            <div>
              <label className="block text-sm font-bold text-stone-800 mb-2">
                Your Display Name
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Bob"
                className="w-full px-4 py-3 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500 focus:border-milano-500 text-stone-800 text-sm shadow-xs transition"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-bold text-stone-800">
                  Room Invitation Code (Offer Token)
                </label>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="flex items-center gap-1.5 text-xs font-bold text-milano-600 hover:text-milano-700 transition"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Scan QR Code</span>
                </button>
              </div>
              <textarea
                required
                value={invitationInput}
                onChange={(e) => setInvitationInput(e.target.value)}
                placeholder="Paste the complete PEER1:... token or JSON offer here"
                rows={5}
                className="w-full font-mono text-xs p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-stone-800 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-milano-500 shadow-inner"
              />
            </div>

            <button
              type="submit"
              disabled={isProcessing || !invitationInput.trim()}
              className="w-full flex items-center justify-center gap-2 py-3.5 sm:py-4 px-6 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano hover:shadow-milano-lg transition disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-chiffon-200" />
                  <span>Generating WebRTC Answer...</span>
                </>
              ) : (
                <>
                  <span>Accept Invitation &amp; Generate Answer</span>
                  <ArrowRight className="w-4 h-4 text-chiffon-300" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* Step 2: Share Answer with Host */}
      {step === 2 && (
        <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-5 sm:p-8 space-y-5">
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold mb-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-milano-600" />
              Connected to: {parsedOffer?.roomName || 'Study Room'}
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">Share Your Answer Token</h2>
            <p className="text-xs text-stone-500 mt-1">
              Have the room creator (<strong>{parsedOffer?.creatorName || 'Host'}</strong>) scan this QR code or paste your Answer token.
            </p>
          </div>

          {/* QR Code */}
          <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-chiffon-50/80 rounded-3xl border-2 border-chiffon-200">
            <div className="p-3 bg-white rounded-2xl shadow-sm border border-stone-200">
              <SafeQRCode
                value={answerToken}
                size={180}
              />
            </div>
            <div className="mt-2.5 text-xs text-stone-500 font-medium text-center">
              Host scans this QR code or pastes the answer below
            </div>
          </div>

          {/* Answer Token string */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-stone-700 uppercase tracking-wider">
                Answer Token
              </label>
              <button
                onClick={copyToClipboard}
                className="flex items-center gap-1.5 text-xs font-bold text-milano-600 hover:text-milano-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy Answer Token'}</span>
              </button>
            </div>
            <textarea
              readOnly
              value={answerToken}
              onClick={(e) => e.target.select()}
              rows={3}
              className="w-full font-mono text-xs p-3 rounded-2xl bg-stone-50 border border-stone-200 text-stone-700 select-all focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={handleEnterRoom}
              className="flex-1 flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano transition"
            >
              <LogIn className="w-4 h-4 text-chiffon-300" />
              <span>Enter Study Room</span>
            </button>
            <button
              onClick={() => setStep(1)}
              className="py-3.5 px-4 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold transition"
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
