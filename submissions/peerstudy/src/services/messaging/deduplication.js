/**
 * Message Deduplication Service
 * Solves Problem 4: Duplicate messages occurring during re-transmissions,
 * multi-peer gossip, mesh routing, or history synchronization.
 */

class DeduplicationService {
  constructor(maxSize = 5000) {
    this.maxSize = maxSize;
    this.seenSet = new Set();
    this.seenOrder = [];
  }

  /**
   * Check if a message has already been received or processed
   */
  has(messageId) {
    if (!messageId) return false;
    return this.seenSet.has(messageId);
  }

  /**
   * Mark a message ID as seen
   */
  add(messageId) {
    if (!messageId || this.seenSet.has(messageId)) return;

    this.seenSet.add(messageId);
    this.seenOrder.push(messageId);

    // Evict oldest entries if cache exceeds boundary
    if (this.seenOrder.length > this.maxSize) {
      const oldest = this.seenOrder.shift();
      if (oldest) this.seenSet.delete(oldest);
    }
  }

  /**
   * Convenience method to check and automatically mark as seen if new
   * Returns true if message is a DUPLICATE (should be dropped)
   * Returns false if message is NEW (should be processed)
   */
  checkAndRecord(messageId) {
    if (!messageId) return true;
    if (this.seenSet.has(messageId)) {
      return true; // Is duplicate
    }
    this.add(messageId);
    return false; // Is new
  }

  /**
   * Seed deduplication cache with known IDs from storage
   */
  seed(messageIds) {
    if (!Array.isArray(messageIds)) return;
    for (const id of messageIds) {
      this.add(id);
    }
  }

  /**
   * Reset cache
   */
  clear() {
    this.seenSet.clear();
    this.seenOrder = [];
  }
}

export const deduplicationService = new DeduplicationService();
