import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  PlusCircle,
  LogIn,
  Clock,
  HardDrive,
  Users,
  MessageSquare,
  Brush,
  Share2,
  ChevronRight,
  ShieldCheck,
  Wifi,
  Trash2,
  Activity,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { deleteRoom } from '../services/storage/roomStorage';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { profile, recentRooms, activeRoom, enterRoom, addToast } = useApp();
  const [localRooms, setLocalRooms] = useState(recentRooms);

  const handleRejoinRoom = async (room) => {
    await enterRoom(room.roomId, room.name, room.isCreator);
    navigate(`/room/${room.roomId}`);
  };

  const handleDeleteRoom = async (e, roomId) => {
    e.stopPropagation();
    try {
      await deleteRoom(roomId);
      setLocalRooms((prev) => prev.filter((r) => r.roomId !== roomId));
      addToast('Room removed from recent history', 'info');
    } catch (err) {
      addToast('Failed to remove room', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-br from-chiffon-100/90 via-chiffon-50 to-white rounded-3xl p-6 sm:p-8 border border-chiffon-300/80 shadow-sm mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-milano-900 text-xs font-bold mb-3 border border-chiffon-300 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-milano-600 animate-ping"></span>
            WebRTC Node Active • Direct P2P Ready
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Welcome back, <span className="text-milano-600">{profile?.displayName || 'Student'}</span>!
          </h1>
          <p className="mt-1 text-stone-600 text-sm max-w-xl leading-relaxed">
            Create or join a decentralised study room. All data exchanges directly peer-to-peer with zero central message databases.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <Link
            to="/create"
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm shadow-milano hover:shadow-milano-lg transition transform hover:-translate-y-0.5"
          >
            <PlusCircle className="w-4 h-4 text-chiffon-300" />
            <span>New Room</span>
          </Link>
          <Link
            to="/join"
            className="flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-chiffon-50 text-milano-900 font-bold text-sm border-2 border-chiffon-300 shadow-xs transition hover:border-chiffon-400"
          >
            <LogIn className="w-4 h-4 text-milano-600" />
            <span>Join Room</span>
          </Link>
        </div>
      </div>

      {/* Main Grid: Tools & Diagnostics */}
      <div className="grid lg:grid-cols-3 gap-8 mb-8">
        {/* Quick Tools & Recent Rooms */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs hover:border-milano-200 transition">
              <div className="w-10 h-10 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-3 shadow-xs">
                <MessageSquare className="w-5 h-5 text-milano-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">P2P Chat</h3>
                <p className="text-xs text-stone-500 mt-1">Lamport logical ordering &amp; duplicate rejection</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs hover:border-milano-200 transition">
              <div className="w-10 h-10 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-3 shadow-xs">
                <Brush className="w-5 h-5 text-milano-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Shared Canvas</h3>
                <p className="text-xs text-stone-500 mt-1">Live vector synchronisation across viewports</p>
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-stone-200/90 shadow-xs hover:border-milano-200 transition">
              <div className="w-10 h-10 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-3 shadow-xs">
                <Share2 className="w-5 h-5 text-milano-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">File Transfer</h3>
                <p className="text-xs text-stone-500 mt-1">Chunked 16KB transfers with backpressure</p>
              </div>
            </div>
          </div>

          {/* Recent Rooms List */}
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-stone-100">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-milano-600" />
                <h2 className="font-bold text-slate-900 text-base">Recent Study Rooms</h2>
              </div>
              <span className="text-xs text-stone-400 font-mono">Preserved in IndexedDB</span>
            </div>

            {recentRooms && recentRooms.length > 0 ? (
              <div className="divide-y divide-stone-100">
                {recentRooms.map((room) => (
                  <div
                    key={room.roomId}
                    onClick={() => handleRejoinRoom(room)}
                    className="py-3.5 px-3 -mx-3 rounded-2xl hover:bg-chiffon-50/50 flex items-center justify-between cursor-pointer group transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-stone-100 text-stone-600 group-hover:bg-milano-100 group-hover:text-milano-700 flex items-center justify-center transition">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm group-hover:text-milano-600 transition">
                          {room.name || 'Study Room'}
                        </div>
                        <div className="text-xs text-stone-400 flex items-center gap-2 font-mono">
                          <span>Room ID: {room.roomId.slice(0, 8)}...</span>
                          <span>•</span>
                          <span>Visited {new Date(room.lastVisitedAt || room.createdAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => handleDeleteRoom(e, room.roomId)}
                        className="p-2 text-stone-300 hover:text-rose-600 rounded-xl hover:bg-rose-50 transition opacity-0 group-hover:opacity-100"
                        title="Remove from history"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-4 h-4 text-stone-300 group-hover:text-milano-600 group-hover:translate-x-0.5 transition" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="w-12 h-12 rounded-2xl bg-chiffon-100 text-milano-600 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-stone-700">No recent study rooms found</p>
                <p className="text-xs text-stone-400 mt-1">Create or join a room to begin collaborating.</p>
              </div>
            )}
          </div>
        </div>

        {/* Network Diagnostics */}
        <div className="space-y-6">
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 text-base mb-4 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-milano-600" />
              <span>WebRTC Node Diagnostics</span>
            </h3>

            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="text-stone-500 font-medium">Local Peer Node:</span>
                <span className="font-mono font-bold text-stone-800 bg-stone-100 px-2 py-0.5 rounded">
                  {profile?.peerId || 'Loading...'}
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="text-stone-500 font-medium">WebRTC Stack:</span>
                <span className="font-bold text-emerald-600 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" /> Direct P2P Supported
                </span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="text-stone-500 font-medium">Local Storage:</span>
                <span className="font-bold text-stone-800">IndexedDB (`peerstudy_db`)</span>
              </div>

              <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                <span className="text-stone-500 font-medium">Default STUN:</span>
                <span className="font-mono text-stone-600 truncate max-w-[150px]">
                  google:19302
                </span>
              </div>

              <div className="p-3.5 rounded-2xl bg-chiffon-50/70 border border-chiffon-200 text-stone-700 leading-relaxed text-xs">
                <strong className="text-milano-800">Direct NAT Discovery:</strong> STUN discovers reflexive addresses for direct NAT hole punching. For symmetric enterprise networks, TURN fallback can be configured in Settings.
              </div>
            </div>
          </div>

          {/* Quick Guide Card */}
          <div className="bg-gradient-to-br from-stone-900 via-stone-950 to-milano-950 text-white rounded-3xl p-6 shadow-md">
            <div className="flex items-center gap-2 text-chiffon-200 font-bold text-sm mb-2">
              <Sparkles className="w-4 h-4 text-chiffon-300" />
              <span>Two-Window Testing Guide</span>
            </div>
            <p className="text-xs text-stone-300 leading-relaxed mb-3">
              To verify WebRTC communication instantly on this machine:
            </p>
            <ol className="text-xs text-stone-300 space-y-2 list-decimal pl-4">
              <li>Open this tab and click <strong>Create Room</strong> to generate an offer.</li>
              <li>Open an <strong>Incognito window</strong> and click <strong>Join Room</strong>.</li>
              <li>Exchange the generated tokens to open the direct P2P channel!</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
