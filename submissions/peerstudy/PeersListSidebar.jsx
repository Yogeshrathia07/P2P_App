import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Users,
  Copy,
  Check,
  UserPlus,
  LogOut,
  ShieldCheck,
  MessageSquare,
  Brush,
  Share2,
  Bot,
  ExternalLink
} from 'lucide-react';
import InvitePeerModal from './InvitePeerModal';
import { getConnectivityExplanation } from '../../services/webrtc/iceConfig';

export default function PeersListSidebar({ activeTab, onSelectTab, onLeaveRoom, className = '' }) {
  const {
    activeRoom,
    profile,
    connectedPeers,
    connectSimulatedPeer,
    disconnectSimulatedPeer,
    addToast
  } = useApp();
  const [copied, setCopied] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const copyRoomId = () => {
    if (!activeRoom) return;
    navigator.clipboard.writeText(activeRoom.roomId);
    setCopied(true);
    addToast('Room ID copied to clipboard!', 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const hasSimulatedPeer = connectedPeers.some((p) => p.peerId.startsWith('sim-peer-'));

  return (
    <aside className={`bg-white border-r border-stone-200/90 flex flex-col h-full min-h-0 shadow-xs flex-shrink-0 ${className}`}>
      {/* Room Details Header */}
      <div className="flex-shrink-0 p-3 sm:p-4 border-b border-stone-100 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-milano-800 bg-chiffon-200 border border-chiffon-400/80 px-2.5 py-0.5 rounded-full shadow-xs">
            Study Room
          </span>
          <button
            onClick={copyRoomId}
            className="flex items-center gap-1 text-[11px] text-stone-400 hover:text-milano-600 font-medium transition"
            title="Copy Room ID"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span className="font-mono">{activeRoom?.roomId?.slice(0, 8)}...</span>
          </button>
        </div>

        <h2 className="font-bold text-slate-900 text-base leading-snug truncate" title={activeRoom?.name}>
          {activeRoom?.name || 'Group Study'}
        </h2>

        {/* Tab switcher buttons - visible on desktop */}
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          <button
            onClick={() => onSelectTab('chat')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'chat'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100 hover:text-stone-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
          </button>
          <button
            onClick={() => onSelectTab('whiteboard')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'whiteboard'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100 hover:text-stone-900'
            }`}
          >
            <Brush className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={() => onSelectTab('files')}
            className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-xl text-xs font-bold transition ${
              activeTab === 'files'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100 hover:text-stone-900'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Files</span>
          </button>
        </div>
      </div>

      {/* Connected Peers List (Scrollable Area) */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-stone-500 uppercase tracking-wider">
            <Users className="w-3.5 h-3.5 text-milano-600" />
            <span>Connected Peers ({connectedPeers.length + 1})</span>
          </div>
          <button
            onClick={() => setIsInviteOpen(true)}
            className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold text-milano-600 hover:bg-chiffon-100 transition border border-chiffon-300"
            title="Invite another peer to mesh"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Invite</span>
          </button>
        </div>

        <div className="space-y-2">
          {/* Local User */}
          <div className="p-3 rounded-2xl bg-chiffon-50/90 border border-chiffon-300 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-xs flex-shrink-0"
                style={{ backgroundColor: profile?.avatarColor || '#c8102e' }}
              >
                {profile?.displayName?.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-stone-900 flex items-center gap-1">
                  <span className="truncate">{profile?.displayName}</span>
                  <span className="text-[10px] text-milano-700 font-bold px-1.5 py-0.2 rounded bg-chiffon-200 flex-shrink-0">
                    You
                  </span>
                </div>
                <div className="text-[10px] text-stone-400 font-mono truncate">Local Node</div>
              </div>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0" title="Active"></span>
          </div>

          {/* Remote Connected Peers */}
          {connectedPeers.length === 0 ? (
            <div className="p-4 rounded-2xl bg-stone-50 border border-dashed border-stone-200 text-center space-y-2.5">
              <p className="text-xs font-medium text-stone-500">Waiting for peers to connect...</p>
              
              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  onClick={() => setIsInviteOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-chiffon-50 border border-chiffon-300 text-xs font-bold text-milano-700 transition flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <UserPlus className="w-3.5 h-3.5 text-milano-600" />
                  <span>Invite Peer (QR / Token)</span>
                </button>

                <button
                  onClick={connectSimulatedPeer}
                  className="w-full py-2 px-3 rounded-xl bg-milano-600 hover:bg-milano-700 text-white text-xs font-bold shadow-milano transition flex items-center justify-center gap-1.5"
                  title="Connect a simulated study partner (Alice) to test chat, whiteboard, and files solo"
                >
                  <Bot className="w-3.5 h-3.5 text-chiffon-200" />
                  <span>Connect Test Partner (Alice)</span>
                </button>
              </div>
            </div>
          ) : (
            connectedPeers.map((peer) => {
              const explain = getConnectivityExplanation(peer.candidateType);
              const isSim = peer.peerId.startsWith('sim-peer-');
              return (
                <div
                  key={peer.peerId}
                  className="p-3 rounded-2xl bg-white border border-stone-200 shadow-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-xs bg-stone-700 flex-shrink-0"
                      >
                        {peer.displayName.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-800 truncate flex items-center gap-1">
                          <span>{peer.displayName}</span>
                          {isSim && (
                            <span className="text-[9px] bg-chiffon-200 text-milano-900 font-bold px-1 py-0.2 rounded">
                              Simulated
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-stone-400 font-mono">
                          {peer.rttMs ? `${peer.rttMs}ms RTT` : 'Direct P2P'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        peer.state === 'connected' ? 'bg-emerald-500' : 'bg-amber-500 animate-ping'
                      }`}
                      title={peer.state}
                    />
                  </div>

                  {/* Connectivity Mode pill */}
                  <div className="pt-1 flex items-center justify-between text-[9px]">
                    <span className={`px-2 py-0.5 rounded-md border font-semibold ${explain.color}`}>
                      {explain.mode}
                    </span>
                    {isSim ? (
                      <button
                        onClick={disconnectSimulatedPeer}
                        className="text-stone-400 hover:text-rose-600 font-medium underline"
                      >
                        Disconnect
                      </button>
                    ) : (
                      <span className="font-mono text-stone-400 uppercase">
                        {peer.candidateType || 'webrtc'}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Decentralised Info Card */}
        <div className="p-3 rounded-2xl bg-chiffon-50/70 border border-chiffon-200 space-y-1 text-stone-600 text-[11px] leading-relaxed">
          <div className="font-bold text-milano-800 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-milano-600" />
            <span>P2P Guarantee</span>
          </div>
          <p>
            No messages or files pass through a central database. Chat history is stored exclusively in your browser's IndexedDB.
          </p>
        </div>
      </div>

      {/* Footer / Leave Room */}
      <div className="flex-shrink-0 p-3 border-t border-stone-100 bg-white">
        <button
          onClick={onLeaveRoom}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl text-xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Leave Room</span>
        </button>
      </div>

      {/* Invite Modal */}
      <InvitePeerModal
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
      />
    </aside>
  );
}
