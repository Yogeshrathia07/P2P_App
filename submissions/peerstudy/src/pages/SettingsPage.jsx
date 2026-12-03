import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getStorageStats, clearAllLocalData } from '../services/storage/indexedDB';
import { clearRoomMessages } from '../services/storage/messageStorage';
import { getStoredCustomICEConfig, saveCustomICEConfig, DEFAULT_STUN_SERVERS } from '../services/webrtc/iceConfig';
import { formatFileSize } from '../services/files/fileValidation';
import {
  Settings,
  User,
  HardDrive,
  Trash2,
  Wifi,
  ShieldCheck,
  Server,
  AlertTriangle,
  CheckCircle2,
  Save,
  RotateCcw,
  Sparkles
} from 'lucide-react';

export default function SettingsPage() {
  const { profile, updateProfileName, activeRoom, addToast } = useApp();

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [stats, setStats] = useState({ messageCount: 0, roomCount: 0, fileCount: 0, usageBytes: 0 });
  const [loadingStats, setLoadingStats] = useState(true);

  // STUN/TURN configuration state
  const [stunUrls, setStunUrls] = useState(DEFAULT_STUN_SERVERS.map(s => s.urls).join('\n'));
  const [turnUrl, setTurnUrl] = useState('');
  const [turnUser, setTurnUser] = useState('');
  const [turnPass, setTurnPass] = useState('');

  useEffect(() => {
    if (profile?.displayName) {
      setDisplayName(profile.displayName);
    }
  }, [profile]);

  useEffect(() => {
    async function loadStats() {
      try {
        const s = await getStorageStats();
        setStats(s);

        const custom = getStoredCustomICEConfig();
        if (custom && custom.iceServers) {
          const stuns = custom.iceServers.filter(s => !s.username).map(s => s.urls).join('\n');
          const turn = custom.iceServers.find(s => s.username);
          if (stuns) setStunUrls(stuns);
          if (turn) {
            setTurnUrl(turn.urls);
            setTurnUser(turn.username);
            setTurnPass(turn.credential || '');
          }
        }
      } catch (err) {
        console.error('Error reading stats:', err);
      } finally {
        setLoadingStats(false);
      }
    }
    loadStats();
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    await updateProfileName(displayName.trim());
  };

  const handleSaveIceConfig = (e) => {
    e.preventDefault();
    try {
      const servers = [];
      const lines = stunUrls.split('\n').map(l => l.trim()).filter(Boolean);
      for (const line of lines) {
        servers.push({ urls: line });
      }

      if (turnUrl.trim()) {
        servers.push({
          urls: turnUrl.trim(),
          username: turnUser.trim() || undefined,
          credential: turnPass.trim() || undefined
        });
      }

      saveCustomICEConfig({ iceServers: servers });
      addToast('ICE / STUN / TURN configuration saved!', 'success');
    } catch (err) {
      addToast('Failed to save ICE configuration: ' + err.message, 'error');
    }
  };

  const handleResetIceConfig = () => {
    saveCustomICEConfig(null);
    setStunUrls(DEFAULT_STUN_SERVERS.map(s => s.urls).join('\n'));
    setTurnUrl('');
    setTurnUser('');
    setTurnPass('');
    addToast('Reset to default Google & Cloudflare STUN servers', 'info');
  };

  const handleClearChatHistory = async () => {
    if (!activeRoom) {
      addToast('You must be in an active room to clear room chat, or use "Clear All Local Data".', 'warning');
      return;
    }
    if (window.confirm(`Are you sure you want to delete all messages for room "${activeRoom.name}"?`)) {
      await clearRoomMessages(activeRoom.roomId);
      addToast('Room messages cleared from IndexedDB', 'success');
      const s = await getStorageStats();
      setStats(s);
    }
  };

  const handleClearAll = async () => {
    if (window.confirm('CAUTION: This will delete ALL local study rooms, messages, shared files, and preferences from your browser. Continue?')) {
      await clearAllLocalData();
      addToast('All local storage data cleared.', 'info');
      setTimeout(() => window.location.reload(), 1000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
          <Sparkles className="w-3.5 h-3.5 text-milano-600" />
          Node Settings
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">Settings &amp; Diagnostics</h1>
        <p className="mt-1 text-stone-500 text-sm">
          Manage your local peer identity, WebRTC network configuration, and IndexedDB data.
        </p>
      </div>

      {/* User Profile Section */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-milano-600" />
          <span>Peer Identity</span>
        </h2>

        <form onSubmit={handleSaveProfile} className="space-y-4 max-w-md">
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
              Display Name
            </label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500 text-sm text-stone-800"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">
              Unique Peer Node ID
            </label>
            <input
              type="text"
              readOnly
              value={profile?.peerId || ''}
              className="w-full px-4 py-2.5 rounded-2xl border border-stone-200 bg-stone-50 font-mono text-xs text-stone-500 select-all"
            />
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 py-2.5 px-5 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-xs shadow-milano transition"
          >
            <Save className="w-3.5 h-3.5 text-chiffon-200" />
            <span>Update Display Name</span>
          </button>
        </form>
      </div>

      {/* Local Storage Inspector */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <HardDrive className="w-5 h-5 text-milano-600" />
            <span>IndexedDB Local Storage</span>
          </h2>
          <span className="text-xs font-mono font-bold text-stone-400">Database: peerstudy_db</span>
        </div>

        <p className="text-xs text-stone-500 leading-relaxed">
          PeerStudy stores room metadata, chat history, and files exclusively inside your browser's IndexedDB. No messages are sent to or stored on an external server.
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
          <div className="p-4 rounded-2xl bg-chiffon-50/70 border border-chiffon-200">
            <div className="text-xs text-stone-500 font-medium">Stored Messages</div>
            <div className="text-2xl font-black text-milano-700 mt-1">{stats.messageCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-chiffon-50/70 border border-chiffon-200">
            <div className="text-xs text-stone-500 font-medium">Study Rooms</div>
            <div className="text-2xl font-black text-milano-700 mt-1">{stats.roomCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-chiffon-50/70 border border-chiffon-200">
            <div className="text-xs text-stone-500 font-medium">Shared Files</div>
            <div className="text-2xl font-black text-milano-700 mt-1">{stats.fileCount}</div>
          </div>
          <div className="p-4 rounded-2xl bg-chiffon-50/70 border border-chiffon-200">
            <div className="text-xs text-stone-500 font-medium">Estimated Usage</div>
            <div className="text-2xl font-black text-milano-700 mt-1">{formatFileSize(stats.usageBytes)}</div>
          </div>
        </div>

        <div className="pt-3 border-t border-stone-100 flex flex-wrap gap-3">
          <button
            onClick={handleClearChatHistory}
            className="flex items-center gap-2 py-2 px-4 rounded-2xl border-2 border-stone-200 hover:bg-stone-50 text-stone-700 text-xs font-bold transition"
          >
            <Trash2 className="w-3.5 h-3.5 text-stone-500" />
            <span>Clear Current Room Chat</span>
          </button>
          <button
            onClick={handleClearAll}
            className="flex items-center gap-2 py-2 px-4 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear All Local Data &amp; Wipe IndexedDB</span>
          </button>
        </div>
      </div>

      {/* WebRTC ICE & STUN/TURN Server Configuration */}
      <div className="bg-white rounded-3xl border border-stone-200/90 shadow-sm p-6 sm:p-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Server className="w-5 h-5 text-milano-600" />
          <span>STUN &amp; TURN Network Configuration</span>
        </h2>

        <p className="text-xs text-stone-500 leading-relaxed">
          STUN servers discover your public IP address and NAT mapping. On symmetric NATs (e.g., some university campus firewalls or mobile cellular networks), direct P2P hole punching may fail without an optional TURN relay.
        </p>

        <form onSubmit={handleSaveIceConfig} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-1.5">
              STUN Servers (one URL per line)
            </label>
            <textarea
              value={stunUrls}
              onChange={(e) => setStunUrls(e.target.value)}
              rows={3}
              className="w-full font-mono text-xs p-3.5 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500"
            />
          </div>

          <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 space-y-3">
            <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
              Optional TURN Relay Server
            </h3>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-stone-600 font-medium mb-1">TURN URL</label>
                <input
                  type="text"
                  value={turnUrl}
                  onChange={(e) => setTurnUrl(e.target.value)}
                  placeholder="turn:turn.example.com:3478"
                  className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-stone-600 font-medium mb-1">Username</label>
                <input
                  type="text"
                  value={turnUser}
                  onChange={(e) => setTurnUser(e.target.value)}
                  placeholder="username"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200"
                />
              </div>
              <div>
                <label className="block text-[11px] text-stone-600 font-medium mb-1">Password</label>
                <input
                  type="password"
                  value={turnPass}
                  onChange={(e) => setTurnPass(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-stone-200"
                />
              </div>
            </div>
            <p className="text-[11px] text-stone-400 italic">
              Credentials are saved locally in your browser and never committed to source code or transmitted.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 py-2.5 px-5 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-xs shadow-milano transition"
            >
              <Save className="w-3.5 h-3.5 text-chiffon-200" />
              <span>Save ICE Config</span>
            </button>
            <button
              type="button"
              onClick={handleResetIceConfig}
              className="flex items-center gap-1.5 py-2.5 px-4 rounded-2xl border border-stone-200 hover:bg-stone-50 text-stone-700 font-bold text-xs transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </form>
      </div>

      {/* Architectural Disclosure & Honesty Card */}
      <div className="bg-gradient-to-br from-stone-900 via-stone-950 to-milano-950 text-white rounded-3xl p-6 sm:p-8 space-y-3 shadow-xl">
        <div className="flex items-center gap-2 text-chiffon-200 font-bold text-sm">
          <ShieldCheck className="w-5 h-5 text-milano-400" />
          <span>Architectural Honesty Disclosure</span>
        </div>
        <p className="text-stone-300 text-xs leading-relaxed">
          In WebRTC, peers connect directly when endpoints can perform STUN hole punching (resulting in candidate types <code className="text-chiffon-300 font-mono font-bold">host</code> on LAN or <code className="text-chiffon-300 font-mono font-bold">srflx</code> across standard NATs). However, when either peer is behind a symmetric NAT (common in mobile 4G/5G carriers and strict corporate firewalls), direct packet exchange is mathematically blocked. In those cases, WebRTC utilizes TURN relays (<code className="text-amber-300 font-mono font-bold">relay</code> candidate type). While traffic remains end-to-end encrypted under DTLS/SRTP, packets route via the TURN relay server. PeerStudy transparently reveals this candidate type on each peer card.
        </p>
      </div>
    </div>
  );
}
