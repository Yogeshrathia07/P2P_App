/**
 * WebRTC DataChannel Wrapper
 * Manages RTCDataChannel state, backpressure, and message events.
 */

export class DataChannelWrapper {
  constructor(channel, options = {}) {
    this.channel = channel;
    this.options = options;
    this.label = channel.label;
    this.readyState = channel.readyState;

    this.onMessage = options.onMessage || null;
    this.onOpen = options.onOpen || null;
    this.onClose = options.onClose || null;
    this.onError = options.onError || null;

    this.setupListeners();
  }

  setupListeners() {
    this.channel.onopen = () => {
      this.readyState = this.channel.readyState;
      if (this.onOpen) this.onOpen(this);
    };

    this.channel.onclose = () => {
      this.readyState = this.channel.readyState;
      if (this.onClose) this.onClose(this);
    };

    this.channel.onerror = (err) => {
      if (this.onError) this.onError(err);
    };

    this.channel.onmessage = (event) => {
      if (this.onMessage) {
        this.onMessage(event.data);
      }
    };
  }

  send(data) {
    if (this.channel.readyState !== 'open') {
      throw new Error(`DataChannel '${this.label}' is not open (current state: ${this.channel.readyState})`);
    }

    const payload = typeof data === 'string' ? data : JSON.stringify(data);
    this.channel.send(payload);
  }

  close() {
    try {
      this.channel.close();
    } catch (e) {
      // Ignore
    }
  }
}
