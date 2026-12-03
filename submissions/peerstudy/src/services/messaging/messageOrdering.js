/**
 * Lamport Logical Clock & Deterministic Message Ordering Service
 * Solves Problem 3: Messages appearing out of order due to network jitter,
 * asynchronous peer transmission, or drifting device clocks.
 */

class LamportClock {
  constructor(initialTime = 0) {
    this.time = initialTime;
  }

  /**
   * Initialize clock to highest stored timestamp (e.g. from IndexedDB after refresh)
   */
  initialize(initialTime) {
    this.time = Math.max(this.time, initialTime || 0);
  }

  /**
   * Get current logical time
   */
  getTime() {
    return this.time;
  }

  /**
   * Increment clock for local event / outgoing message
   * Returns newly incremented logical timestamp
   */
  tick() {
    this.time += 1;
    return this.time;
  }

  /**
   * Update clock upon receiving a remote message with a Lamport timestamp
   * Rules of Lamport clock:
   * Clock_local = max(Clock_local, Clock_remote) + 1
   */
  update(remoteTime) {
    const validRemoteTime = typeof remoteTime === 'number' && !isNaN(remoteTime) ? remoteTime : 0;
    this.time = Math.max(this.time, validRemoteTime) + 1;
    return this.time;
  }
}

// Global clock instance for the session
export const lamportClock = new LamportClock();

/**
 * Deterministic total order comparator for distributed messages.
 * 
 * Order of precedence:
 * 1. Lamport Logical Timestamp (causality preservation)
 * 2. Physical createdAt timestamp (secondary resolution)
 * 3. Sender ID (tie-breaking across concurrent events)
 * 4. Message ID (absolute uniqueness guarantee)
 */
export function compareMessages(a, b) {
  // 1. Lamport timestamp
  const lA = a.lamportTimestamp || 0;
  const lB = b.lamportTimestamp || 0;
  if (lA !== lB) {
    return lA - lB;
  }

  // 2. Physical timestamp
  const tA = new Date(a.createdAt || 0).getTime();
  const tB = new Date(b.createdAt || 0).getTime();
  if (tA !== tB) {
    return tA - tB;
  }

  // 3. Deterministic tie-breaker: sender ID
  const sA = String(a.senderId || '');
  const sB = String(b.senderId || '');
  const senderCmp = sA.localeCompare(sB);
  if (senderCmp !== 0) {
    return senderCmp;
  }

  // 4. Final tie-breaker: message ID
  const mA = String(a.messageId || '');
  const mB = String(b.messageId || '');
  return mA.localeCompare(mB);
}

/**
 * Deterministically sort an array of messages
 */
export function sortMessagesDeterministically(messages) {
  if (!Array.isArray(messages)) return [];
  return [...messages].sort(compareMessages);
}
