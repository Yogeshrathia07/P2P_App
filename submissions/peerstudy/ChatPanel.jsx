import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Send,
  Paperclip,
  CheckCheck,
  Sparkles,
  ArrowDown,
  Info
} from 'lucide-react';

const QUICK_EMOJIS = ['👍', '🙌', '💡', '✅', '🔥', '📚'];

export default function ChatPanel({ onOpenFilePicker }) {
  const { messages, sendChatMessage, profile, connectedPeers } = useApp();
  const [inputText, setInputText] = useState('');
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [isAtBottom, setIsAtBottom] = useState(true);

  // Auto-scroll to bottom when new messages arrive if user is at bottom
  useEffect(() => {
    if (isAtBottom && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAtBottom]);

  const handleScroll = () => {
    if (!chatContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = chatContainerRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 60;
    setIsAtBottom(atBottom);
  };

  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
      setIsAtBottom(true);
    }
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText;
    setInputText('');
    await sendChatMessage(textToSend);
    scrollToBottom();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const insertEmoji = (emoji) => {
    setInputText((prev) => prev + emoji);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-white rounded-2xl sm:rounded-3xl border border-stone-200/90 shadow-sm overflow-hidden relative">
      {/* Chat Messages Viewport with min-h-0 and auto scroll */}
      <div
        ref={chatContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5 space-y-3 relative"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-400">
            <div className="w-12 h-12 rounded-2xl bg-chiffon-100 text-milano-600 flex items-center justify-center mb-3 border border-chiffon-300">
              <Sparkles className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-stone-700 text-sm">No messages yet</h4>
            <p className="text-xs text-stone-400 mt-1 max-w-xs leading-relaxed">
              Say hello! Messages exchange directly over WebRTC DataChannels with deterministic Lamport causality.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.isSystem) {
              return (
                <div key={msg.messageId} className="flex justify-center my-1.5">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-chiffon-50 text-amber-950 text-xs font-medium border border-chiffon-200 shadow-xs">
                    <Info className="w-3.5 h-3.5 text-milano-600 flex-shrink-0" />
                    <span>{msg.content}</span>
                  </div>
                </div>
              );
            }

            const isMe = msg.senderId === profile?.peerId;

            return (
              <div
                key={msg.messageId}
                className={`flex gap-2.5 max-w-[90%] sm:max-w-[80%] ${isMe ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex-shrink-0 flex items-center justify-center text-white text-xs font-bold shadow-xs"
                  style={{
                    backgroundColor: isMe ? profile?.avatarColor || '#c8102e' : '#57534e'
                  }}
                >
                  {(msg.senderName || 'P').charAt(0).toUpperCase()}
                </div>

                {/* Message Bubble */}
                <div className="flex flex-col min-w-0">
                  <div className={`flex items-center gap-1.5 mb-1 text-[11px] ${isMe ? 'justify-end' : ''}`}>
                    <span className="font-bold text-stone-700 truncate">{isMe ? 'You' : msg.senderName}</span>
                    <span className="text-stone-400 font-mono text-[10px]">
                      {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {/* Lamport Clock Badge */}
                    <span
                      className="px-1.5 py-0.2 rounded bg-chiffon-100 text-amber-900 text-[9px] font-mono border border-chiffon-300 font-bold"
                      title={`Lamport Logical Timestamp: ${msg.lamportTimestamp}`}
                    >
                      L:{msg.lamportTimestamp}
                    </span>
                  </div>

                  <div
                    className={`p-3 sm:p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words shadow-xs ${
                      isMe
                        ? 'bg-gradient-to-r from-milano-600 via-milano-700 to-rose-700 text-white rounded-tr-xs shadow-milano'
                        : 'bg-stone-100 text-stone-800 rounded-tl-xs border border-stone-200/70'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {isMe && (
                    <div className="flex items-center justify-end gap-1 mt-0.5 text-[10px] text-milano-600 font-semibold">
                      <span>Delivered</span>
                      <CheckCheck className="w-3 h-3 text-milano-600" />
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to bottom button */}
      {!isAtBottom && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-20 right-6 p-2 rounded-full bg-white shadow-lg border border-chiffon-300 text-milano-700 hover:bg-chiffon-50 transition z-10"
          title="Scroll to bottom"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      )}

      {/* Sticky Bottom Input Toolbar & Area */}
      <div className="flex-shrink-0 p-2 sm:p-3 bg-stone-50/95 border-t border-stone-200">
        {/* Quick Emoji Bar */}
        <div className="flex items-center gap-1 mb-1.5 px-0.5 overflow-x-auto">
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => insertEmoji(emoji)}
              className="text-sm p-1 rounded-lg hover:bg-chiffon-100 transition flex-shrink-0"
            >
              {emoji}
            </button>
          ))}
          <div className="h-4 w-px bg-stone-300 mx-1 flex-shrink-0"></div>
          {onOpenFilePicker && (
            <button
              onClick={onOpenFilePicker}
              className="flex items-center gap-1.5 text-xs text-stone-700 hover:text-milano-700 font-bold px-2 py-1 rounded-lg hover:bg-chiffon-100 transition flex-shrink-0"
            >
              <Paperclip className="w-3.5 h-3.5 text-milano-600" />
              <span>Share File</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSend} className="flex items-center gap-2">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={
              connectedPeers.length > 0
                ? "Type a message... (Press Enter to send)"
                : "Type a message... (Waiting for peers to connect)"
            }
            rows={1}
            className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl border border-stone-200 focus:outline-none focus:ring-2 focus:ring-milano-500 focus:border-milano-500 bg-white text-stone-800 text-xs sm:text-sm placeholder-stone-400 resize-none max-h-24 shadow-xs"
          />

          <button
            type="submit"
            disabled={!inputText.trim()}
            className="p-2.5 sm:p-3 rounded-2xl bg-gradient-to-r from-milano-600 to-milano-700 hover:from-milano-700 hover:to-milano-800 text-white shadow-milano disabled:opacity-40 transition flex items-center justify-center transform active:scale-95 flex-shrink-0"
            title="Send Message"
          >
            <Send className="w-4 h-4 text-chiffon-200" />
          </button>
        </form>
      </div>
    </div>
  );
}
