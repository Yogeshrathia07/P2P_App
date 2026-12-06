
import { joinRoom, selfId } from
    'https://esm.run/trystero@0.26.0';

// ==============================
// DROPZONE CONFIGURATION
// ==============================
const APP_ID = 'dropzone-upes-file-sharing-v1';
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

let room = null;
let presenceAction = null;
let fileAction = null;

const connectedPeers = new Set();
const selectedFiles = [];

// HTML elements
const createButton = document.getElementById('create-room');
const joinButton = document.getElementById('join-room');
const roomInput = document.getElementById('room-input');
const roomInfo = document.getElementById('room-info');
const roomDisplay = document.getElementById('room-display');
const statusText = document.getElementById('status-text');
const statusIndicator = document.querySelector('.status-indicator');
const peerCount = document.getElementById('peer-count');
const copyButton = document.getElementById('copy-room');

const fileInput = document.getElementById('file-input');
const dropArea = document.getElementById('drop-area');
const fileList = document.getElementById('file-list');
const transferList = document.getElementById('transfer-list');

// ==============================
// STATUS AND DISPLAY HELPERS
// ==============================
function updateStatus(message, connected = false) {
    statusText.textContent = message;
    statusIndicator.classList.toggle('connected', connected);
}

function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) {
        return (bytes / 1024).toFixed(1) + ' KB';
    }
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function showEmptyTransfers() {
    if (transferList.children.length === 0) {
        transferList.innerHTML =
            '<p class="transfer-empty">Your transfers will appear here.</p>';
    }
}

function createTransferCard(name, direction) {
    const emptyMessage = transferList.querySelector('.transfer-empty');
    if (emptyMessage) emptyMessage.remove();

    const card = document.createElement('div');
    card.className = 'transfer-item';

    const heading = document.createElement('div');
    heading.className = 'transfer-heading';

    const fileName = document.createElement('strong');
    fileName.textContent = name;

    const directionLabel = document.createElement('span');
    directionLabel.textContent = direction;

    heading.append(fileName, directionLabel);

    const status = document.createElement('p');
    status.className = 'transfer-status';
    status.textContent = 'Preparing transfer...';

    const progress = document.createElement('progress');
    progress.className = 'transfer-progress';
    progress.max = 100;
    progress.value = 0;

    card.append(heading, status, progress);
    transferList.prepend(card);

    return { card, status, progress };
}

function updatePeerCount() {
    const count = connectedPeers.size;

    if (count > 0) {
        updateStatus('Peer connected successfully!', true);
        peerCount.textContent =
            count + (count === 1
                ? ' device connected'
                : ' devices connected');
    } else {
        updateStatus('Waiting for another device...');
        peerCount.textContent = 'Waiting for another device...';
    }
}

// ==============================
// FILE SELECTION
// ==============================
function addFiles(files) {
    const incomingFiles = Array.from(files);

    for (const file of incomingFiles) {
        if (file.size > MAX_FILE_SIZE) {
            alert(file.name + ' is larger than the 100 MB limit.');
            continue;
        }

        selectedFiles.push(file);
    }

    renderSelectedFiles();
}

function renderSelectedFiles() {
    fileList.replaceChildren();

    if (selectedFiles.length === 0) {
        fileList.textContent = 'No files selected yet.';
        return;
    }

    selectedFiles.forEach((file, index) => {
        const item = document.createElement('div');
        item.className = 'selected-file-item';

        const name = document.createElement('span');
        name.textContent = file.name + ' (' + formatBytes(file.size) + ')';

        const removeButton = document.createElement('button');
        removeButton.type = 'button';
        removeButton.textContent = 'Remove';

        removeButton.addEventListener('click', () => {
            selectedFiles.splice(index, 1);
            renderSelectedFiles();
        });

        item.append(name, removeButton);
        fileList.append(item);
    });
}

fileInput.addEventListener('change', (event) => {
    addFiles(event.target.files);
    fileInput.value = '';
});

dropArea.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropArea.classList.add('dragging');
});

dropArea.addEventListener('dragleave', () => {
    dropArea.classList.remove('dragging');
});

dropArea.addEventListener('drop', (event) => {
    event.preventDefault();
    dropArea.classList.remove('dragging');
    addFiles(event.dataTransfer.files);
});

// ==============================
// ROOM CONNECTION
// ==============================
function generateRoomId() {
    return 'dz-' + crypto.randomUUID()
        .replaceAll('-', '')
        .slice(0, 12);
}

async function leaveCurrentRoom() {
    if (room) {
        const oldRoom = room;
        room = null;
        presenceAction = null;
        fileAction = null;
        connectedPeers.clear();
        await oldRoom.leave();
    }
}

