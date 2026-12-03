/**
 * High-Level Message Service
 * Coordinates message construction, Lamport clock assignment,
 * local storage persistence, deduplication, and peer transmission.
 */

import { lamportClock, sortMessagesDeterministically } from './messageOrdering';
import { deduplicationService } from './deduplication';
import { saveMessage } from '../storage/messageStorage';
import { MESSAGE_TYPES, sanitizePlainText } from './messageValidation';

let sequenceCounter = 0;

/**
 * Construct an outgoing chat message envelope
 */
export function createChatMessage({ roomId, senderId, senderName, content }) {
  const cleanContent = sanitizePlainText(content).trim();
  if (!cleanContent) {
    throw new Error('Message content cannot be empty');
  }

  // Increment logical Lamport clock for local send event
  const lamportTimestamp = lamportClock.tick();
  sequenceCounter += 1;

  const messageId = (crypto.randomUUID ? crypto.randomUUID() : `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  const createdAt = new Date().toISOString();

  const message = {
    messageId,
    roomId,
    senderId,
    senderName,
    content: cleanContent,
    lamportTimestamp,
    sequenceNumber: sequenceCounter,
    createdAt,
    status: 'delivered' // Local author marks as delivered
  };

  // Record into deduplication cache
  deduplicationService.add(messageId);

  return message;
}

/**
 * Create a system notification message (e.g. Peer joined, disconnected)
 */
export function createSystemMessage({ roomId, content }) {
  const messageId = `sys-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
  return {
    messageId,
    roomId,
    senderId: 'system',
    senderName: 'System',
    content,
    lamportTimestamp: lamportClock.getTime(),
    sequenceNumber: 0,
    createdAt: new Date().toISOString(),
    isSystem: true
  };
}
