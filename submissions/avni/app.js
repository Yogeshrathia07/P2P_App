import { joinRoom, selfId } from 'https://esm.run/trystero@0.26.0';

const APP_ID = 'upes-syncpulse-p2p-study-v1';
const MAX_TEXT_LEN = 500;

let room = null;
let currentRoomName = '';
let myName = '';
let lamportClock = 0;

const peers = new Map();      
const messagesMap = new Map();
const cardsMap = new Map();   
const flippedSet = new Set();  

const $ = (id) => document.getElementById(id);
const lobby = $('lobby');
const workspace = $('workspace');
const roomControls = $('roomControls');


if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}


function openDB(roomName) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(`SyncPulseDB_${roomName}`, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('messages')) {
        db.createObjectStore('messages', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('cards')) {
        db.createObjectStore('cards', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function saveLocal(storeName, item) {
  try {
    const db = await openDB(currentRoomName);
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(item);
  } catch (e) {
    console.warn('IndexedDB write skipped:', e);
  }
}

async function loadLocalState(roomName) {
  try {
    const db = await openDB(roomName);
    const readAll = (store) =>
      new Promise((res) => {
        const tx = db.transaction(store, 'readonly');
        const req = tx.objectStore(store).getAll();
        req.onsuccess = () => res(req.result || []);
        req.onerror = () => res([]);
      });

    const [savedMsgs, savedCards] = await Promise.all([
      readAll('messages'),
      readAll('cards'),
    ]);

    savedMsgs.forEach((m) => {
      messagesMap.set(m.id, m);
      lamportClock = Math.max(lamportClock, m.clock || 0);
    });

    savedCards.forEach((c) => {
      cardsMap.set(c.id, c);
      lamportClock = Math.max(lamportClock, c.clock || 0);
    });
  } catch (e) {
    console.warn('IndexedDB read skipped:', e);
  }
}


$('displayName').value = localStorage.getItem('sp_name') || '';
const urlRoom = new URLSearchParams(location.search).get('room');
$('roomInput').value = urlRoom || localStorage.getItem('sp_room') || '';

$('genRoomBtn').onclick = () => {
  const rand = crypto.getRandomValues(new Uint32Array(2));
  $('roomInput').value = `study-${rand[0].toString(36)}-${rand[1].toString(36).slice(0, 4)}`;
};

function sanitize(str, max = MAX_TEXT_LEN) {
  if (typeof str !== 'string') return '';
  return str.trim().slice(0, max);
}

function nextClock(receivedClock = 0) {
  lamportClock = Math.max(lamportClock, receivedClock) + 1;
  return lamportClock;
}


function compareLamport(a, b) {
  if (a.clock !== b.clock) return a.clock - b.clock;
  return a.senderId.localeCompare(b.senderId);
}

function renderPeers() {
  const bar = $('peerBar');
  bar.innerHTML = '';

  const label = document.createElement('span');
  label.textContent = `Peers (${peers.size + 1}):`;
  bar.appendChild(label);

  const selfEl = document.createElement('span');
  selfEl.className = 'peer-chip';
  selfEl.textContent = `${myName} (You)`;
  bar.appendChild(selfEl);

  peers.forEach((name, id) => {
    const chip = document.createElement('span');
    chip.className = 'peer-chip';
    chip.textContent = name || id.slice(0, 6);
    bar.appendChild(chip);
  });

  $('connDot').classList.toggle('online', peers.size > 0);
}

function renderMessages() {
  const box = $('messages');
  box.innerHTML = '';
  const sorted = Array.from(messagesMap.values()).sort(compareLamport);

  for (const m of sorted) {
    const div = document.createElement('div');
    div.className = 'msg' + (m.senderId === selfId ? ' mine' : '');

    const head = document.createElement('div');
    head.className = 'msg-head';

    const senderSpan = document.createElement('strong');
    senderSpan.textContent = m.senderId === selfId ? 'You' : m.senderName;

    const clockSpan = document.createElement('span');
    clockSpan.textContent = `#${m.clock}`;
    head.append(senderSpan, clockSpan);

    const body = document.createElement('div');
    body.textContent = m.text; // XSS-safe text rendering

    div.append(head, body);
    box.appendChild(div);
  }
  box.scrollTop = box.scrollHeight;
}

function appendSystemNotice(text) {
  const box = $('messages');
  const div = document.createElement('div');
  div.className = 'msg sys';
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

function renderCards() {
  const grid = $('cardsGrid');
  grid.innerHTML = '';
  const sorted = Array.from(cardsMap.values()).sort(compareLamport);
  $('cardCount').textContent = sorted.length;

  for (const c of sorted) {
    const isFlipped = flippedSet.has(c.id);
    const card = document.createElement('div');
    card.className = 'flashcard' + (isFlipped ? ' flipped' : '');

    const tag = document.createElement('div');
    tag.className = 'card-tag';
    tag.textContent = isFlipped ? 'Answer' : 'Question';

    const body = document.createElement('div');
    body.className = 'card-body';
    body.textContent = isFlipped ? c.answer : c.question; // XSS-safe text rendering

    const meta = document.createElement('div');
    meta.className = 'card-meta';

    const author = document.createElement('span');
    author.textContent = `By ${c.senderName}`;

    const flipHint = document.createElement('span');
    flipHint.textContent = isFlipped ? 'Show Q' : 'Flip';
    meta.append(author, flipHint);

    card.append(tag, body, meta);
    card.onclick = () => {
      if (flippedSet.has(c.id)) flippedSet.delete(c.id);
      else flippedSet.add(c.id);
      renderCards();
    };
    grid.appendChild(card);
  }
}

async function enterRoom() {
  myName = sanitize($('displayName').value, 24) || `Student-${selfId.slice(0, 4)}`;
  currentRoomName = sanitize($('roomInput').value, 40);
  const password = $('roomPass').value;

  if (!currentRoomName) {
    alert('Please enter or generate a room code.');
    return;
  }

  localStorage.setItem('sp_name', myName);
  localStorage.setItem('sp_room', currentRoomName);

  const url = new URL(location.href);
  url.searchParams.set('room', currentRoomName);
  history.replaceState({}, '', url);

  await loadLocalState(currentRoomName);

  const config = {
    appId: APP_ID,
    rtcConfig: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ],
    },
  };
  if (password) config.password = password;

  room = joinRoom(config, currentRoomName);

  const [sendName, getName] = room.makeAction('name');
  const [sendChat, getChat] = room.makeAction('chat');
  const [sendCard, getCard] = room.makeAction('card');
  const [sendSync, getSync] = room.makeAction('sync');

  room.onPeerJoin((peerId) => {
    sendName(myName, peerId);
    // Automatically sync full room history to late joiners
    sendSync(
      {
        messages: Array.from(messagesMap.values()),
        cards: Array.from(cardsMap.values()),
      },
      peerId
    );
  });

  room.onPeerLeave((peerId) => {
    const leftName = peers.get(peerId) || 'A peer';
    peers.delete(peerId);
    renderPeers();
    appendSystemNotice(`${leftName} left the study room.`);
  });

  getName((name, peerId) => {
    const cleanName = sanitize(name, 24) || peerId.slice(0, 6);
    const isNew = !peers.has(peerId);
    peers.set(peerId, cleanName);
    renderPeers();
    if (isNew) appendSystemNotice(`${cleanName} joined the room.`);
  });

  getChat((data, peerId) => {
    if (!data || typeof data.id !== 'string' || messagesMap.has(data.id)) return;
    const cleanText = sanitize(data.text, MAX_TEXT_LEN);
    if (!cleanText) return;

    const clock = Number.isFinite(data.clock) ? data.clock : 1;
    nextClock(clock);

    const msg = {
      id: data.id,
      senderId: peerId,
      senderName: sanitize(data.senderName, 24) || peers.get(peerId) || 'Peer',
      text: cleanText,
      clock,
    };
    messagesMap.set(msg.id, msg);
    saveLocal('messages', msg);
    renderMessages();
  });

  getCard((data, peerId) => {
    if (!data || typeof data.id !== 'string' || cardsMap.has(data.id)) return;
    const q = sanitize(data.question, 200);
    const a = sanitize(data.answer, 400);
    if (!q || !a) return;

    const clock = Number.isFinite(data.clock) ? data.clock : 1;
    nextClock(clock);

    const card = {
      id: data.id,
      senderId: peerId,
      senderName: sanitize(data.senderName, 24) || peers.get(peerId) || 'Peer',
      question: q,
      answer: a,
      clock,
    };
    cardsMap.set(card.id, card);
    saveLocal('cards', card);
    renderCards();
  });

  // Deduplicated history merge on late-joiner sync
  getSync((payload) => {
    if (!payload || typeof payload !== 'object') return;
    let updatedMsgs = false;
    let updatedCards = false;

    if (Array.isArray(payload.messages)) {
      for (const m of payload.messages.slice(-200)) {
        if (m && typeof m.id === 'string' && !messagesMap.has(m.id)) {
          const text = sanitize(m.text, MAX_TEXT_LEN);
          if (!text) continue;
          const clock = Number.isFinite(m.clock) ? m.clock : 1;
          nextClock(clock);
          const cleanMsg = {
            id: m.id,
            senderId: sanitize(m.senderId, 40) || 'peer',
            senderName: sanitize(m.senderName, 24) || 'Peer',
            text,
            clock,
          };
          messagesMap.set(cleanMsg.id, cleanMsg);
          saveLocal('messages', cleanMsg);
          updatedMsgs = true;
        }
      }
    }

    if (Array.isArray(payload.cards)) {
      for (const c of payload.cards.slice(-200)) {
        if (c && typeof c.id === 'string' && !cardsMap.has(c.id)) {
          const question = sanitize(c.question, 200);
          const answer = sanitize(c.answer, 400);
          if (!question || !answer) continue;
          const clock = Number.isFinite(c.clock) ? c.clock : 1;
          nextClock(clock);
          const cleanCard = {
            id: c.id,
            senderId: sanitize(c.senderId, 40) || 'peer',
            senderName: sanitize(c.senderName, 24) || 'Peer',
            question,
            answer,
            clock,
          };
          cardsMap.set(cleanCard.id, cleanCard);
          saveLocal('cards', cleanCard);
          updatedCards = true;
        }
      }
    }

    if (updatedMsgs) renderMessages();
    if (updatedCards) renderCards();
  });

  $('chatForm').onsubmit = (e) => {
    e.preventDefault();
    const text = sanitize($('chatInput').value, MAX_TEXT_LEN);
    if (!text) return;

    const clock = nextClock();
    const msg = {
      id: `${selfId}-${clock}`,
      senderId: selfId,
      senderName: myName,
      text,
      clock,
    };
    messagesMap.set(msg.id, msg);
    saveLocal('messages', msg);
    sendChat(msg);
    renderMessages();
    $('chatInput').value = '';
  };

  $('cardForm').onsubmit = (e) => {
    e.preventDefault();
    const question = sanitize($('cardQ').value, 200);
    const answer = sanitize($('cardA').value, 400);
    if (!question || !answer) return;

    const clock = nextClock();
    const card = {
      id: `${selfId}-card-${clock}`,
      senderId: selfId,
      senderName: myName,
      question,
      answer,
      clock,
    };
    cardsMap.set(card.id, card);
    saveLocal('cards', card);
    sendCard(card);
    renderCards();
    $('cardQ').value = '';
    $('cardA').value = '';
  };

  // Switch to Workspace UI
  lobby.style.display = 'none';
  workspace.classList.add('active');
  roomControls.style.display = 'flex';
  $('roomLabel').textContent = `Room: ${currentRoomName}`;
  renderPeers();
  renderMessages();
  renderCards();
  appendSystemNotice('Connected to P2P room. Share the invite link to collaborate.');
}

$('joinBtn').onclick = enterRoom;

$('copyLinkBtn').onclick = async () => {
  await navigator.clipboard.writeText(location.href);
  const btn = $('copyLinkBtn');
  btn.textContent = 'Copied!';
  setTimeout(() => (btn.textContent = 'Copy Invite Link'), 1500);
};

$('leaveBtn').onclick = async () => {
  if (room) await room.leave();
  location.href = location.pathname;
};
