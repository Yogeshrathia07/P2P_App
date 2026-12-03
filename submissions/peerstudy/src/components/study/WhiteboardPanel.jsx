import React, { useRef, useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { WhiteboardEngine } from '../../services/whiteboard/whiteboardSync';
import { MESSAGE_TYPES } from '../../services/messaging/messageValidation';
import {
  Pen,
  Eraser,
  Square,
  Circle,
  Minus,
  RotateCcw,
  RotateCw,
  Trash2,
  Download
} from 'lucide-react';

const COLORS = [
  '#c8102e', // Milano Red (Primary)
  '#e02424', // Crimson Bright
  '#d97706', // Amber Gold
  '#059669', // Emerald
  '#2563eb', // Royal Blue
  '#1c1917', // Obsidian Slate
];

const BRUSH_SIZES = [2, 4, 8, 14];

export default function WhiteboardPanel() {
  const { profile, registerWhiteboardListener, broadcastWhiteboardAction, addToast } = useApp();
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const engineRef = useRef(null);

  const [activeTool, setActiveTool] = useState('pen');
  const [activeColor, setActiveColor] = useState('#c8102e');
  const [activeSize, setActiveSize] = useState(3);

  // Initialize Whiteboard Engine & Dynamic Canvas Resizing
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = rect.width;
        canvas.height = rect.height;
        if (engineRef.current) {
          engineRef.current.redrawAll();
        }
      }
    };

    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(container);

    const engine = new WhiteboardEngine(
      canvas,
      (strokeEnvelope) => {
        broadcastWhiteboardAction(strokeEnvelope);
      },
      (clearEnvelope) => {
        broadcastWhiteboardAction(clearEnvelope);
      }
    );
    engineRef.current = engine;

    // Register incoming WebRTC whiteboard message listener
    const unregister = registerWhiteboardListener((type, payload) => {
      if (type === MESSAGE_TYPES.WHITEBOARD_STROKE) {
        engine.handleRemoteStroke(payload);
      } else if (type === MESSAGE_TYPES.WHITEBOARD_STREAM_POINT) {
        engine.handleRemoteStreamPoint(payload);
      } else if (type === MESSAGE_TYPES.WHITEBOARD_CLEAR) {
        engine.handleRemoteClear();
      } else if (type === MESSAGE_TYPES.WHITEBOARD_SYNC_REQ) {
        broadcastWhiteboardAction({
          type: MESSAGE_TYPES.WHITEBOARD_SYNC_RES,
          payload: { strokes: engine.getAllStrokes() }
        });
      } else if (type === MESSAGE_TYPES.WHITEBOARD_SYNC_RES) {
        if (payload.strokes) {
          engine.loadStrokes(payload.strokes);
        }
      }
    });

    return () => {
      resizeObserver.disconnect();
      unregister();
    };
  }, [broadcastWhiteboardAction, registerWhiteboardListener]);

  // Update engine properties when state changes
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setTool(activeTool);
      engineRef.current.setColor(activeColor);
      engineRef.current.setSize(activeSize);
    }
  }, [activeTool, activeColor, activeSize]);

  // Mouse & Touch events
  const handlePointerDown = (e) => {
    if (!engineRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX ?? e.touches?.[0]?.clientX;
    const y = e.clientY ?? e.touches?.[0]?.clientY;
    engineRef.current.startDrawing(x, y, profile?.peerId, profile?.displayName);
  };

  const handlePointerMove = (e) => {
    if (!engineRef.current) return;
    const x = e.clientX ?? e.touches?.[0]?.clientX;
    const y = e.clientY ?? e.touches?.[0]?.clientY;
    engineRef.current.drawMove(x, y);
  };

  const handlePointerUp = () => {
    if (!engineRef.current) return;
    engineRef.current.stopDrawing();
  };

  const handleClear = () => {
    if (engineRef.current) {
      engineRef.current.clearCanvas(true);
      addToast('Whiteboard cleared', 'info');
    }
  };

  const handleUndo = () => {
    if (engineRef.current) engineRef.current.undo();
  };

  const handleRedo = () => {
    if (engineRef.current) engineRef.current.redo();
  };

  const handleExport = () => {
    if (engineRef.current) {
      const dataUrl = engineRef.current.exportAsImage();
      if (dataUrl) {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `whiteboard-${Date.now()}.png`;
        a.click();
        addToast('Whiteboard exported as PNG!', 'success');
      }
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden">
      {/* Whiteboard Toolbar - Compact & Responsive */}
      <div className="flex-shrink-0 p-2 sm:p-2.5 bg-stone-50/95 border-b border-stone-200 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        {/* Drawing Tools */}
        <div className="flex items-center gap-0.5 bg-white p-1 rounded-2xl border border-stone-200 shadow-xs flex-shrink-0">
          <button
            onClick={() => setActiveTool('pen')}
            className={`p-1.5 rounded-xl text-xs font-bold transition ${
              activeTool === 'pen'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Pen"
          >
            <Pen className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTool('eraser')}
            className={`p-1.5 rounded-xl text-xs font-bold transition ${
              activeTool === 'eraser'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Eraser"
          >
            <Eraser className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTool('line')}
            className={`p-1.5 rounded-xl text-xs font-bold transition ${
              activeTool === 'line'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Straight Line"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTool('rect')}
            className={`p-1.5 rounded-xl text-xs font-bold transition ${
              activeTool === 'rect'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Rectangle"
          >
            <Square className="w-4 h-4" />
          </button>
          <button
            onClick={() => setActiveTool('circle')}
            className={`p-1.5 rounded-xl text-xs font-bold transition ${
              activeTool === 'circle'
                ? 'bg-gradient-to-r from-milano-600 to-rose-600 text-white shadow-milano'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
            title="Circle"
          >
            <Circle className="w-4 h-4" />
          </button>
        </div>

        {/* Color Palette */}
        {activeTool !== 'eraser' && (
          <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-stone-200 shadow-xs flex-shrink-0">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => setActiveColor(color)}
                className={`w-5 h-5 rounded-full transition transform hover:scale-110 border border-stone-300/80 ${
                  activeColor === color ? 'ring-2 ring-milano-600 ring-offset-1 scale-105' : ''
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        )}

        {/* Brush Sizes */}
        <div className="flex items-center gap-0.5 bg-white p-0.5 rounded-2xl border border-stone-200 shadow-xs flex-shrink-0">
          {BRUSH_SIZES.map((size) => (
            <button
              key={size}
              onClick={() => setActiveSize(size)}
              className={`px-2 py-0.5 text-[11px] font-bold rounded-xl transition ${
                activeSize === size
                  ? 'bg-milano-100 text-milano-800'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {size}p
            </button>
          ))}
        </div>

        {/* Actions: Undo / Redo / Clear / Export */}
        <div className="flex items-center gap-0.5 bg-white p-1 rounded-2xl border border-stone-200 shadow-xs flex-shrink-0">
          <button
            onClick={handleUndo}
            className="p-1.5 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition"
            title="Undo"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={handleRedo}
            className="p-1.5 rounded-xl text-stone-600 hover:text-stone-900 hover:bg-stone-100 transition"
            title="Redo"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            onClick={handleClear}
            className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition"
            title="Clear Canvas"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <div className="h-4 w-px bg-stone-200 mx-0.5"></div>
          <button
            onClick={handleExport}
            className="p-1.5 rounded-xl text-milano-700 hover:bg-milano-50 transition"
            title="Export as PNG"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Area with ResizeObserver Container */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0 relative bg-white cursor-crosshair overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          onMouseDown={handlePointerDown}
          onMouseMove={handlePointerMove}
          onMouseUp={handlePointerUp}
          onMouseLeave={handlePointerUp}
          onTouchStart={handlePointerDown}
          onTouchMove={handlePointerMove}
          onTouchEnd={handlePointerUp}
          className="w-full h-full block"
        />
      </div>
    </div>
  );
}
