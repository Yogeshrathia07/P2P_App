/* CampusRoom: serverless P2P chat + file sharing over WebRTC (PeerJS).
   PeerJS cloud is used ONLY for the first handshake; all messages travel peer-to-peer. */
const $ = s => document.querySelector(s);
const ICE = { iceServers: [                       // Problem 5: many routes so strict Wi-Fi can still connect
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  { urls: ['turn:openrelay.metered.ca:80', 'turn:openrelay.metered.ca:443', 'turns:openrelay.metered.ca:443?transport=tcp'],
    username: 'openrelayproject', credential: 'openrelayproject' }] };
const PREFIX = 'campusroom-', CHUNK = 16 * 1024, MAX_FILE = 20 * 1024 * 1024;
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
                set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} } };

const me = { uid: store.get('cr:uid', null) || uid(), name: '' };
store.set('cr:uid', me.uid);
let room = '', peer = null, conns = new Map(), msgs = [], seen = new Set(), clock = 0;
const files = {}, incoming = {};

/* ---------- messages: dedupe (4), order (3), persist (2), history (1) ---------- */
function addMsg(m) {
  if (seen.has(m.id)) return false;                      // Problem 4: unique id drops duplicates
  seen.add(m.id);
  clock = Math.max(clock, m.t || 0);                     // Problem 3: Lamport clock
  msgs.push(m);
  msgs.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1));
  store.set('cr:msgs:' + room, msgs.slice(-300));        // Problem 2: survives refresh
  render();
  return true;
}
function mkMsg(extra) { clock++; return { id: uid(), t: clock, from: me.uid, name: me.name, ts: Date.now(), ...extra }; }
function broadcast(data) { conns.forEach(c => c.open && c.send(data)); }

function sendText() {
  const v = $('#text').value.trim(); if (!v) return;
  $('#text').value = '';
  const m = mkMsg({ text: v }); addMsg(m); broadcast({ type: 'msg', m });
}

/* ---------- connections ---------- */
function setStatus(t, cls) { const s = $('#status'); s.textContent = t; s.className = 'status ' + (cls || ''); }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.add('hidden'), 3500); }

function start() {
  setStatus('connecting');
  // Everyone first tries to own the room id. The first device gets it; others join it.
  peer = new Peer(PREFIX + room, { config: ICE });
  peer.on('open', () => setStatus('online', 'ok'));
  peer.on('connection', c => setupConn(c, true));
  peer.on('disconnected', () => { setStatus('reconnecting'); try { peer.reconnect(); } catch {} });
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { peer.destroy(); joinAsGuest(); }
    else if (e.type !== 'peer-unavailable') setStatus('error: ' + e.type, 'err');
  });
}
function joinAsGuest() {
  peer = new Peer({ config: ICE });
  peer.on('open', () => { setStatus('online', 'ok'); connectTo(PREFIX + room); });
  peer.on('connection', c => setupConn(c, true));
  peer.on('disconnected', () => { setStatus('reconnecting'); try { peer.reconnect(); } catch {} });
  peer.on('error', e => { if (e.type !== 'peer-unavailable') setStatus('error: ' + e.type, 'err'); });
}
function connectTo(id) {
  if (!id || id === peer.id || conns.has(id)) return;
  setupConn(peer.connect(id, { reliable: true }), false);
}
function setupConn(c, isIncoming) {
  c.on('open', () => {
    if (conns.has(c.peer)) { c.close(); return; }
    conns.set(c.peer, c); renderPeers();
    c.send({ type: 'hello', name: me.name });
    if (isIncoming) c.send({ type: 'peers', list: [...conns.keys()].filter(k => k !== c.peer) }); // mesh discovery
    c.send({ type: 'sync', msgs: msgs.slice(-300) });    // Problem 1: late joiners get history
  });
  c.on('data', d => onData(c, d));
  c.on('close', () => { conns.delete(c.peer); renderPeers(); });
  c.on('error', () => { conns.delete(c.peer); renderPeers(); });
}
function onData(c, d) {
  if (!d || !d.type) return;
  if (d.type === 'hello') { c.pname = d.name; renderPeers(); }
  else if (d.type === 'peers') d.list.forEach(connectTo);
  else if (d.type === 'sync') (d.msgs || []).forEach(addMsg);
  else if (d.type === 'msg') addMsg(d.m);
  else if (d.type === 'file-start') incoming[d.fid] = incoming[d.fid] || { parts: [], got: 0, total: d.total, mime: d.mime };
  else if (d.type === 'file-chunk') {
    const f = incoming[d.fid]; if (!f || f.parts[d.i]) return;   // ignore duplicate chunks
    f.parts[d.i] = d.data; f.got++; files[d.fid] = { pct: Math.round(f.got / f.total * 100) };
    if (f.got === f.total) { files[d.fid] = { url: URL.createObjectURL(new Blob(f.parts, { type: f.mime })) }; delete incoming[d.fid]; }
    render();
  }
}

