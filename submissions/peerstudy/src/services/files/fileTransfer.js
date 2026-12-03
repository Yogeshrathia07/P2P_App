/**
 * P2P Chunked File Transfer Service
 * Transfers files directly between peers over RTCDataChannel.
 * Implements backpressure management using bufferedAmount and bufferedAmountLowThreshold.
 * Zero intermediary servers.
 */

import { MESSAGE_TYPES } from '../messaging/messageValidation';
import { getDB } from '../storage/indexedDB';

const CHUNK_SIZE = 16 * 1024; // 16 KB chunks for high reliability over SCTP
const BUFFER_THRESHOLD = 64 * 1024; // 64 KB backpressure threshold

/**
 * Manages an outgoing file transmission
 */
export class FileSender {
  constructor(file, fileId, dataChannel, onProgress, onComplete, onError, roomId = '') {
    this.file = file;
    this.fileId = fileId;
    this.dataChannel = dataChannel;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;
    this.roomId = roomId;
    this.cancelled = false;
    this.totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  }

  cancel() {
    this.cancelled = true;
    try {
      if (this.dataChannel && this.dataChannel.readyState === 'open') {
        const cancelMsg = JSON.stringify({
          type: MESSAGE_TYPES.FILE_CANCEL,
          payload: { fileId: this.fileId, reason: 'Sender cancelled transfer' }
        });
        this.dataChannel.send(cancelMsg);
      }
    } catch (e) {
      // Ignore
    }
  }

  async start() {
    try {
      if (!this.dataChannel || this.dataChannel.readyState !== 'open') {
        throw new Error('DataChannel is not open for file transmission');
      }

      // Configure backpressure threshold if supported by browser RTCDataChannel
      if (typeof this.dataChannel.bufferedAmount === 'number') {
        this.dataChannel.bufferedAmountLowThreshold = BUFFER_THRESHOLD;
      }

      // 1. Send FILE_START metadata
      const startEnvelope = JSON.stringify({
        type: MESSAGE_TYPES.FILE_START,
        payload: {
          fileId: this.fileId,
          roomId: this.roomId,
          fileName: this.file.name,
          fileSize: this.file.size,
          fileType: this.file.type || 'application/octet-stream',
          totalChunks: this.totalChunks,
          chunkSize: CHUNK_SIZE
        }
      });
      this.dataChannel.send(startEnvelope);

      // 2. Stream chunks sequentially with backpressure flow control
      let offset = 0;
      let chunkIndex = 0;

      while (offset < this.file.size) {
        if (this.cancelled) {
          throw new Error('Transfer cancelled by user');
        }

        // Wait if buffer is congested
        if (typeof this.dataChannel.bufferedAmount === 'number' && this.dataChannel.bufferedAmount > BUFFER_THRESHOLD) {
          await this.waitForBufferDrain();
        }

        const slice = this.file.slice(offset, offset + CHUNK_SIZE);
        const arrayBuffer = await slice.arrayBuffer();
        const base64Data = arrayBufferToBase64(arrayBuffer);

        const chunkEnvelope = JSON.stringify({
          type: MESSAGE_TYPES.FILE_CHUNK,
          payload: {
            fileId: this.fileId,
            chunkIndex,
            totalChunks: this.totalChunks,
            chunkData: base64Data
          }
        });

        this.dataChannel.send(chunkEnvelope);

        offset += CHUNK_SIZE;
        chunkIndex += 1;

        const sentBytes = Math.min(offset, this.file.size);
        const progress = Math.round((sentBytes / this.file.size) * 100);
        if (this.onProgress) {
          this.onProgress(this.fileId, sentBytes, this.file.size, progress);
        }

        // Yield slightly every 4 chunks to maintain UI responsiveness
        if (chunkIndex % 4 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      if (this.onComplete) {
        this.onComplete(this.fileId);
      }
    } catch (err) {
      if (this.onError) {
        this.onError(this.fileId, err);
      }
    }
  }

  waitForBufferDrain() {
    return new Promise((resolve) => {
      if (!this.dataChannel || typeof this.dataChannel.addEventListener !== 'function') {
        setTimeout(resolve, 10);
        return;
      }

      let resolved = false;
      const onLow = () => {
        if (!resolved) {
          resolved = true;
          try {
            this.dataChannel.removeEventListener('bufferedamountlow', onLow);
          } catch (e) {}
          resolve();
        }
      };

      try {
        this.dataChannel.addEventListener('bufferedamountlow', onLow);
      } catch (e) {
        resolve();
        return;
      }

      // Fallback timeout to prevent hanging if event was missed or fired early
      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          try {
            this.dataChannel.removeEventListener('bufferedamountlow', onLow);
          } catch (e) {}
          resolve();
        }
      }, 100);
    });
  }
}

/**
 * Manages an incoming file reception
 */
export class FileReceiver {
  constructor(metadata, onProgress, onComplete, onError) {
    this.metadata = metadata;
    this.fileId = metadata.fileId;
    this.roomId = metadata.roomId || '';
    this.fileName = metadata.fileName;
    this.fileSize = metadata.fileSize;
    this.fileType = metadata.fileType || 'application/octet-stream';
    this.totalChunks = metadata.totalChunks;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;

    this.receivedChunks = new Array(this.totalChunks);
    this.receivedCount = 0;
    this.receivedBytes = 0;
    this.isComplete = false;
  }

  handleChunk(payload) {
    if (this.isComplete) return;

    const { chunkIndex, chunkData } = payload;
    if (chunkIndex >= 0 && chunkIndex < this.totalChunks && !this.receivedChunks[chunkIndex]) {
      const buffer = base64ToArrayBuffer(chunkData);
      this.receivedChunks[chunkIndex] = buffer;
      this.receivedCount += 1;
      this.receivedBytes += buffer.byteLength;

      const progress = Math.min(100, Math.round((this.receivedBytes / this.fileSize) * 100));
      if (this.onProgress) {
        this.onProgress(this.fileId, this.receivedBytes, this.fileSize, progress);
      }

      // Check if all chunks have arrived
      if (this.receivedCount === this.totalChunks) {
        this.assembleFile();
      }
    }
  }

  async assembleFile() {
    this.isComplete = true;
    try {
      const blob = new Blob(this.receivedChunks, { type: this.fileType });
      const downloadUrl = URL.createObjectURL(blob);

      // Save file record to local IndexedDB
      const fileRecord = {
        fileId: this.fileId,
        roomId: this.roomId,
        fileName: this.fileName,
        fileSize: this.fileSize,
        fileType: this.fileType,
        createdAt: new Date().toISOString(),
        blob,
        downloadUrl
      };

      try {
        const db = await getDB();
        await db.put('files', fileRecord);
      } catch (dbErr) {
        console.warn('Could not persist received file to IndexedDB:', dbErr);
      }

      if (this.onComplete) {
        this.onComplete(this.fileId, fileRecord);
      }
    } catch (err) {
      if (this.onError) {
        this.onError(this.fileId, err);
      }
    }
  }

  cancel(reason) {
    this.isComplete = true;
    if (this.onError) {
      this.onError(this.fileId, new Error(reason || 'Transfer cancelled'));
    }
  }
}

/**
 * Fast Base64 encoding using 8KB slice processing
 */
function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const sliceSize = 8192;
  const len = bytes.length;

  for (let i = 0; i < len; i += sliceSize) {
    const slice = bytes.subarray(i, Math.min(i + sliceSize, len));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

/**
 * Fast Base64 decoding
 */
function base64ToArrayBuffer(base64) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}
