import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import {
  Network,
  PlusCircle,
  LogIn,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Sparkles,
  Menu,
  X
} from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const { profile, activeRoom, connectedPeers } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => {
    return location.pathname === path;
  };

  const closeMenu = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/80 shadow-xs flex-shrink-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link to="/" onClick={closeMenu} className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-milano-700 via-milano-600 to-rose-600 flex items-center justify-center text-chiffon-200 shadow-md shadow-milano-600/25 group-hover:scale-105 transition transform">
            <Network className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="text-lg sm:text-xl font-black tracking-tight text-slate-900">
              Peer<span className="text-milano-600">Study</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-chiffon-200 text-amber-950 border border-chiffon-400/60 rounded-full shadow-xs">
              <Sparkles className="w-2.5 h-2.5 text-milano-600" />
              P2P WebRTC
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-1">
          <Link
            to="/dashboard"
            className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl transition ${
              isActive('/dashboard')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-100 shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Dashboard
          </Link>
          <Link
            to="/create"
            className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl transition ${
              isActive('/create')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-100 shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            Create Room
          </Link>
          <Link
            to="/join"
            className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl transition ${
              isActive('/join')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-100 shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Join Room
          </Link>
          <Link
            to="/settings"
            className={`flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl transition ${
              isActive('/settings')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-100 shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            <Settings className="w-4 h-4" />
            Settings
          </Link>
        </nav>

        {/* Right side Profile & Active Room pill & Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {activeRoom ? (
            <Link
              to={`/room/${activeRoom.roomId}`}
              onClick={closeMenu}
              className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs font-bold bg-chiffon-100 text-milano-800 border border-chiffon-300 shadow-xs hover:bg-chiffon-200 transition"
            >
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-milano-600 animate-pulse"></span>
              <span className="truncate max-w-[100px] sm:max-w-none">
                Room ({connectedPeers.length} peer{connectedPeers.length === 1 ? '' : 's'})
              </span>
            </Link>
          ) : (
            <div className="hidden lg:flex items-center gap-1.5 text-xs text-stone-600 bg-chiffon-100/80 px-3 py-1 rounded-full border border-chiffon-200 shadow-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-milano-600" />
              <span className="font-medium">Direct Peer-to-Peer</span>
            </div>
          )}

          {profile && (
            <Link
              to="/settings"
              onClick={closeMenu}
              className="hidden sm:flex items-center gap-2 pl-2 pr-3 py-1 rounded-full border border-stone-200 bg-white hover:border-milano-200 hover:bg-milano-50/30 transition shadow-xs"
              title="Click to view peer settings"
            >
              <div
                className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-xs"
                style={{ backgroundColor: profile.avatarColor || '#c8102e' }}
              >
                {profile.displayName.charAt(0).toUpperCase()}
              </div>
              <span className="text-xs font-semibold text-stone-800 truncate max-w-[110px]">
                {profile.displayName}
              </span>
            </Link>
          )}

          {/* Mobile menu hamburger toggle button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-chiffon-100 border border-stone-200 transition"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5 text-milano-600" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-stone-200 px-4 pt-2 pb-4 space-y-1 shadow-lg animate-in slide-in-from-top-2 duration-150">
          <Link
            to="/dashboard"
            onClick={closeMenu}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              isActive('/dashboard')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-200'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 text-milano-600" />
            <span>Dashboard</span>
          </Link>
          <Link
            to="/create"
            onClick={closeMenu}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              isActive('/create')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-200'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <PlusCircle className="w-4 h-4 text-milano-600" />
            <span>Create Room</span>
          </Link>
          <Link
            to="/join"
            onClick={closeMenu}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              isActive('/join')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-200'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <LogIn className="w-4 h-4 text-milano-600" />
            <span>Join Room</span>
          </Link>
          <Link
            to="/settings"
            onClick={closeMenu}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${
              isActive('/settings')
                ? 'bg-milano-50 text-milano-700 font-bold border border-milano-200'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <Settings className="w-4 h-4 text-milano-600" />
            <span>Settings &amp; Diagnostics</span>
          </Link>

          {profile && (
            <div className="pt-2 mt-2 border-t border-stone-100 flex items-center justify-between px-2 text-xs text-stone-500">
              <div className="flex items-center gap-2">
                <div
                  className="w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] font-bold"
                  style={{ backgroundColor: profile.avatarColor || '#c8102e' }}
                >
                  {profile.displayName.charAt(0).toUpperCase()}
                </div>
                <span className="font-bold text-stone-800">{profile.displayName}</span>
              </div>
              <span className="font-mono text-[10px] text-stone-400">Node: {profile.peerId?.slice(0, 8)}...</span>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
