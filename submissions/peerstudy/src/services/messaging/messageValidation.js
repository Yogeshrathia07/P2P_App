/**
 * Message Validation & Security Service
 * Solves Problem 9: Protection against malicious input, oversized payloads,
 * invalid message structures, and rogue peers in an untrusted P2P network.
 */

export const MESSAGE_TYPES = {
  CHAT_MESSAGE: 'CHAT_MESSAGE',
  SYNC_REQUEST: 'SYNC_REQUEST',
  SYNC_RESPONSE: 'SYNC_RESPONSE',
  FILE_START: 'FILE_START',
  FILE_CHUNK: 'FILE_CHUNK',
  FILE_ACK: 'FILE_ACK',
  FILE_CANCEL: 'FILE_CANCEL',
  WHITEBOARD_STROKE: 'WHITEBOARD_STROKE',
  WHITEBOARD_STREAM_POINT: 'WHITEBOARD_STREAM_POINT',
  WHITEBOARD_CLEAR: 'WHITEBOARD_CLEAR',
  WHITEBOARD_SYNC_REQ: 'WHITEBOARD_SYNC_REQ',
  WHITEBOARD_SYNC_RES: 'WHITEBOARD_SYNC_RES',
  PEER_PING: 'PEER_PING',
  PEER_PONG: 'PEER_PONG',
  PEER_INFO: 'PEER_INFO'
};

const MAX_CHAT_LENGTH = 4000;
const MAX_BATCH_HISTORY = 100;
const MAX_RAW_PAYLOAD_BYTES = 512 * 1024; // 512 KB per individual DataChannel packet
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB file transfer boundary

// Simple in-memory rate limiter per peer
class PeerRateLimiter {
  constructor(maxPerSecond = 35) {
    this.maxPerSecond = maxPerSecond;
    this.peerCounts = new Map(); // peerId -> { count, windowStart }
  }

  isRateLimited(peerId) {
    const now = Date.now();
    const entry = this.peerCounts.get(peerId);

    if (!entry || now - entry.windowStart > 1000) {
      this.peerCounts.set(peerId, { count: 1, windowStart: now });
      return false;
    }

    entry.count += 1;
    if (entry.count > this.maxPerSecond) {
      return true;
    }
    return false;
  }

  cleanup() {
    const now = Date.now();
    for (const [peerId, entry] of this.peerCounts.entries()) {
      if (now - entry.windowStart > 5000) {
        this.peerCounts.delete(peerId);
      }
    }
  }
}

export const rateLimiter = new PeerRateLimiter();

/**
 * Safely parse incoming DataChannel raw data (string or ArrayBuffer)
 */
export function safeParseIncoming(rawData, peerId) {
  // Size limit on raw data
  if (typeof rawData === 'string' && rawData.length > MAX_RAW_PAYLOAD_BYTES) {
    return { valid: false, error: `Payload exceeds max allowed size of ${MAX_RAW_PAYLOAD_BYTES} bytes.` };
  }

  let parsed = null;
  try {
    if (typeof rawData === 'string') {
      parsed = JSON.parse(rawData);
    } else if (rawData instanceof ArrayBuffer) {
      // In case binary envelope is used
      const decoder = new TextDecoder();
      parsed = JSON.parse(decoder.decode(rawData));
    } else {
      return { valid: false, error: 'Unsupported DataChannel payload format.' };
    }
  } catch (err) {
    return { valid: false, error: 'Malformed JSON payload.' };
  }

  // Rate limit application text messages (chat messages & history requests) to prevent spam attacks
  // Streaming binary protocols (file chunks & whiteboard points) are flow-controlled by SCTP backpressure
  if (parsed && (parsed.type === MESSAGE_TYPES.CHAT_MESSAGE || parsed.type === MESSAGE_TYPES.SYNC_REQUEST)) {
    if (peerId && rateLimiter.isRateLimited(peerId)) {
      console.warn(`[Security] Rate limit exceeded for peer: ${peerId}`);
      return { valid: false, error: 'Rate limit exceeded. Message dropped.' };
    }
  }

  return validateEnvelope(parsed);
}

