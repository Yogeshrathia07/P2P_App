import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Network,
  Shield,
  MessageSquare,
  Share2,
  Brush,
  Clock,
  HardDrive,
  Users,
  ArrowRight,
  CheckCircle2,
  Lock,
  Zap,
  ServerOff,
  Sparkles,
  Wifi,
  ChevronRight,
  HelpCircle,
  FileText,
  Activity,
  Layers,
  Check
} from 'lucide-react';

export default function LandingPage() {
  const [activeDemoTab, setActiveDemoTab] = useState('chat');
  const [faqOpen, setFaqOpen] = useState({ 0: true });

  const toggleFaq = (index) => {
    setFaqOpen((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  return (
    <div className="w-full bg-stone-50 selection:bg-chiffon-200 selection:text-milano-900">
      
      {/* Top Banner Notice */}
      <div className="w-full bg-gradient-to-r from-milano-900 via-milano-700 to-rose-900 text-chiffon-100 text-xs py-2 px-4 text-center font-medium border-b border-milano-950/40">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <Sparkles className="w-3.5 h-3.5 text-chiffon-300 animate-pulse" />
          Zero Central Database • Pure Browser-to-Browser WebRTC Mesh • 100% Student Privacy
        </span>
      </div>

      {/* Hero Section */}
      <section className="relative w-full flex-shrink-0 overflow-hidden pt-8 pb-16 md:pt-12 md:pb-20 bg-gradient-to-b from-chiffon-50/80 via-white to-stone-50 border-b border-stone-200/60">
        {/* Ambient Gradient Glows in Milano Red and Lemon Chiffon */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-full h-96 pointer-events-none overflow-hidden -z-10">
          <div className="absolute top-4 left-1/4 w-72 h-72 bg-chiffon-200/60 rounded-full blur-3xl transform -translate-x-1/2"></div>
          <div className="absolute top-12 right-1/4 w-80 h-80 bg-milano-200/25 rounded-full blur-3xl transform translate-x-1/2"></div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-4xl mx-auto">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-chiffon-100 border border-chiffon-300 text-milano-900 text-xs font-bold mb-4 sm:mb-5 shadow-sm">
              <span className="flex h-2 w-2 rounded-full bg-milano-600 animate-ping"></span>
              <span>Next-Generation P2P Academic Workspace</span>
              <span className="hidden sm:inline text-milano-300">•</span>
              <span className="hidden sm:inline font-mono text-[11px] text-milano-700">RFC 5389 / STUN / SCTP</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-slate-900 leading-[1.1]">
              Study Together.{' '}
              <span className="bg-gradient-to-r from-milano-600 via-rose-600 to-milano-700 bg-clip-text text-transparent">
                Connect Directly.
              </span>
            </h1>

            {/* Subheadline */}
            <p className="mt-4 sm:mt-5 text-base sm:text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
              PeerStudy connects study partners <strong>browser-to-browser</strong> using WebRTC. Exchange real-time messages, draw on a shared vector whiteboard, and stream files up to 50MB with zero cloud intermediaries.
            </p>

            {/* CTA Buttons */}
            <div className="mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                to="/create"
                className="w-full sm:w-auto flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-milano-600 via-milano-700 to-rose-700 hover:from-milano-700 hover:to-milano-800 text-white font-bold text-sm sm:text-base shadow-milano hover:shadow-milano-lg transition transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>Create a Study Room</span>
                <ArrowRight className="w-4 h-4 text-chiffon-300" />
              </Link>
              
              <Link
                to="/join"
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-chiffon-100 hover:bg-chiffon-200 text-milano-900 font-bold text-sm sm:text-base border-2 border-chiffon-300/80 shadow-sm transition hover:border-chiffon-400"
              >
                <span>Join via Invitation</span>
              </Link>
            </div>

            {/* Micro Feature Indicators */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-4 sm:gap-6 text-xs text-stone-500 font-medium">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-milano-600" />
                <span>Zero Account Signup</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-milano-600" />
                <span>No Central Message Database</span>
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-milano-600" />
                <span>End-to-End DTLS Encrypted</span>
              </div>
            </div>
          </div>

          {/* Live Interactive Hero Preview Card */}
          <div className="mt-8 sm:mt-12 max-w-5xl mx-auto rounded-3xl bg-white border border-stone-200/90 shadow-2xl overflow-hidden">
            {/* Mock Window Titlebar */}
            <div className="bg-stone-900 px-4 py-3 flex items-center justify-between border-b border-stone-800">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-rose-500/80"></div>
                  <div className="w-3 h-3 rounded-full bg-amber-400/80"></div>
                  <div className="w-3 h-3 rounded-full bg-emerald-500/80"></div>
                </div>
                <span className="ml-2 font-mono text-xs text-stone-400 hidden sm:inline">
                  peerstudy://room/distributed-systems-lab
                </span>
              </div>

              {/* Status Indicator */}
              <div className="flex items-center gap-2">
                <div className="px-2.5 py-0.5 rounded-full bg-milano-950/80 border border-milano-700/50 text-chiffon-200 text-[11px] font-mono flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>Direct P2P DataChannel Active (14ms RTT)</span>
                </div>
              </div>
            </div>

            {/* Interactive Preview Tabs */}
            <div className="bg-stone-50 px-6 py-2 border-b border-stone-200 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveDemoTab('chat')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeDemoTab === 'chat'
                      ? 'bg-milano-600 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Real-Time Chat</span>
                </button>
                <button
                  onClick={() => setActiveDemoTab('whiteboard')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeDemoTab === 'whiteboard'
                      ? 'bg-milano-600 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                  }`}
                >
                  <Brush className="w-3.5 h-3.5" />
                  <span>Shared Whiteboard</span>
                </button>
                <button
                  onClick={() => setActiveDemoTab('files')}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                    activeDemoTab === 'files'
                      ? 'bg-milano-600 text-white shadow-xs'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/60'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Chunked Files</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-2 text-xs text-stone-500 font-mono">
                <span className="w-2 h-2 rounded-full bg-chiffon-500"></span>
                <span>Lamport Logical Clock: L: 16</span>
              </div>
            </div>

            {/* Demo Body */}
            <div className="p-6 md:p-8 bg-white min-h-[300px] flex flex-col justify-center">
              {activeDemoTab === 'chat' && (
                <div className="space-y-4 max-w-2xl mx-auto w-full">
                  {/* Remote Message */}
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-stone-700 text-white flex items-center justify-center text-xs font-bold">
                      A
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-bold text-stone-800">Alice (Host)</span>
                        <span className="text-[10px] text-stone-400">10:14 AM</span>
                        <span className="px-1.5 py-0.5 rounded bg-chiffon-100 text-amber-900 font-mono text-[9px] border border-chiffon-300">
                          L: 14
                        </span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-stone-100 text-stone-800 text-sm leading-relaxed border border-stone-200/70 rounded-tl-xs">
                        Hey team! Did everyone finish reading Section 3 on Lamport Logical Clocks? I'm opening the whiteboard to sketch the causality graph.
                      </div>
                    </div>
                  </div>

                  {/* Local User Message in Milano Red */}
                  <div className="flex items-start gap-3 flex-row-reverse ml-auto">
                    <div className="w-8 h-8 rounded-full bg-milano-600 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                      Y
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1 justify-end">
                        <span className="px-1.5 py-0.5 rounded bg-chiffon-100 text-amber-900 font-mono text-[9px] border border-chiffon-300">
                          L: 15
                        </span>
                        <span className="text-[10px] text-stone-400">10:15 AM</span>
                        <span className="text-xs font-bold text-stone-800">You</span>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 text-white text-sm leading-relaxed rounded-tr-xs shadow-milano">
                        Yes! I just uploaded my lecture notes (PDF). The file transferred straight through the WebRTC DataChannel in under a second.
                      </div>
                      <div className="text-right text-[10px] text-milano-600 font-semibold mt-1 flex items-center justify-end gap-1">
                        <span>Delivered to 3 peers</span>
                        <Check className="w-3 h-3 text-milano-600" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeDemoTab === 'whiteboard' && (
                <div className="text-center p-6 border-2 border-dashed border-stone-200 rounded-2xl bg-chiffon-50/40">
                  <div className="w-12 h-12 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
                    <Brush className="w-6 h-6 text-milano-600" />
                  </div>
                  <h4 className="font-bold text-stone-800 text-base">Multi-Participant Vector Canvas</h4>
                  <p className="text-xs text-stone-500 max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                    Strokes stream via normalized coordinates <code className="text-milano-700 font-mono font-bold">(x/W, y/H)</code> so sketches render proportionally on iPads, MacBooks, and 4K displays alike.
                  </p>
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-stone-200 shadow-xs text-xs font-semibold text-stone-700">
                    <span className="w-2 h-2 rounded-full bg-milano-600"></span>
                    <span>Pen • Eraser • Rectangles • Circles • Normalized Coordinate Sync</span>
                  </div>
                </div>
              )}

              {activeDemoTab === 'files' && (
                <div className="max-w-lg mx-auto w-full p-4 rounded-2xl bg-stone-50 border border-stone-200/80">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-milano-100 text-milano-600">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-stone-800">Distributed_Systems_Ch3.pdf</div>
                        <div className="text-[10px] text-stone-400">12.4 MB • 794 Chunks (16KB)</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-milano-700 font-mono">100% Complete</span>
                  </div>

                  <div className="w-full h-2 bg-stone-200 rounded-full overflow-hidden mb-2">
                    <div className="h-full bg-gradient-to-r from-milano-600 to-rose-600 rounded-full w-full"></div>
                  </div>
                  <div className="flex justify-between text-[10px] text-stone-400 font-mono">
                    <span>Backpressure threshold: 64 KB</span>
                    <span>Encrypted SCTP Payload</span>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Diagnostic Ribbon */}
            <div className="bg-stone-50 px-6 py-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5 text-stone-600">
                  <ServerOff className="w-3.5 h-3.5 text-milano-600" />
                  <span>Central Database: <strong>0 B</strong></span>
                </div>
                <div className="flex items-center gap-1.5 text-stone-600">
                  <HardDrive className="w-3.5 h-3.5 text-amber-600" />
                  <span>Local IndexedDB: <strong>Active</strong></span>
                </div>
              </div>
              <div className="text-stone-400 font-mono text-[11px]">
                RFC 8831 WebRTC DataChannel Protocol
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Banner */}
      <section className="w-full flex-shrink-0 py-12 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-6 rounded-2xl bg-chiffon-50/60 border border-chiffon-200 shadow-xs">
              <div className="text-3xl sm:text-4xl font-black text-milano-700">0</div>
              <div className="mt-1 font-bold text-sm text-stone-800">Cloud Relays</div>
              <div className="text-xs text-stone-500 mt-0.5">True Peer-to-Peer</div>
            </div>

            <div className="p-6 rounded-2xl bg-chiffon-50/60 border border-chiffon-200 shadow-xs">
              <div className="text-3xl sm:text-4xl font-black text-milano-700">&lt; 15ms</div>
              <div className="mt-1 font-bold text-sm text-stone-800">LAN Latency</div>
              <div className="text-xs text-stone-500 mt-0.5">Sub-second P2P speed</div>
            </div>

            <div className="p-6 rounded-2xl bg-chiffon-50/60 border border-chiffon-200 shadow-xs">
              <div className="text-3xl sm:text-4xl font-black text-milano-700">50 MB</div>
              <div className="mt-1 font-bold text-sm text-stone-800">File Transfers</div>
              <div className="text-xs text-stone-500 mt-0.5">16KB Chunked streaming</div>
            </div>

            <div className="p-6 rounded-2xl bg-chiffon-50/60 border border-chiffon-200 shadow-xs">
              <div className="text-3xl sm:text-4xl font-black text-milano-700">100%</div>
              <div className="mt-1 font-bold text-sm text-stone-800">Client-Side</div>
              <div className="text-xs text-stone-500 mt-0.5">GitHub Pages static host</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Handshake Section */}
      <section className="w-full flex-shrink-0 py-20 bg-stone-50 border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5 text-milano-600" />
              Signalling Protocol
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              How WebRTC Connects Two Devices Directly
            </h2>
            <p className="mt-3 text-stone-600 text-base leading-relaxed">
              Traditional apps stream every keystroke through AWS or Firebase. PeerStudy exchanges connection metadata once, then hands full communication to direct DTLS/SCTP channels.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Step 1 */}
            <div className="relative p-7 rounded-3xl bg-white border border-stone-200 shadow-sm flex flex-col hover:border-milano-200 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-milano-600 to-rose-600 text-white flex items-center justify-center font-black text-xl mb-5 shadow-milano">
                1
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-milano-600 mb-1">Offer Generation</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Host Creates Room Offer</h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Device A queries Google and Cloudflare STUN servers to discover its public reflexive IP, bundles the SDP Offer, and packages it into a single QR code or compact token.
              </p>
              <div className="mt-auto pt-4 border-t border-stone-100 text-xs font-semibold text-milano-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-milano-600" />
                Atomic `PEER1:` Encoded Token
              </div>
            </div>

            {/* Step 2 */}
            <div className="relative p-7 rounded-3xl bg-white border border-stone-200 shadow-sm flex flex-col hover:border-milano-200 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-600 text-white flex items-center justify-center font-black text-xl mb-5 shadow-sm">
                2
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">Signalling Handshake</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Peer Scans &amp; Answers</h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                Device B points its webcam at the QR code, parses the remote SDP offer, collects its own network candidates, and returns an Answer Token back to Device A.
              </p>
              <div className="mt-auto pt-4 border-t border-stone-100 text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-amber-600" />
                Zero Chat Data Transmitted
              </div>
            </div>

            {/* Step 3 */}
            <div className="relative p-7 rounded-3xl bg-white border border-stone-200 shadow-sm flex flex-col hover:border-milano-200 transition">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center font-black text-xl mb-5 shadow-sm">
                3
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-600 mb-1">Encrypted Channel</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Direct Collaboration</h3>
              <p className="text-sm text-stone-600 leading-relaxed mb-6">
                NAT hole-punching succeeds. The encrypted RTCDataChannel opens directly between both laptops. Chat, files, and whiteboard coordinates stream with sub-second latency.
              </p>
              <div className="mt-auto pt-4 border-t border-stone-100 text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                DTLS 1.2+ Direct Socket
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Grid Features Section */}
      <section className="w-full flex-shrink-0 py-20 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
              <Layers className="w-3.5 h-3.5 text-milano-600" />
              Engineered Architecture
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-900">
              Built to Solve Real Distributed System Challenges
            </h2>
            <p className="mt-3 text-stone-600">
              PeerStudy tackles the fundamental limitations of decentralized peer-to-peer networking.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Bento Card 1: Lamport Logical Clocks */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <Clock className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">Problem 3 Solved</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Lamport Logical Clocks</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Device clocks drift. PeerStudy assigns causal Lamport timestamps ($L+1$) with a 4-tier tie-breaking comparator to guarantee every student observes identical message order.
              </p>
            </div>

            {/* Bento Card 2: Late-Joiner History Sync */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <Activity className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">Problem 1 Solved</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Late-Joiner History Sync</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                No central server means no server archive. When a student joins late, their browser automatically pulls previous chat logs in bounded 40-message batches from existing peers.
              </p>
            </div>

            {/* Bento Card 3: IndexedDB Persistence */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <HardDrive className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">Problem 2 Solved</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Data Retained on Refresh</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Accidental page reload? All study rooms, previous messages, and downloaded files restore immediately from client-side IndexedDB (`peerstudy_db`).
              </p>
            </div>

            {/* Bento Card 4: Duplicate Message Defense */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <Shield className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">Problem 4 Solved</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Automatic Deduplication</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Multi-peer mesh forwarding and reconnects often deliver duplicate packets. An in-memory 5,000-entry LRU cache and primary key constraints drop duplicates instantly.
              </p>
            </div>

            {/* Bento Card 5: Chunked File Transfer & Backpressure */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <Share2 className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">High-Throughput P2P</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">16KB Chunking &amp; Flow Control</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Large files bypass SCTP limits through 16KB chunking. Flow control uses `bufferedAmountLowThreshold` (64KB) to prevent browser buffer crashes during heavy transfers.
              </p>
            </div>

            {/* Bento Card 6: Untrusted Peer Security */}
            <div className="p-7 rounded-3xl bg-stone-50/80 border border-stone-200 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-2xl bg-chiffon-200 text-milano-700 flex items-center justify-center mb-5 shadow-xs">
                <Lock className="w-5 h-5 text-milano-600" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-milano-700 mb-1">Problem 9 Solved</div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Strict Input Security</h3>
              <p className="text-xs text-stone-600 leading-relaxed">
                Every peer is untrusted. Messages pass strict schema validation, 35 msg/sec rate limiting, 4,000-char limits, and render strictly as plain text nodes (zero innerHTML).
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Table: PeerStudy vs Traditional Cloud Chat */}
      <section className="w-full flex-shrink-0 py-20 bg-stone-50 border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-black text-slate-900">
              Why Decentralised Architecture Matters
            </h2>
            <p className="text-stone-600 text-sm mt-2">
              How PeerStudy differs from traditional cloud platforms like Discord, Slack, and Microsoft Teams.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="bg-stone-900 text-white">
                    <th className="p-4 sm:p-5 font-bold">Feature / Metric</th>
                    <th className="p-4 sm:p-5 font-bold text-chiffon-200 bg-milano-900">
                      PeerStudy (WebRTC P2P)
                    </th>
                    <th className="p-4 sm:p-5 font-semibold text-stone-400">
                      Traditional Cloud Apps (Discord/Slack)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  <tr>
                    <td className="p-4 sm:p-5 font-medium text-stone-800">Message Storage</td>
                    <td className="p-4 sm:p-5 bg-chiffon-50/50 text-milano-900 font-bold">
                      Zero cloud storage • 100% Local IndexedDB
                    </td>
                    <td className="p-4 sm:p-5 text-stone-500">Stored indefinitely on commercial servers</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-medium text-stone-800">Connection Privacy</td>
                    <td className="p-4 sm:p-5 bg-chiffon-50/50 text-milano-900 font-bold">
                      Direct browser-to-browser DTLS 1.2+
                    </td>
                    <td className="p-4 sm:p-5 text-stone-500">Decrypted and routed via central backend</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-medium text-stone-800">Latency on LAN</td>
                    <td className="p-4 sm:p-5 bg-chiffon-50/50 text-milano-900 font-bold">
                      5ms - 15ms (Direct Wi-Fi / Ethernet)
                    </td>
                    <td className="p-4 sm:p-5 text-stone-500">60ms - 200ms (Must route through cloud data centers)</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-medium text-stone-800">Data Ownership &amp; Wipe</td>
                    <td className="p-4 sm:p-5 bg-chiffon-50/50 text-milano-900 font-bold">
                      One-click complete browser database purge
                    </td>
                    <td className="p-4 sm:p-5 text-stone-500">Requires formal GDPR request; backups persist</td>
                  </tr>
                  <tr>
                    <td className="p-4 sm:p-5 font-medium text-stone-800">Server Outage Resilience</td>
                    <td className="p-4 sm:p-5 bg-chiffon-50/50 text-milano-900 font-bold">
                      Continues working if cloud server dies
                    </td>
                    <td className="p-4 sm:p-5 text-stone-500">Complete outage if backend goes down</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Frequently Asked Questions */}
      <section className="w-full flex-shrink-0 py-20 bg-white border-b border-stone-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-100 text-milano-900 border border-chiffon-300 text-xs font-bold uppercase tracking-wider mb-2">
              <HelpCircle className="w-3.5 h-3.5 text-milano-600" />
              Frequently Asked Questions
            </div>
            <h2 className="text-3xl font-black text-slate-900">
              Clear Answers About Our Decentralized Architecture
            </h2>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "How does PeerStudy work without a backend server?",
                a: "PeerStudy uses WebRTC (Web Real-Time Communication), a standard supported by all modern browsers. Signalling metadata (IP addresses and connection capabilities) is exchanged manually via QR codes or copyable tokens. Once this initial handshake is complete, an encrypted RTCDataChannel connects the two browsers directly."
              },
              {
                q: "Can anyone else see our chat messages or drawings?",
                a: "No. All application data flows directly over DTLS/SCTP tunnels established between the connected peers. Because there is no central database or chat server, nobody—not even the developers of PeerStudy—can read your messages or access your files."
              },
              {
                q: "What happens if I refresh my browser tab?",
                a: "Your previous chat history, room metadata, and shared files are preserved in your local IndexedDB storage and will be re-rendered upon reload. However, because WebRTC sockets are in-memory browser objects, you will need to re-invite your peer to re-establish the live connection."
              },
              {
                q: "When is a TURN server required?",
                a: "STUN servers discover public IP addresses and allow direct connection across most consumer routers. However, when both devices are on strict symmetric NATs (common on cellular data networks or restrictive campus firewalls), direct hole punching is blocked. In those scenarios, an optional TURN relay can be configured in the Settings page to forward encrypted packets."
              }
            ].map((faq, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-stone-200 bg-stone-50 overflow-hidden transition"
              >
                <button
                  onClick={() => toggleFaq(idx)}
                  className="w-full p-5 text-left font-bold text-stone-900 text-sm flex items-center justify-between gap-4"
                >
                  <span>{faq.q}</span>
                  <ChevronRight
                    className={`w-4 h-4 text-milano-600 transition-transform ${
                      faqOpen[idx] ? 'rotate-90' : ''
                    }`}
                  />
                </button>
                {faqOpen[idx] && (
                  <div className="px-5 pb-5 text-xs text-stone-600 leading-relaxed border-t border-stone-200/60 pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA Banner */}
      <section className="w-full flex-shrink-0 py-20 bg-gradient-to-br from-milano-950 via-milano-900 to-rose-950 text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] -z-10"></div>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 text-chiffon-200 text-xs font-bold mb-6 backdrop-blur-sm border border-white/15">
            <Sparkles className="w-4 h-4 text-chiffon-300" />
            University Peer-to-Peer Study Network
          </div>

          <h2 className="text-3xl sm:text-5xl font-black tracking-tight mb-6">
            Ready to study directly with your peers?
          </h2>

          <p className="text-chiffon-100/80 text-base sm:text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
            Create an encrypted study room in seconds. No cloud storage, no account registration, and zero third-party tracking.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              to="/create"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-chiffon-200 hover:bg-chiffon-300 text-milano-950 font-black text-base shadow-lg transition transform hover:-translate-y-0.5"
            >
              Start a Study Room Now
            </Link>
            <Link
              to="/join"
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-base border border-white/20 transition"
            >
              Join Existing Room
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full flex-shrink-0 py-10 bg-stone-900 text-stone-400 text-xs border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-white font-bold">
            <div className="w-6 h-6 rounded-lg bg-milano-600 flex items-center justify-center text-chiffon-200">
              <Network className="w-3.5 h-3.5" />
            </div>
            <span>PeerStudy — Decentralised P2P Study Platform</span>
          </div>

          <div className="text-stone-400">
            Styled in <span className="text-milano-400 font-semibold">Milano Red</span> &amp; <span className="text-chiffon-300 font-semibold">Lemon Chiffon</span> • Hosted on GitHub Pages
          </div>
        </div>
      </footer>
    </div>
  );
}
