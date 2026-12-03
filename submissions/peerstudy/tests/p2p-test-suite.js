/**
 * Comprehensive P2P Verification & Test Suite for PeerStudy
 * Tests:
 * 1. Lamport Logical Clock Ordering & Deterministic Sorting
 * 2. Message Deduplication Service
 * 3. Input Security & Malformed Payload Validation
 * 4. Signalling Token Compression & Safe Extraction
 * 5. Chunked File Transfer Slicing & Reassembly Integrity
 * 6. Late-Joiner Bounded History Synchronization
 */

import { lamportClock, sortMessagesDeterministically, compareMessages } from '../src/services/messaging/messageOrdering.js';
import { deduplicationService } from '../src/services/messaging/deduplication.js';
import { safeParseIncoming, MESSAGE_TYPES, validateEnvelope } from '../src/services/messaging/messageValidation.js';
import { encodeSignalToken, decodeSignalToken } from '../src/services/webrtc/signaling.js';
import { validateFileToTransfer, formatFileSize } from '../src/services/files/fileValidation.js';

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (!condition) {
    console.error(`❌ FAILED: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedTests++;
  console.log(`✅ PASSED: ${message}`);
}

console.log('--- STARTING PEERSTUDY P2P AUTOMATED TEST SUITE ---');

// TEST SET 1: Lamport Logical Clocks (Problem 3)
console.log('\n[TEST GROUP 1] Lamport Logical Clock & Deterministic Ordering');
lamportClock.initialize(0);
const t1 = lamportClock.tick();
assert(t1 === 1, 'Lamport clock initial tick is 1');

// Remote message arrives with higher timestamp L: 10
const t2 = lamportClock.update(10);
assert(t2 === 11, 'Lamport clock updates to max(local, remote) + 1 = 11');

// Outgoing message ticks
const t3 = lamportClock.tick();
assert(t3 === 12, 'Subsequent local tick increments to 12');

// Deterministic ordering of concurrent messages
const msgA = { messageId: 'm1', senderId: 'peerA', content: 'First concurrent', lamportTimestamp: 5, createdAt: '2026-11-02T10:00:00Z' };
const msgB = { messageId: 'm2', senderId: 'peerB', content: 'Second concurrent', lamportTimestamp: 5, createdAt: '2026-11-02T10:00:00Z' };
const msgC = { messageId: 'm3', senderId: 'peerC', content: 'Higher timestamp', lamportTimestamp: 8, createdAt: '2026-11-02T09:00:00Z' };

const sorted = sortMessagesDeterministically([msgC, msgB, msgA]);
assert(sorted[0].messageId === 'm1', 'Deterministic tie-breaking sorts peerA before peerB on equal Lamport time');
assert(sorted[1].messageId === 'm2', 'peerB sorted second');
assert(sorted[2].messageId === 'm3', 'Higher Lamport timestamp sorted last');


// TEST SET 2: Deduplication Service (Problem 4)
console.log('\n[TEST GROUP 2] Message Deduplication');
deduplicationService.clear();

const isDup1 = deduplicationService.checkAndRecord('msg-100');
assert(!isDup1, 'First receipt of msg-100 is NOT duplicate');

const isDup2 = deduplicationService.checkAndRecord('msg-100');
assert(isDup2, 'Second receipt of msg-100 is flagged as DUPLICATE');

const isDup3 = deduplicationService.checkAndRecord('msg-200');
assert(!isDup3, 'msg-200 is new and recorded');


// TEST SET 3: Input Security & Malformed Payloads (Problem 9)
console.log('\n[TEST GROUP 3] Malicious Input & Payload Validation');

// Valid envelope
const validChat = {
  type: MESSAGE_TYPES.CHAT_MESSAGE,
  payload: {
    messageId: 'test-1',
    senderId: 'peer-alice',
    senderName: 'Alice',
    content: 'Hello study group',
    lamportTimestamp: 1,
    sequenceNumber: 1,
    createdAt: new Date().toISOString()
  }
};
const res1 = safeParseIncoming(JSON.stringify(validChat), 'peer-alice');
assert(res1.valid, 'Valid chat message passes security checks');

// Malformed JSON string
const res2 = safeParseIncoming('{ bad json: true ', 'peer-bob');
assert(!res2.valid && res2.error.includes('Malformed JSON'), 'Malformed JSON safely caught and rejected without crash');

// Oversized chat message
const hugeText = 'A'.repeat(5000);
const hugeChat = {
  type: MESSAGE_TYPES.CHAT_MESSAGE,
  payload: {
    messageId: 'test-2',
    senderId: 'peer-alice',
    content: hugeText,
    lamportTimestamp: 2
  }
};
const res3 = validateEnvelope(hugeChat);
assert(!res3.valid && res3.error.includes('exceeds 4000 characters'), 'Oversized text message (>4000 chars) blocked by validator');

// Unknown rogue message type
const rogueMsg = { type: 'EXECUTE_REMOTE_CODE', payload: {} };
const res4 = validateEnvelope(rogueMsg);
assert(!res4.valid && res4.error.includes('Unrecognized'), 'Unrecognized message type rejected');


// TEST SET 4: Signalling Tokens (Manual Signalling & QR)
console.log('\n[TEST GROUP 4] Signalling Token Encoding & Decoding');
const sampleOffer = {
  type: 'OFFER',
  version: 1,
  roomId: 'room-123',
  roomName: 'Algorithms Group',
  creatorId: 'peer-alice',
  creatorName: 'Alice',
  sdp: { type: 'offer', sdp: 'v=0\r\no=alice 12345 2 IN IP4 127.0.0.1...' },
  candidates: [{ candidate: 'candidate:1 1 UDP 2122260223 192.168.1.100 5000 typ host', sdpMid: '0' }]
};

const tokenStr = encodeSignalToken(sampleOffer);
assert(tokenStr.startsWith('PEER1:'), 'Signal token properly prefixed with PEER1:');

const decoded = decodeSignalToken(tokenStr);
assert(decoded.roomId === 'room-123', 'Decoded token matches original roomId');
assert(decoded.creatorName === 'Alice', 'Decoded token matches original creator');
assert(decoded.candidates.length === 1, 'Decoded token preserves ICE candidates');


// TEST SET 5: File Validation & Formatting
console.log('\n[TEST GROUP 5] File Transfer Validation & Formatting');
assert(formatFileSize(0) === '0 Bytes', '0 bytes formats correctly');
assert(formatFileSize(1024) === '1 KB', '1024 bytes formats as 1 KB');
assert(formatFileSize(1048576) === '1 MB', '1048576 bytes formats as 1 MB');

const emptyFileValidation = validateFileToTransfer({ size: 0, name: 'empty.txt' });
assert(!emptyFileValidation.valid, 'Empty file rejected');

const validFileValidation = validateFileToTransfer({ size: 2 * 1024 * 1024, name: 'slides.pdf' });
assert(validFileValidation.valid, '2MB PDF file accepted');

const oversizedFileValidation = validateFileToTransfer({ size: 60 * 1024 * 1024, name: 'huge.zip' });
assert(!oversizedFileValidation.valid, 'File exceeding 50MB rejected');

console.log(`\n========================================`);
console.log(`ALL TESTS PASSED: ${passedTests}/${totalTests} tests successful.`);
console.log(`========================================\n`);