async function connectToRoom(roomId) {
    try {
        await leaveCurrentRoom();

        updateStatus('Connecting to room...');
        connectedPeers.clear();

        roomInfo.hidden = false;
        roomDisplay.textContent = roomId;

        room = joinRoom(
    { appId: APP_ID },
    roomId,
    {
        onJoinError: ({ peerId, error }) => {
            console.error(
                '[DROPZONE] Peer join failed:',
                peerId,
                error
            );

            updateStatus('Peer connection failed. Check Console.');
        }
    }
);


        // Peer presence channel
        presenceAction = room.makeAction('presence');

        presenceAction.onMessage = (message, { peerId }) => {
    console.log('[DROPZONE] Message received:', message, peerId);

    if (message.type === 'hello') {
        connectedPeers.add(peerId);
        updatePeerCount();
    }
};

room.onPeerJoin = (peerId) => {
    console.log('[DROPZONE] PEER JOINED:', peerId);

    connectedPeers.add(peerId);

    presenceAction.send({
        type: 'hello',
        peerId: selfId
    });

    updatePeerCount();
};

room.onPeerLeave = (peerId) => {
    console.log('[DROPZONE] PEER LEFT:', peerId);

    connectedPeers.delete(peerId);
    updatePeerCount();
};

        // ==============================
        // FILE TRANSFER CHANNEL
        // ==============================
        fileAction = room.makeAction('dropzone-file');

        // Check incoming files before accepting them.
        fileAction.onReceive = ({ byteLength, metadata }) => {
            const validName =
                typeof metadata?.name === 'string' &&
                metadata.name.length > 0 &&
                metadata.name.length <= 255;

            const validSize =
                Number.isFinite(byteLength) &&
                byteLength >= 0 &&
                byteLength <= MAX_FILE_SIZE;

            if (!validName || !validSize) {
                console.warn('Rejected an invalid incoming file.');
                return false;
            }

            return true;
        };

        // Show receiving progress.
        fileAction.onReceiveProgress = (percent, { metadata }) => {
            const id = metadata?.id;
            if (!id) return;

            let transfer = document.getElementById('download-' + id);

            if (!transfer) {
                transfer = createTransferCard(
                    metadata.name || 'Incoming file',
                    'Downloading'
                );
                transfer.card.id = 'download-' + id;
            }

            transfer.progress.value = percent * 100;
            transfer.status.textContent =
                'Receiving: ' + Math.round(percent * 100) + '%';
        };

        // Save the received file to the receiver's device.
        fileAction.onMessage = (bytes, { metadata }) => {
            const safeName =
                typeof metadata?.name === 'string'
                    ? metadata.name
                    : 'download';

            const mimeType =
                typeof metadata?.type === 'string'
                    ? metadata.type
                    : 'application/octet-stream';

            const blob = new Blob([bytes], { type: mimeType });
            const url = URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = url;
            link.download = safeName;
            document.body.appendChild(link);
            link.click();
            link.remove();

            const transfer = metadata?.id
                ? document.getElementById('download-' + metadata.id)
                : null;

            if (transfer) {
                const status = transfer.querySelector('.transfer-status');
                const progress = transfer.querySelector('.transfer-progress');

                if (status) status.textContent = 'Download complete!';
                if (progress) progress.value = 100;
            }

            setTimeout(() => URL.revokeObjectURL(url), 60000);
        };

        updateStatus('Room created. Waiting for peers...');
        updatePeerCount();

    } catch (error) {
    console.error('[DROPZONE DEBUG] Full error:', error);
    console.error('[DROPZONE DEBUG] Error name:', error?.name);
    console.error('[DROPZONE DEBUG] Error message:', error?.message);
    console.error('[DROPZONE DEBUG] Stack:', error?.stack);

    updateStatus('Connection failed. Check Console.');

    alert(
        'Connection error: ' +
        (error?.message || String(error))
    );
}
}

// ==============================
// SEND FILES
// ==============================
async function sendSelectedFiles() {
    if (!room || !fileAction) {
        alert('Create or join a room first.');
        return;
    }

    if (connectedPeers.size === 0) {
        alert('Wait until another device connects to your room.');
        return;
    }

    if (selectedFiles.length === 0) {
        alert('Please select at least one file.');
        return;
    }

    const filesToSend = [...selectedFiles];
    selectedFiles.length = 0;
    renderSelectedFiles();

    for (const file of filesToSend) {
        const transfer = createTransferCard(file.name, 'Uploading');

        transfer.status.textContent = 'Sending...';

        try {
            await fileAction.send(file, {
                metadata: {
                    id: crypto.randomUUID(),
                    name: file.name,
                    type: file.type || 'application/octet-stream'
                },

                onProgress: (percent) => {
                    transfer.progress.value = percent * 100;
                    transfer.status.textContent =
                        'Sending: ' + Math.round(percent * 100) + '%';
                }
            });

            transfer.progress.value = 100;
            transfer.status.textContent =
                'Sent from this device.';

        } catch (error) {
            console.error('File transfer failed:', error);
            transfer.status.textContent =
                'Transfer failed: ' + (error.message || 'Unknown error');
        }
    }
}

// ==============================
// BUTTON EVENTS
// ==============================
createButton.addEventListener('click', () => {
    const roomId = generateRoomId();
    roomInput.value = roomId;
    connectToRoom(roomId);
});

joinButton.addEventListener('click', () => {
    const roomId = roomInput.value.trim();

    if (!roomId) {
        alert('Please enter a room ID.');
        return;
    }

    if (roomId.length > 80) {
        alert('Room ID is too long.');
        return;
    }

    connectToRoom(roomId);
});

copyButton.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(roomDisplay.textContent);
        copyButton.textContent = 'Copied!';

        setTimeout(() => {
            copyButton.textContent = 'Copy ID';
        }, 1500);

    } catch (error) {
        alert('Unable to copy. Please copy the room ID manually.');
    }
});

// ==============================
// CLEANUP
// ==============================
window.addEventListener('pagehide', () => {
    if (room) {
        room.leave();
        room = null;
    }
});

console.log('DropZone initialized!');
console.log('Your peer ID:', selfId);
const sendFilesButton = document.getElementById('send-files');

sendFilesButton.addEventListener('click', sendSelectedFiles);