/**
 * History Synchronization Service
 * Solves Problem 1: Late joiners see no previous chat history.
 * 
 * Synchronizes previous chat history DIRECTLY between peers over RTCDataChannel.
 * Zero reliance on central servers or databases.
 * Uses bounded batching to prevent DataChannel congestion.
 */

import { getMessagesByRoom, saveMessagesBatch } from '../storage/messageStorage';
import { lamportClock, sortMessagesDeterministically } from './messageOrdering';
import { deduplicationService } from './deduplication';
import { MESSAGE_TYPES } from './messageValidation';

const BATCH_SIZE = 40;

/**
 * Handle an incoming SYNC_REQUEST from a late joiner
 * Gathers local history from IndexedDB and sends it in bounded batches over the peer's DataChannel
 */
export async function handleSyncRequest(payload, sendToPeerFn) {
  const { roomId, lastKnownLamport = 0 } = payload;
  if (!roomId) return;

  try {
    const allMessages = await getMessagesByRoom(roomId);
    
    // Filter messages newer than what the peer already has
    const filtered = allMessages.filter(m => (m.lamportTimestamp || 0) > lastKnownLamport);
    const sorted = sortMessagesDeterministically(filtered);

    if (sorted.length === 0) {
      // Send empty response acknowledging sync is complete
      sendToPeerFn({
        type: MESSAGE_TYPES.SYNC_RESPONSE,
        payload: {
          roomId,
          batchIndex: 1,
          totalBatches: 1,
          messages: []
        }
      });
      return;
    }

    // Split into bounded batches
    const totalBatches = Math.ceil(sorted.length / BATCH_SIZE);
    for (let i = 0; i < totalBatches; i++) {
      const batchMessages = sorted.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE);
      sendToPeerFn({
        type: MESSAGE_TYPES.SYNC_RESPONSE,
        payload: {
          roomId,
          batchIndex: i + 1,
          totalBatches,
          messages: batchMessages
        }
      });
    }
  } catch (err) {
    console.error('Error serving history sync request:', err);
  }
}

/**
 * Handle incoming SYNC_RESPONSE on the late-joining peer
 * Validates, deduplicates, persists to IndexedDB, and updates Lamport clock
 */
export async function handleSyncResponse(payload, currentMessages, onMessagesUpdated) {
  const { roomId, messages, batchIndex, totalBatches } = payload;
  if (!Array.isArray(messages) || messages.length === 0) return 0;

  const newMessages = [];

  for (const msg of messages) {
    if (!msg || !msg.messageId) continue;

    // Deduplication check
    if (deduplicationService.checkAndRecord(msg.messageId)) {
      continue; // Duplicate already exists
    }

    // Update Lamport clock with received history timestamps
    if (typeof msg.lamportTimestamp === 'number') {
      lamportClock.update(msg.lamportTimestamp);
    }

    newMessages.push(msg);
  }

  if (newMessages.length > 0) {
    // Persist new messages to local IndexedDB
    await saveMessagesBatch(newMessages);

    // Merge with current in-memory messages and sort deterministically
    const merged = sortMessagesDeterministically([...currentMessages, ...newMessages]);
    onMessagesUpdated(merged, newMessages.length, batchIndex, totalBatches);
  }

  return newMessages.length;
}