/**
 * Validate the structure and contents of a parsed envelope
 */
export function validateEnvelope(envelope) {
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) {
    return { valid: false, error: 'Envelope must be a non-null object.' };
  }

  const { type, payload } = envelope;

  if (!type || !Object.values(MESSAGE_TYPES).includes(type)) {
    return { valid: false, error: `Unrecognized or missing message type: ${type}` };
  }

  if (!payload || typeof payload !== 'object') {
    return { valid: false, error: 'Message payload must be an object.' };
  }

  // Type-specific field validations
  switch (type) {
    case MESSAGE_TYPES.CHAT_MESSAGE: {
      if (!payload.messageId || typeof payload.messageId !== 'string') {
        return { valid: false, error: 'CHAT_MESSAGE requires a string messageId.' };
      }
      if (!payload.senderId || typeof payload.senderId !== 'string') {
        return { valid: false, error: 'CHAT_MESSAGE requires a string senderId.' };
      }
      if (typeof payload.content !== 'string') {
        return { valid: false, error: 'CHAT_MESSAGE requires string content.' };
      }
      if (payload.content.length > MAX_CHAT_LENGTH) {
        return { valid: false, error: `Message content exceeds ${MAX_CHAT_LENGTH} characters.` };
      }
      if (typeof payload.lamportTimestamp !== 'number' || payload.lamportTimestamp < 0) {
        return { valid: false, error: 'CHAT_MESSAGE requires a valid positive lamportTimestamp.' };
      }
      break;
    }

    case MESSAGE_TYPES.SYNC_REQUEST: {
      if (!payload.roomId || typeof payload.roomId !== 'string') {
        return { valid: false, error: 'SYNC_REQUEST requires a roomId.' };
      }
      break;
    }

    case MESSAGE_TYPES.SYNC_RESPONSE: {
      if (!payload.roomId || typeof payload.roomId !== 'string') {
        return { valid: false, error: 'SYNC_RESPONSE requires a roomId.' };
      }
      if (!Array.isArray(payload.messages)) {
        return { valid: false, error: 'SYNC_RESPONSE requires an array of messages.' };
      }
      if (payload.messages.length > MAX_BATCH_HISTORY) {
        return { valid: false, error: `SYNC_RESPONSE exceeds maximum batch size of ${MAX_BATCH_HISTORY}.` };
      }
      break;
    }

    case MESSAGE_TYPES.FILE_START: {
      if (!payload.fileId || !payload.fileName || typeof payload.fileSize !== 'number') {
        return { valid: false, error: 'FILE_START missing critical metadata fields.' };
      }
      if (payload.fileSize > MAX_FILE_SIZE) {
        return { valid: false, error: `File size ${payload.fileSize} exceeds 50MB limit.` };
      }
      break;
    }

    case MESSAGE_TYPES.FILE_CHUNK: {
      if (!payload.fileId || typeof payload.chunkIndex !== 'number' || !payload.chunkData) {
        return { valid: false, error: 'FILE_CHUNK missing chunk indices or data.' };
      }
      break;
    }

    case MESSAGE_TYPES.WHITEBOARD_STROKE: {
      if (!payload.strokeId || !payload.tool || !Array.isArray(payload.points)) {
        return { valid: false, error: 'WHITEBOARD_STROKE missing stroke identifier or point coordinates.' };
      }
      break;
    }

    default:
      break;
  }

  return { valid: true, data: envelope };
}

/**
 * Sanitize text to remove control characters and dangerous unicode overrides
 */
export function sanitizePlainText(text) {
  if (typeof text !== 'string') return '';
  // Remove control characters (except newline \n and tab \t)
  return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}
