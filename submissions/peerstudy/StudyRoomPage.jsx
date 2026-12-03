import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { getRoom } from '../services/storage/roomStorage';
import PeersListSidebar from '../components/study/PeersListSidebar';
import ChatPanel from '../components/study/ChatPanel';
import WhiteboardPanel from '../components/study/WhiteboardPanel';
import FilesPanel from '../components/study/FilesPanel';
import {
  AlertCircle,
  MessageSquare,
  Brush,
  Share2,
  Users,
  Activity,
  UserPlus
} from 'lucide-react';

export default function StudyRoomPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { activeRoom, enterRoom, leaveRoom, connectedPeers, connectSimulatedPeer, addToast } = useApp();

  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'whiteboard' | 'files' | 'peers'
  const [restoredAfterRefresh, setRestoredAfterRefresh] = useState(false);

  // If page was refreshed, restore room from IndexedDB
  useEffect(() => {
    async function restoreSession() {
      if (!activeRoom && roomId) {
        const stored = await getRoom(roomId);
        if (stored) {
          await enterRoom(stored.roomId, stored.name, stored.isCreator);
          setRestoredAfterRefresh(true);
        } else {
          // New or unknown room
          await enterRoom(roomId, 'Study Room', false);
          setRestoredAfterRefresh(true);
        }
      }
    }
    restoreSession();
  }, [roomId, activeRoom, enterRoom]);

  const handleLeaveRoom = () => {
    leaveRoom();
    navigate('/dashboard');
  };

  // On desktop, the main area always shows chat, whiteboard, or files
  const mainTab = activeTab === 'peers' ? 'chat' : activeTab;

  return (
    <div className="flex-1 flex flex-col md:flex-row h-[calc(100dvh-4rem)] min-h-0 overflow-hidden bg-stone-50">
      {/* Mobile Tab Bar (visible on < md screens) */}
      <div className="md:hidden flex-shrink-0 bg-white border-b border-stone-200 px-2 py-1.5 flex items-center justify-between gap-1 shadow-xs">
        <button
          onClick={() => setActiveTab('chat')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-bold transition ${
            activeTab === 'chat'
              ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
              : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Chat</span>
        </button>
        <button
          onClick={() => setActiveTab('whiteboard')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-bold transition ${
            activeTab === 'whiteboard'
              ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
              : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100'
          }`}
        >
          <Brush className="w-3.5 h-3.5" />
          <span>Board</span>
        </button>
        <button
          onClick={() => setActiveTab('files')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-bold transition ${
            activeTab === 'files'
              ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
              : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100'
          }`}
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Files</span>
        </button>
        <button
          onClick={() => setActiveTab('peers')}
          className={`flex-1 flex items-center justify-center gap-1 py-2 px-1 rounded-xl text-xs font-bold transition ${
            activeTab === 'peers'
              ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
              : 'bg-stone-100 text-stone-600 hover:bg-chiffon-100'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Peers ({connectedPeers.length + 1})</span>
        </button>
      </div>

      {/* Desktop Sidebar (Permanent on md+ screens) */}
      <PeersListSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLeaveRoom={handleLeaveRoom}
        className="hidden md:flex w-72 lg:w-80"
      />

      {/* Mobile Peers View (When mobile user taps 'Peers' tab) */}
      {activeTab === 'peers' && (
        <div className="md:hidden flex-1 flex flex-col h-full min-h-0 overflow-hidden">
          <PeersListSidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onLeaveRoom={handleLeaveRoom}
            className="w-full h-full border-r-0"
          />
        </div>
      )}

      {/* Main Workspace (Hidden on mobile ONLY if 'peers' tab is actively selected) */}
      <main
        className={`flex-1 flex flex-col h-full min-h-0 min-w-0 overflow-hidden p-2 sm:p-3 md:p-4 lg:p-5 ${
          activeTab === 'peers' ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Banner if restored after refresh */}
        {restoredAfterRefresh && connectedPeers.length === 0 && (
          <div className="flex-shrink-0 mb-2 p-2.5 sm:p-3 rounded-2xl bg-chiffon-100 border border-chiffon-300 text-amber-950 text-xs flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-milano-600 flex-shrink-0" />
              <span className="truncate sm:whitespace-normal">
                <strong>Session restored from IndexedDB.</strong> WebRTC peer connections do not survive browser reloads. Please invite your peer to reconnect.
              </span>
            </div>
            <button
              onClick={() => setRestoredAfterRefresh(false)}
              className="font-bold text-milano-700 hover:underline ml-2 flex-shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Top bar with active tool & P2P status indicator */}
        <div className="flex-shrink-0 flex items-center justify-between mb-2 bg-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl border border-stone-200/90 shadow-xs">
          <div className="flex items-center gap-2">
            {mainTab === 'chat' && <MessageSquare className="w-4 h-4 text-milano-600" />}
            {mainTab === 'whiteboard' && <Brush className="w-4 h-4 text-milano-600" />}
            {mainTab === 'files' && <Share2 className="w-4 h-4 text-milano-600" />}
            <span className="font-bold text-slate-800 text-xs sm:text-sm capitalize">{mainTab} Workspace</span>
            <span className="text-stone-300 font-normal">|</span>
            <span className="text-[11px] text-stone-500 truncate max-w-[120px] sm:max-w-xs">{activeRoom?.name}</span>
          </div>

          {/* Connection Status Pill & Quick Test Helper */}
          <div className="flex items-center gap-2">
            {connectedPeers.length > 0 ? (
              <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-chiffon-100 text-milano-900 border border-chiffon-300 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-milano-600 animate-pulse"></span>
                <span>P2P Active ({connectedPeers.length} Peer{connectedPeers.length > 1 ? 's' : ''})</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={connectSimulatedPeer}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-milano-600 hover:bg-milano-700 text-white shadow-milano transition"
                  title="Connect a test study partner (Alice) to test chat, whiteboard, and files solo"
                >
                  <span>🤖 Connect Test Peer (Alice)</span>
                </button>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600 border border-stone-200">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  <span>Waiting for peers...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Main Content Component - Full flex containment with min-h-0 */}
        <div className="flex-1 flex flex-col min-h-0 min-w-0 overflow-hidden">
          {mainTab === 'chat' && (
            <ChatPanel onOpenFilePicker={() => setActiveTab('files')} />
          )}
          {mainTab === 'whiteboard' && <WhiteboardPanel />}
          {mainTab === 'files' && <FilesPanel />}
        </div>
      </main>
    </div>
  );
}
