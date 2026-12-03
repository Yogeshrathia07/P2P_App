import { getDB } from './indexedDB';

/**
 * Save or update a room metadata record
 */
export async function saveRoom(room) {
  if (!room || !room.roomId) return;
  const db = await getDB();
  const existing = await db.get('rooms', room.roomId);
  const updated = {
    ...existing,
    ...room,
    lastVisitedAt: new Date().toISOString(),
    createdAt: existing?.createdAt || room.createdAt || new Date().toISOString(),
  };
  await db.put('rooms', updated);
  return updated;
}

/**
 * Retrieve a room by its ID
 */
export async function getRoom(roomId) {
  const db = await getDB();
  return db.get('rooms', roomId);
}

/**
 * Get recent rooms ordered by last visited
 */
export async function getRecentRooms(limit = 10) {
  const db = await getDB();
  const rooms = await db.getAll('rooms');
  return rooms
    .sort((a, b) => new Date(b.lastVisitedAt || 0) - new Date(a.lastVisitedAt || 0))
    .slice(0, limit);
}

/**
 * Delete a room and its metadata
 */
export async function deleteRoom(roomId) {
  const db = await getDB();
  await db.delete('rooms', roomId);
}

/**
 * Save / Get user profile (display name, peer ID, avatar color)
 */
export async function getUserProfile() {
  const db = await getDB();
  const profile = await db.get('settings', 'user_profile');
  if (profile) return profile.value;

  // Generate default profile if none exists
  const defaultProfile = {
    peerId: 'peer-' + (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).substring(2, 10)),
    displayName: 'Student-' + Math.floor(1000 + Math.random() * 9000),
    avatarColor: ['#4f46e5', '#2563eb', '#0d9488', '#059669', '#d97706', '#dc2626', '#7c3aed'][Math.floor(Math.random() * 7)],
    createdAt: new Date().toISOString()
  };
  await saveUserProfile(defaultProfile);
  return defaultProfile;
}

export async function saveUserProfile(profile) {
  const db = await getDB();
  await db.put('settings', { key: 'user_profile', value: profile });
  return profile;
}
