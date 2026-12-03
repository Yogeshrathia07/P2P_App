import { openDB } from 'idb';

const DB_NAME = 'peerstudy_db';
const DB_VERSION = 1;

let dbPromise = null;

export async function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion, newVersion, transaction) {
        // Store for chat messages
        if (!db.objectStoreNames.contains('messages')) {
          const messageStore = db.createObjectStore('messages', { keyPath: 'messageId' });
          messageStore.createIndex('by_room', 'roomId');
          messageStore.createIndex('by_lamport', 'lamportTimestamp');
          messageStore.createIndex('by_created', 'createdAt');
        }

        // Store for study rooms metadata
        if (!db.objectStoreNames.contains('rooms')) {
          const roomStore = db.createObjectStore('rooms', { keyPath: 'roomId' });
          roomStore.createIndex('by_visited', 'lastVisitedAt');
          roomStore.createIndex('by_created', 'createdAt');
        }

        // Store for received/shared files
        if (!db.objectStoreNames.contains('files')) {
          const fileStore = db.createObjectStore('files', { keyPath: 'fileId' });
          fileStore.createIndex('by_room', 'roomId');
          fileStore.createIndex('by_created', 'createdAt');
        }

        // Store for user profile & local settings
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

/**
 * Get estimated storage usage
 */
export async function getStorageStats() {
  try {
    const db = await getDB();
    const messageCount = await db.count('messages');
    const roomCount = await db.count('rooms');
    const fileCount = await db.count('files');

    let estimate = null;
    if (navigator.storage && navigator.storage.estimate) {
      estimate = await navigator.storage.estimate();
    }

    return {
      messageCount,
      roomCount,
      fileCount,
      usageBytes: estimate ? estimate.usage : 0,
      quotaBytes: estimate ? estimate.quota : 0,
    };
  } catch (err) {
    console.error('Failed to get storage stats:', err);
    return { messageCount: 0, roomCount: 0, fileCount: 0, usageBytes: 0, quotaBytes: 0 };
  }
}

/**
 * Wipe all local data from IndexedDB
 */
export async function clearAllLocalData() {
  const db = await getDB();
  const tx = db.transaction(['messages', 'rooms', 'files', 'settings'], 'readwrite');
  await Promise.all([
    tx.objectStore('messages').clear(),
    tx.objectStore('rooms').clear(),
    tx.objectStore('files').clear(),
    tx.objectStore('settings').clear(),
    tx.done
  ]);
}
