import React, { useState, useEffect } from 'react';
import SafeQRCode from '../common/SafeQRCode';
import { useApp } from '../../context/AppContext';
import { PeerConnectionWrapper } from '../../services/webrtc/peerConnection';
import { DataChannelWrapper } from '../../services/webrtc/dataChannel';
import { encodeSignalToken, decodeSignalToken } from '../../services/webrtc/signaling';
import QRScannerModal from '../common/QRScannerModal';
import {
  X,
  QrCode,
  Copy,
  Check,
  Camera,
  Loader2,
  Users,
  ArrowRight,
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export default function InvitePeerModal({ isOpen, onClose }) {
  const { profile, activeRoom, registerPeerConnection, addToast } = useApp();

  const [step, setStep] = useState(1); // 1: Generate/Show Offer, 2: Paste Peer Answer
  const [isGenerating, setIsGenerating] = useState(false);
  const [offerToken, setOfferToken] = useState('');
  const [answerInput, setAnswerInput] = useState('');
  const [pcWrapper, setPcWrapper] = useState(null);
  const [dcWrapper, setDcWrapper] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  const handleGenerateInvite = async () => {
    setIsGenerating(true);
    try {
      const pc = new PeerConnectionWrapper();
      const rawDc = pc.createDataChannel('peerstudy-mesh', { ordered: true });
      const dc = new DataChannelWrapper(rawDc);

      const offerData = await pc.createOffer();

      const myPeerId = profile?.peerId || 'peer-' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Date.now());
      const myDisplayName = profile?.displayName || 'Host';

      const signalPayload = {
        type: 'OFFER',
        version: 1,
        roomId: activeRoom?.roomId || 'room-' + Date.now(),
        roomName: activeRoom?.name || 'Study Room',
        creatorId: myPeerId,
        creatorName: myDisplayName,
        sdp: offerData.sdp,
        candidates: offerData.candidates
      };

      const token = encodeSignalToken(signalPayload);
      setOfferToken(token);
      setPcWrapper(pc);
      setDcWrapper(dc);
      setStep(1);
    } catch (err) {
      addToast('Failed to create peer invitation: ' + err.message, 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  // Automatically generate invite when modal is opened
  useEffect(() => {
    if (isOpen && !offerToken && !isGenerating) {
      handleGenerateInvite();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyAnswer = async () => {
    if (!answerInput.trim() || !pcWrapper) return;
    try {
      const decodedAnswer = decodeSignalToken(answerInput.trim());
      if (decodedAnswer.type !== 'ANSWER') {
        throw new Error('Expected an ANSWER token');
      }

      await pcWrapper.setRemoteDescription(decodedAnswer.sdp, decodedAnswer.candidates);

      // Register new peer connection into mesh manager
      registerPeerConnection({
        peerId: decodedAnswer.peerId,
        displayName: decodedAnswer.peerName,
        pcWrapper,
        channelWrapper: dcWrapper,
        isInitiator: true
      });

      addToast(`Connected with ${decodedAnswer.peerName || 'Peer'}!`, 'success');
      onClose();
    } catch (err) {
      addToast('Error applying peer answer: ' + err.message, 'error');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(offerToken);
    setCopied(true);
    addToast('Token copied to clipboard', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-stone-200 flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-chiffon-100 text-milano-700 rounded-xl border border-chiffon-300">
              <Users className="w-5 h-5 text-milano-600" />
            </div>
            <h3 className="font-bold text-slate-900 text-lg">Invite Peer to Mesh</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {!offerToken ? (
          <div className="py-6 text-center space-y-4">
            <p className="text-sm text-stone-600 leading-relaxed">
              Generate a unique WebRTC connection offer to invite an additional peer into this mesh room.
            </p>
            <button
              onClick={handleGenerateInvite}
              disabled={isGenerating}
              className="py-3.5 px-6 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano transition disabled:opacity-50"
            >
              {isGenerating ? 'Gathering ICE...' : 'Create Mesh Invitation'}
            </button>
          </div>
        ) : step === 1 ? (
          <div className="py-4 space-y-4">
            <div className="flex flex-col items-center justify-center p-4 bg-chiffon-50/80 rounded-2xl border border-chiffon-200">
              <div className="p-3 bg-white rounded-xl shadow-xs border border-stone-200">
                <SafeQRCode value={offerToken} size={180} />
              </div>
              <span className="text-[11px] text-stone-500 mt-2 font-medium">Scan to join mesh</span>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-stone-700 mb-1">
                <span>Offer Token</span>
                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-1 text-milano-600 hover:text-milano-700"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={offerToken}
                rows={2}
                className="w-full font-mono text-[11px] p-2 bg-stone-50 border border-stone-200 rounded-xl text-stone-700"
              />
            </div>

            <button
              onClick={() => setStep(2)}
              className="w-full py-3 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 text-white text-sm font-bold shadow-milano transition"
            >
              Next: Paste Peer's Answer
            </button>
          </div>
        ) : (
          <div className="py-4 space-y-4">
            <div className="flex justify-between items-center text-xs font-bold text-stone-700">
              <span>Paste Answer Token from Peer</span>
              <button
                onClick={() => setIsScannerOpen(true)}
                className="flex items-center gap-1 text-milano-600"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Scan Answer QR</span>
              </button>
            </div>
            <textarea
              value={answerInput}
              onChange={(e) => setAnswerInput(e.target.value)}
              placeholder="Paste Answer token here..."
              rows={4}
              className="w-full font-mono text-xs p-3 rounded-2xl bg-stone-50 border border-stone-200 text-stone-800"
            />
            <div className="flex gap-2">
              <button
                onClick={handleApplyAnswer}
                disabled={!answerInput.trim()}
                className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 text-white text-sm font-bold shadow-milano transition disabled:opacity-50"
              >
                Complete Connection
              </button>
              <button
                onClick={() => setStep(1)}
                className="py-3 px-4 rounded-2xl border border-stone-200 text-stone-600 text-sm font-bold"
              >
                Back
              </button>
            </div>
          </div>
        )}

        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScanSuccess={(val) => setAnswerInput(val)}
        />
      </div>
    </div>
  );
}
