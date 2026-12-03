/**
 * WebRTC Signalling Utilities
 * Encodes and decodes SDP offers/answers and ICE candidates into
 * user-friendly, copyable, QR-code compatible invitation tokens.
 * 
 * STRICT COMPLIANCE:
 * Exclusively exchanges connection metadata (SDP & ICE candidates).
 * Zero application messages or user data pass through signalling.
 */

const TOKEN_PREFIX = 'PEER1:';

/**
 * Sanitize and compact WebRTC signal payload
 * Removes redundant TCP candidate lines, clamps candidate count to essential UDP routes (host, srflx, relay),
 * keeping the invitation token small, fast, and 100% QR-code compatible.
 */
export function compactSignalPayload(payload) {
  if (!payload || typeof payload !== 'object') return payload;

  const cloned = { ...payload };

  // 1. Sanitize SDP if string
  if (cloned.sdp && cloned.sdp.sdp) {
    const sdpLines = cloned.sdp.sdp.split(/\r?\n/);
    const filteredLines = [];
    let hostCount = 0;
    let srflxCount = 0;

    for (const line of sdpLines) {
      if (line.startsWith('a=candidate:')) {
        // Drop TCP candidates as they add huge payload bloat without adding P2P value
        if (line.includes('tcptype')) continue;
        if (line.includes('typ host')) {
          if (hostCount >= 3) continue;
          hostCount++;
        } else if (line.includes('typ srflx')) {
          if (srflxCount >= 3) continue;
          srflxCount++;
        }
      }
      filteredLines.push(line);
    }
    cloned.sdp = {
      type: cloned.sdp.type,
      sdp: filteredLines.join('\r\n')
    };
  }

  // 2. Sanitize and clamp candidates array
  if (Array.isArray(cloned.candidates)) {
    const essential = [];
    let hostCount = 0;
    let srflxCount = 0;

    for (const c of cloned.candidates) {
      const candStr = typeof c === 'string' ? c : (c?.candidate || '');
      if (candStr.includes('tcptype')) continue;
      if (candStr.includes('typ host')) {
        if (hostCount < 3) {
          essential.push(c);
          hostCount++;
        }
      } else if (candStr.includes('typ srflx')) {
        if (srflxCount < 3) {
          essential.push(c);
          srflxCount++;
        }
      } else {
        essential.push(c);
      }
    }
    cloned.candidates = essential;
  }

  return cloned;
}

/**
 * Compress and encode an invitation/answer payload to a shareable string
 */
export function encodeSignalToken(payload) {
  try {
    const compacted = compactSignalPayload(payload);
    const jsonStr = JSON.stringify(compacted);
    // Base64 encode with URI safety
    const base64 = btoa(unescape(encodeURIComponent(jsonStr)));
    return `${TOKEN_PREFIX}${base64}`;
  } catch (err) {
    console.error('Error encoding signal token:', err);
    // Fallback to raw JSON string
    return JSON.stringify(payload);
  }
}

/**
 * Decode an invitation/answer token back into an object
 */
export function decodeSignalToken(tokenStr) {
  if (!tokenStr || typeof tokenStr !== 'string') {
    throw new Error('Signal token must be a non-empty string');
  }

  const trimmed = tokenStr.trim();

  // Handle prefix if present
  let rawBase64 = trimmed;
  if (trimmed.startsWith(TOKEN_PREFIX)) {
    rawBase64 = trimmed.slice(TOKEN_PREFIX.length);
  }

  // Attempt base64 decode
  try {
    const decodedStr = decodeURIComponent(escape(atob(rawBase64)));
    const parsed = JSON.parse(decodedStr);
    validateSignalPayload(parsed);
    return parsed;
  } catch (b64Err) {
    // If not base64, attempt direct JSON parse
    try {
      const parsed = JSON.parse(trimmed);
      validateSignalPayload(parsed);
      return parsed;
    } catch (jsonErr) {
      throw new Error('Invalid or corrupted invitation code. Please verify you copied the complete token.');
    }
  }
}

/**
 * Validate signal payload structure
 */
function validateSignalPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Invalid token: payload is not an object');
  }
  if (!payload.type || !['OFFER', 'ANSWER'].includes(payload.type)) {
    throw new Error('Invalid token: type must be OFFER or ANSWER');
  }
  if (!payload.sdp || typeof payload.sdp !== 'object' || !payload.sdp.sdp) {
    throw new Error('Invalid token: missing or invalid SDP description');
  }
  if (!Array.isArray(payload.candidates)) {
    payload.candidates = [];
  }
}

/**
 * Helper to collect all ICE candidates until gathering completes or timeout occurs
 * Returns promise that resolves when candidates are ready for packaging
 */
export function waitForIceGatheringComplete(peerConnection, timeoutMs = 2500) {
  return new Promise((resolve) => {
    if (peerConnection.iceGatheringState === 'complete') {
      resolve();
      return;
    }

    let timeoutId = null;

    const checkState = () => {
      if (peerConnection.iceGatheringState === 'complete') {
        cleanup();
        resolve();
      }
    };

    const cleanup = () => {
      if (timeoutId) clearTimeout(timeoutId);
      peerConnection.removeEventListener('icegatheringstatechange', checkState);
    };

    peerConnection.addEventListener('icegatheringstatechange', checkState);

    // Safety timeout: if gathering is slow (e.g. some STUN candidate times out),
    // proceed with whatever candidates we have gathered so far
    timeoutId = setTimeout(() => {
      cleanup();
      resolve();
    }, timeoutMs);
  });
}
