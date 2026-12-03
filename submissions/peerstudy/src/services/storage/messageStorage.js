import { getDB } from './indexedDB';

/**
 * Save a single chat message
 */
export async function saveMessage(message) {
  if (!message || !message.messageId || !message.roomId) {
    throw new Error('Invalid message payload for storage');
  }
  const db = await getDB();
  await db.put('messages', message);
}

/**
 * Save a batch of messages (used during history sync)
 */
export async function saveMessagesBatch(messages) {
  if (!Array.isArray(messages) || messages.length === 0) return;
  const db = await getDB();
  const tx = db.transaction('messages', 'readwrite');
  const store = tx.objectStore('messages');
  for (const msg of messages) {
    if (msg && msg.messageId && msg.roomId) {
      await store.put(msg);
    }
  }
  await tx.done;
}

/**
 * Retrieve all messages for a given room, sorted deterministically
 */
export async function getMessagesByRoom(roomId) {
  const db = await getDB();
  const index = db.transaction('messages').store.index('by_room');
  const messages = await index.getAll(roomId);
  return messages;
}

/**
 * Find highest Lamport timestamp stored for a room
 * Used to resume Lamport logical clock after page reload
 */
export async function getHighestLamportTimestamp(roomId) {
  const messages = await getMessagesByRoom(roomId);
  if (!messages || messages.length === 0) return 0;
  return messages.reduce((max, m) => Math.max(max, m.lamportTimestamp || 0), 0);
}

/**
 * Delete all messages in a specific room
 */
export async function clearRoomMessages(roomId) {
  const db = await getDB();
  const tx = db.transaction('messages', 'readwrite');
  const index = tx.store.index('by_room');
  let cursor = await index.openCursor(roomId);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}