/* ---------- Problem 6: big files are sent in 16 KB chunks with back-pressure, size capped ---------- */
async function sendFile(file) {
  if (!file) return;
  if (file.size > MAX_FILE) return toast('File is over 20 MB. Pick a smaller one.');
  if (!conns.size) return toast('Nobody else is in the room yet.');
  const fid = uid(), total = Math.max(1, Math.ceil(file.size / CHUNK));
  const m = mkMsg({ fname: file.name, size: file.size, fid }); addMsg(m);
  files[fid] = { url: URL.createObjectURL(file) }; render();
  broadcast({ type: 'msg', m });
  broadcast({ type: 'file-start', fid, total, mime: file.type });
  for (let i = 0; i < total; i++) {
    const data = await file.slice(i * CHUNK, (i + 1) * CHUNK).arrayBuffer();
    for (const c of conns.values()) {
      if (!c.open) continue;
      while (c.dataChannel && c.dataChannel.bufferedAmount > 1e6) await new Promise(r => setTimeout(r, 40));
      c.send({ type: 'file-chunk', fid, i, data });
    }
  }
}

/* ---------- UI ---------- */
const esc = (t, tag = 'span') => { const e = document.createElement(tag); e.textContent = t; return e; };
const hue = id => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB';

function render() {
  const list = $('#list'), atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  list.replaceChildren(...msgs.map(m => {
    const li = document.createElement('li'); li.className = 'msg' + (m.from === me.uid ? ' mine' : '');
    const who = esc(m.name || 'Anon'); who.className = 'who'; who.style.color = `hsl(${hue(m.from)} 55% 40%)`;
    const t = document.createElement('time'); t.textContent = new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const head = document.createElement('div'); head.append(who, t); li.append(head);
    if (m.fid) {
      const f = files[m.fid], line = document.createElement('div');
      if (f && f.url) { const a = document.createElement('a'); a.href = f.url; a.download = m.fname; a.textContent = `${m.fname} (${kb(m.size)})`; line.append(a); }
      else if (f) { line.append(`${m.fname}: receiving ${f.pct}%`); const b = document.createElement('div'); b.className = 'bar'; b.innerHTML = `<i style="width:${f.pct}%"></i>`; line.append(b); }
      else line.append(`${m.fname} (${kb(m.size)}): file was shared before you joined`);
      li.append(line);
    } else li.append(esc(m.text, 'div'));
    return li;
  }));
  if (atEnd) list.scrollTop = list.scrollHeight;
}
function renderPeers() {
  const names = [...conns.values()].map(c => c.pname || 'someone');
  $('#peers').textContent = names.length ? `Connected directly to: ${names.join(', ')}` : 'Waiting for friends. Tap Invite to share the link.';
}
function enter(name, code) {
  me.name = name; room = code; store.set('cr:session', { name, code });
  msgs = []; seen = new Set(); store.get('cr:msgs:' + room, []).forEach(addMsg);
  $('#join').classList.add('hidden'); $('#room').classList.remove('hidden');
  $('#roomName').textContent = '#' + room; renderPeers(); render(); start();
}
function leave() { try { peer.destroy(); } catch {} conns.clear(); localStorage.removeItem('cr:session'); location.search = ''; }

$('#go').onclick = () => {
  const n = $('#name').value.trim(), c = $('#code').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (!n || !c) return toast('Enter your name and a room code (letters, numbers, dashes).');
  enter(n, c);
};
$('#send').onclick = sendText;
$('#text').onkeydown = e => { if (e.key === 'Enter') sendText(); };
$('#attach').onclick = () => $('#file').click();
$('#file').onchange = e => { sendFile(e.target.files[0]); e.target.value = ''; };
$('#leave').onclick = leave;
$('#share').onclick = async () => {
  const url = location.origin + location.pathname + '?room=' + room;
  try { if (navigator.share) await navigator.share({ title: 'CampusRoom', url }); else { await navigator.clipboard.writeText(url); toast('Invite link copied'); } } catch {}
};
const s = store.get('cr:session', null), q = new URLSearchParams(location.search).get('room');
$('#name').value = (s && s.name) || ''; $('#code').value = q || (s && s.code) || '';
if (s && s.name && (!q || q === s.code)) enter(s.name, s.code);   // Problem 2: auto-rejoin after refresh
