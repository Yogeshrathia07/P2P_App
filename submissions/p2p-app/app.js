// Uses public Google and Twilio STUN servers so peers connect across different networks
const peer = new Peer({
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' }
    ]
  }
});

const connections = [];
const seenIds = new Set(); // Prevents duplicate messages (Problem #4)
let state = JSON.parse(localStorage.getItem('syncboard_state')) || { strokes: [], messages: [] }; // Prevents data loss on refresh (Problem #2)

const canvas = document.getElementById('whiteboard');
const ctx = canvas.getContext('2d');
let drawing = false, lastX = 0, lastY = 0;

// Initialize Peer ID
peer.on('open', (id) => {
  document.getElementById('my-id').textContent = id;
  restoreState();
});

// Handle incoming connections
peer.on('connection', (conn) => setupConnection(conn));

document.getElementById('connect-btn').onclick = () => {
  const remoteId = document.getElementById('peer-id-input').value.trim();
  if (remoteId && remoteId !== peer.id) {
    setupConnection(peer.connect(remoteId));
  }
};

document.getElementById('copy-btn').onclick = () => {
  navigator.clipboard.writeText(document.getElementById('my-id').textContent);
  alert('Peer ID copied!');
};

function setupConnection(conn) {
  conn.on('open', () => {
    if (!connections.find(c => c.peer === conn.peer)) connections.push(conn);
    document.getElementById('status-text').textContent = `Connected Peers: ${connections.length}`;
    // Sync history to late joiners (Problem #1)
    conn.send({ type: 'SYNC_HISTORY', payload: state });
  });

  conn.on('data', (data) => handleIncomingData(data));
  conn.on('close', () => {
    const idx = connections.indexOf(conn);
    if (idx > -1) connections.splice(idx, 1);
    document.getElementById('status-text').textContent = `Connected Peers: ${connections.length}`;
  });
}

function broadcast(packet) {
  seenIds.add(packet.id);
  connections.forEach(conn => { if (conn.open) conn.send(packet); });
}

function handleIncomingData(data) {
  // Input validation against malformed payloads (Problem #9)
  if (!data || typeof data !== 'object') return;

  if (data.type === 'SYNC_HISTORY' && data.payload) {
    data.payload.strokes.forEach(s => { if (!seenIds.has(s.id)) applyStroke(s, false); });
    data.payload.messages.forEach(m => { if (!seenIds.has(m.id)) applyMessage(m, false); });
    saveState();
    return;
  }

  if (!data.id || seenIds.has(data.id)) return; // Drop duplicates (Problem #4)
  seenIds.add(data.id);

  if (data.type === 'DRAW') applyStroke(data, true);
  if (data.type === 'CHAT') applyMessage(data, true);
  if (data.type === 'CLEAR') clearCanvas(false);
}

// Whiteboard logic
canvas.addEventListener('pointerdown', (e) => { drawing = true; [lastX, lastY] = getCoords(e); });
canvas.addEventListener('pointerup', () => drawing = false);
canvas.addEventListener('pointermove', (e) => {
  if (!drawing) return;
  const [x, y] = getCoords(e);
  const stroke = {
    id: crypto.randomUUID(),
    type: 'DRAW',
    x0: lastX, y0: lastY, x1: x, y1: y,
    color: document.getElementById('color-picker').value,
    size: Number(document.getElementById('brush-size').value)
  };
  applyStroke(stroke, true);
  broadcast(stroke);
  [lastX, lastY] = [x, y];
});

function getCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return [(e.clientX - rect.left) * (canvas.width / rect.width), (e.clientY - rect.top) * (canvas.height / rect.height)];
}

function applyStroke(s, save) {
  seenIds.add(s.id);
  ctx.strokeStyle = s.color;
  ctx.lineWidth = s.size;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(s.x0, s.y0);
  ctx.lineTo(s.x1, s.y1);
  ctx.stroke();
  if (save) { state.strokes.push(s); saveState(); }
}

document.getElementById('clear-btn').onclick = () => {
  clearCanvas(true);
  broadcast({ id: crypto.randomUUID(), type: 'CLEAR' });
};

function clearCanvas(save) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (save) { state.strokes = []; saveState(); }
}

// Chat logic
document.getElementById('send-btn').onclick = sendChat;
document.getElementById('msg-input').addEventListener('keypress', (e) => { if (e.key === 'Enter') sendChat(); });

function sendChat() {
  const input = document.getElementById('msg-input');
  const user = document.getElementById('username-input').value.trim().slice(0, 20) || 'Peer';
  const text = input.value.trim().slice(0, 500);
  if (!text) return;

  const msg = { id: crypto.randomUUID(), type: 'CHAT', user, text };
  applyMessage(msg, true);
  broadcast(msg);
  input.value = '';
}

function applyMessage(m, save) {
  seenIds.add(m.id);
  const div = document.createElement('div');
  div.className = 'msg';
  // Using textContent prevents XSS injection (Problem #9)
  const strong = document.createElement('strong');
  strong.textContent = `${m.user}: `;
  div.appendChild(strong);
  div.appendChild(document.createTextNode(m.text));
  const box = document.getElementById('chat-box');
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
  if (save) { state.messages.push(m); saveState(); }
}

function saveState() { localStorage.setItem('syncboard_state', JSON.stringify(state)); }
function restoreState() {
  state.strokes.forEach(s => applyStroke(s, false));
  state.messages.forEach(m => applyMessage(m, false));
}
