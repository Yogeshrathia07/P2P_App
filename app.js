/* Conva: WebRTC mesh via PeerJS (the PeerJS cloud is used ONLY for the handshake;
   messages travel directly between browsers). */
const $ = s => document.querySelector(s);
const MAX_TEXT = 500, MAX_NAME = 20, MAX_HIST = 300;
let room, peer, name, clock = 0, msgs = new Map(), conns = new Map();

// ---------- Problem 11: unguessable room codes ----------
function newCode() {
  const a = 'abcdefghjkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(8));
  return [...r].map(x => a[x % a.length]).join('');
}
const clean = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);

// ---------- Problem 2: survive refresh (localStorage) ----------
const key = () => 'conva:' + room;
function load() {
  try { (JSON.parse(localStorage.getItem(key())) || []).forEach(m => valid(m) && msgs.set(m.id, m)); } catch {}
  clock = Math.max(0, ...[...msgs.values()].map(m => m.lc));
}
function save() { try { localStorage.setItem(key(), JSON.stringify([...msgs.values()].slice(-MAX_HIST))); } catch {} }

// ---------- Problem 9: validate everything a peer sends ----------
function valid(m) {
  return m && typeof m.id === 'string' && m.id.length <= 40 && typeof m.name === 'string' && m.name.length <= MAX_NAME
    && typeof m.text === 'string' && m.text.length > 0 && m.text.length <= MAX_TEXT
    && Number.isInteger(m.lc) && m.lc >= 0 && m.lc < 1e9 && typeof m.t === 'number';
}

