/**
 * Collaborative Whiteboard Synchronization Service
 * Exchanges vector drawing coordinates in real time directly over RTCDataChannel.
 * Coordinates are normalized (0.0 to 1.0) so drawings render identically across
 * varying screen resolutions and aspect ratios.
 * Zero server-side image rendering or canvas upload.
 */

import { MESSAGE_TYPES } from '../messaging/messageValidation';

export class WhiteboardEngine {
  constructor(canvas, onStrokeBroadcast, onClearBroadcast) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.onStrokeBroadcast = onStrokeBroadcast;
    this.onClearBroadcast = onClearBroadcast;

    // Stroke history
    this.strokes = [];
    this.undoneStrokes = [];

    // Current local drawing state
    this.isDrawing = false;
    this.currentTool = 'pen'; // 'pen' | 'eraser' | 'line' | 'rect' | 'circle'
    this.currentColor = '#4f46e5';
    this.currentSize = 3;
    this.currentStroke = null;
  }

  setCanvas(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.redrawAll();
  }

  setTool(tool) {
    this.currentTool = tool;
  }

  setColor(color) {
    this.currentColor = color;
  }

  setSize(size) {
    this.currentSize = size;
  }

  // --- Local Drawing Interaction Handlers ---

  startDrawing(rawX, rawY, peerId, peerName) {
    if (!this.canvas) return;
    this.isDrawing = true;

    const normPt = this.toNormalized(rawX, rawY);
    this.currentStroke = {
      strokeId: (crypto.randomUUID ? crypto.randomUUID() : 'stroke-' + Date.now()),
      peerId,
      peerName,
      tool: this.currentTool,
      color: this.currentTool === 'eraser' ? '#ffffff' : this.currentColor,
      size: this.currentSize,
      points: [normPt],
      isComplete: false
    };

    this.renderSingleSegment(this.currentStroke, normPt, normPt);
  }

  drawMove(rawX, rawY) {
    if (!this.isDrawing || !this.currentStroke || !this.canvas) return;

    const normPt = this.toNormalized(rawX, rawY);
    const lastPt = this.currentStroke.points[this.currentStroke.points.length - 1];
    this.currentStroke.points.push(normPt);

    if (this.currentStroke.tool === 'pen' || this.currentStroke.tool === 'eraser') {
      this.renderSingleSegment(this.currentStroke, lastPt, normPt);
    } else {
      // Shapes: line, rect, circle need redraw of preview
      this.redrawAll();
      this.renderShapePreview(this.currentStroke);
    }

    // Stream live stroke point to peers every 2 points for real-time smoothness
    if (this.currentStroke.points.length % 2 === 0 && this.onStrokeBroadcast) {
      this.onStrokeBroadcast({
        type: MESSAGE_TYPES.WHITEBOARD_STREAM_POINT,
        payload: {
          strokeId: this.currentStroke.strokeId,
          point: normPt,
          tool: this.currentStroke.tool,
          color: this.currentStroke.color,
          size: this.currentStroke.size
        }
      });
    }
  }

  stopDrawing() {
    if (!this.isDrawing || !this.currentStroke) return;
    this.isDrawing = false;
    this.currentStroke.isComplete = true;

    this.strokes.push(this.currentStroke);
    this.undoneStrokes = []; // reset redo stack

    this.redrawAll();

    // Broadcast completed stroke to all peers
    if (this.onStrokeBroadcast) {
      this.onStrokeBroadcast({
        type: MESSAGE_TYPES.WHITEBOARD_STROKE,
        payload: this.currentStroke
      });
    }

    this.currentStroke = null;
  }

  // --- Remote Peer Message Handlers ---

  handleRemoteStroke(strokePayload) {
    if (!strokePayload || !strokePayload.strokeId) return;

    // Check if stroke is already recorded
    const existingIndex = this.strokes.findIndex(s => s.strokeId === strokePayload.strokeId);
    if (existingIndex >= 0) {
      this.strokes[existingIndex] = strokePayload;
    } else {
      this.strokes.push(strokePayload);
    }

    this.redrawAll();
  }

  handleRemoteStreamPoint(streamPayload) {
    if (!streamPayload || !this.canvas) return;
    // Render ephemeral preview point for peer
    const pt = streamPayload.point;
    this.renderSingleSegment(streamPayload, pt, pt);
  }

  handleRemoteClear() {
    this.strokes = [];
    this.undoneStrokes = [];
    this.redrawAll();
  }

  // --- Actions ---

  clearCanvas(broadcast = true) {
    this.strokes = [];
    this.undoneStrokes = [];
    this.redrawAll();

    if (broadcast && this.onClearBroadcast) {
      this.onClearBroadcast({
        type: MESSAGE_TYPES.WHITEBOARD_CLEAR,
        payload: { timestamp: Date.now() }
      });
    }
  }

  undo() {
    if (this.strokes.length === 0) return;
    const removed = this.strokes.pop();
    this.undoneStrokes.push(removed);
    this.redrawAll();
  }

  redo() {
    if (this.undoneStrokes.length === 0) return;
    const restored = this.undoneStrokes.pop();
    this.strokes.push(restored);
    this.redrawAll();
  }

  exportAsImage() {
    if (!this.canvas) return null;
    return this.canvas.toDataURL('image/png');
  }

  getAllStrokes() {
    return this.strokes;
  }

  loadStrokes(strokes) {
    if (Array.isArray(strokes)) {
      this.strokes = [...strokes];
      this.redrawAll();
    }
  }

  // --- Rendering Helpers ---

  toNormalized(rawX, rawY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = (rawX - rect.left) / rect.width;
    const y = (rawY - rect.top) / rect.height;
    return {
      x: Math.max(0, Math.min(1, x)),
      y: Math.max(0, Math.min(1, y))
    };
  }

  fromNormalized(pt) {
    if (!this.canvas) return { x: 0, y: 0 };
    return {
      x: pt.x * this.canvas.width,
      y: pt.y * this.canvas.height
    };
  }

  renderSingleSegment(stroke, ptA, ptB) {
    if (!this.ctx || !this.canvas) return;
    const p1 = this.fromNormalized(ptA);
    const p2 = this.fromNormalized(ptB);

    this.ctx.beginPath();
    this.ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;
    this.ctx.lineWidth = stroke.size;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this.ctx.moveTo(p1.x, p1.y);
    this.ctx.lineTo(p2.x, p2.y);
    this.ctx.stroke();
  }

  renderShapePreview(stroke) {
    if (!this.ctx || stroke.points.length < 2) return;
    const start = this.fromNormalized(stroke.points[0]);
    const current = this.fromNormalized(stroke.points[stroke.points.length - 1]);

    this.ctx.beginPath();
    this.ctx.strokeStyle = stroke.color;
    this.ctx.lineWidth = stroke.size;

    if (stroke.tool === 'line') {
      this.ctx.moveTo(start.x, start.y);
      this.ctx.lineTo(current.x, current.y);
      this.ctx.stroke();
    } else if (stroke.tool === 'rect') {
      const w = current.x - start.x;
      const h = current.y - start.y;
      this.ctx.strokeRect(start.x, start.y, w, h);
    } else if (stroke.tool === 'circle') {
      const radius = Math.sqrt(Math.pow(current.x - start.x, 2) + Math.pow(current.y - start.y, 2));
      this.ctx.arc(start.x, start.y, radius, 0, 2 * Math.PI);
      this.ctx.stroke();
    }
  }

  redrawAll() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    for (const stroke of this.strokes) {
      if (!stroke.points || stroke.points.length === 0) continue;

      if (stroke.tool === 'pen' || stroke.tool === 'eraser') {
        this.ctx.beginPath();
        this.ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;
        this.ctx.lineWidth = stroke.size;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';

        const first = this.fromNormalized(stroke.points[0]);
        this.ctx.moveTo(first.x, first.y);

        for (let i = 1; i < stroke.points.length; i++) {
          const pt = this.fromNormalized(stroke.points[i]);
          this.ctx.lineTo(pt.x, pt.y);
        }
        this.ctx.stroke();
      } else {
        this.renderShapePreview(stroke);
      }
    }
  }
}