// ---------- Problem 4: duplicates dropped by unique id ----------
// ---------- Problem 3: Lamport clock gives one agreed order ----------
function add(m) {
  if (!valid(m) || msgs.has(m.id)) return false;
  msgs.set(m.id, { id: m.id, name: m.name, text: m.text, lc: m.lc, t: m.t, from: String(m.from || '').slice(0, 60) });
  clock = Math.max(clock, m.lc) + 1;
  return true;
}
const hue = n => { let h = 0; for (const ch of n) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
function render() {
  const log = $('#log'); log.textContent = '';
  const q = $('#search').value.trim().toLowerCase();
  let list = [...msgs.values()].sort((a, b) => a.lc - b.lc || (a.id < b.id ? -1 : 1));
  if (q) list = list.filter(m => (m.name + ' ' + m.text).toLowerCase().includes(q));
  if (!list.length) { const e = document.createElement('p'); e.className = 'empty'; e.textContent = q ? 'No messages match your search.' : 'Welcome to the chat room!'; log.append(e); }
  for (const m of list) {
    const d = document.createElement('p'); d.className = 'm'; d.style.setProperty('--c', `hsl(${hue(m.name)},85%,65%)`);
    const s = document.createElement('small'); s.textContent = new Date(m.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    d.append(s);
    if (m.from === peer.id) { const bd = document.createElement('span'); bd.className = 'badge'; bd.textContent = 'YOU'; d.append(bd); }
    const h = document.createElement('b'); h.textContent = m.name; h.style.color = `hsl(${hue(m.name)},75%,68%)`;
    const b = document.createElement('span'); b.textContent = ': ' + m.text;   // textContent: never parsed as HTML
    d.append(h, b); log.append(d);
  }
  log.scrollTop = log.scrollHeight;
  people();
}
function people() {
  const box = $('#people'); box.textContent = '';
  const names = new Set([name, ...[...msgs.values()].map(m => m.name)]);
  for (const n of names) {
    const row = document.createElement('div'); row.className = 'person';
    const av = document.createElement('span'); av.className = 'av'; av.textContent = n[0].toUpperCase(); av.style.background = `linear-gradient(135deg,hsl(${hue(n)},85%,65%),hsl(${(hue(n)+60)%360},85%,55%))`;
    const t = document.createElement('span'); t.textContent = n + (n === name ? ' (you)' : '');
    row.append(av, t); box.append(row);
  }
}
const status = () => {
  $('#viewers').textContent = conns.size + 1;
  $('#status').textContent = conns.size ? `${conns.size + 1} people connected directly, peer to peer` : 'Waiting for others to join';
};

// ---------- Networking ----------
function setup(c) {
  c.on('open', () => {
    if (conns.has(c.peer)) { c.close(); return; }
    conns.set(c.peer, c); status();
    // Problem 1: late joiners get full history from whoever they connect to
    c.send({ t: 'hello', peers: [...conns.keys()].filter(k => k !== c.peer), hist: [...msgs.values()].slice(-MAX_HIST) });
  });
  c.on('data', d => {
    if (!d || typeof d !== 'object') return;
    if (d.t === 'hello') {
      if (Array.isArray(d.peers)) d.peers.slice(0, 20).forEach(p => {
        if (typeof p === 'string' && p !== peer.id && !conns.has(p)) setup(peer.connect(p, { reliable: true }));
      });
      if (Array.isArray(d.hist) && d.hist.slice(0, MAX_HIST).map(add).some(Boolean)) { save(); render(); }
    } else if (d.t === 'msg' && add(d.m)) { save(); render(); }
  });
  c.on('close', () => { conns.delete(c.peer); status(); });
  c.on('error', () => { conns.delete(c.peer); status(); });
}
function start(joinHubFirst) {
  const hubId = 'conva-' + room;
  peer = joinHubFirst ? new Peer() : new Peer(hubId);
  peer.on('open', () => {
    if (joinHubFirst) setup(peer.connect(hubId, { reliable: true }));
    render(); status();
  });
  peer.on('connection', setup);
  peer.on('error', e => {
    if (e.type === 'unavailable-id') { peer.destroy(); start(true); }          // room already exists -> join it
    else if (e.type === 'peer-unavailable') $('#status').textContent = 'Room host offline (saved history is shown)';
  });
}
function enter(code, n) {
  room = clean(code); name = n.trim().slice(0, MAX_NAME) || 'Guest';
  if (room.length < 4) { alert('Room code must be at least 4 letters or digits.'); return; }
  localStorage.setItem('conva:name', name);
  history.replaceState(null, '', '#' + room);
  $('#join').style.display = 'none'; $('#chat').style.display = 'flex'; $('#roomName').textContent = room; $('#me').textContent = name; $('#avatar').textContent = room[0].toUpperCase(); document.body.classList.add('in-room');
  msgs = new Map(); conns = new Map(); load(); start(false);
}
$('#go').onclick = () => enter($('#code').value, $('#name').value);
$('#new').onclick = () => enter(newCode(), $('#name').value);
$('#leave').onclick = () => { peer && peer.destroy(); location.hash = ''; location.reload(); };
$('#copy').onclick = () => navigator.clipboard.writeText(location.href.split('#')[0] + '#' + room).then(() => $('#copy').textContent = 'Copied!');
$('#form').onsubmit = e => {
  e.preventDefault();
  const text = $('#text').value.trim().slice(0, MAX_TEXT); if (!text) return;
  const m = { id: crypto.randomUUID(), from: peer.id, name, text, lc: ++clock, t: Date.now() };
  add(m); save(); render(); $('#text').value = '';
  conns.forEach(c => c.open && c.send({ t: 'msg', m }));
};
$('#name').value = localStorage.getItem('conva:name') || '';
if (location.hash.length > 1) $('#code').value = clean(location.hash);

$('#search').oninput = () => peer && render();
const EMOTES = ['😂', '🔥', '👍', '❤️', '😮', '🎉', '🤔', '😎'];
EMOTES.forEach(e => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = e;
  b.onclick = () => { $('#text').value = ($('#text').value + e).slice(0, MAX_TEXT); $('#text').focus(); };
  $('#emotes').append(b);
});
$('#emoteBtn').onclick = () => { $('#emotes').hidden = !$('#emotes').hidden; };
