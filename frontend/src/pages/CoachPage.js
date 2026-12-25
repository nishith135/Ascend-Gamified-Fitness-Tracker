/**
 * CoachPage.js
 * The AI Coach — chat interface where the user converses with the ASCEND AI Coach,
 * backed by LLM tools with real access to user performance and training data.
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

// ─── Typing Indicator ────────────────────────────────────────────────────────

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2.5 mb-4 animate-in">
      <div className="w-8 h-8 rounded-full bg-[#1B4D3E]/10 flex items-center justify-center flex-shrink-0 text-[#1B4D3E]">
        <span
          className="material-symbols-outlined text-sm"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          psychology
        </span>
      </div>
      <div className="bg-white border border-[#E9ECEF] px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
        <div className="flex gap-1 items-center h-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-[#1B4D3E] animate-bounce"
              style={{ animationDelay: `${i * 0.15}s`, animationDuration: '0.8s' }}
            />
          ))}
          <span className="text-[10px] font-semibold text-neutral-400 tracking-wider ml-2 uppercase">
            Analyzing data...
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end mb-3 animate-in">
        <div className="px-4 py-2.5 rounded-2xl rounded-br-sm max-w-[82%] text-xs font-medium leading-relaxed bg-[#1B4D3E] text-white shadow-sm">
          {message.content}
        </div>
      </div>
    );
  }

  // Assistant message
  return (
    <div className="flex items-end gap-2.5 mb-4 animate-in">
      <div className="w-8 h-8 rounded-full bg-[#1B4D3E]/10 flex items-center justify-center flex-shrink-0 text-[#1B4D3E]">
        <span
          className="material-symbols-outlined text-sm"
          style={{ fontVariationSettings: "'FILL' 1" }}
        >
          psychology
        </span>
      </div>
      <div className="bg-white border border-[#E9ECEF] px-4 py-3 rounded-2xl rounded-bl-sm max-w-[85%] shadow-sm">
        <div className="text-[10px] font-bold text-[#1B4D3E] tracking-wider uppercase mb-1.5">
          ASCEND COACH
        </div>
        <div className="text-xs text-neutral-800 leading-relaxed whitespace-pre-wrap font-sans">
          {message.content}
        </div>
        {message.toolsUsed && message.toolsUsed.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-[#E9ECEF] flex flex-wrap gap-1">
            {message.toolsUsed.map((tool) => (
              <span
                key={tool}
                className="text-[9px] font-mono tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600 border border-neutral-200"
              >
                ⚡ {tool.replace(/_/g, ' ')}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Suggested Prompts ────────────────────────────────────────────────────────

const SUGGESTED_PROMPTS = [
  'What should I train today based on my stats?',
  'How close am I to ranking up?',
  'What are my weakest attributes and how can I improve them through training?',
  'Give me a personalized workout recommendation.',
  'How is my current consistency and streak?',
];

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CoachPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = (text || input).trim();
      if (!trimmed || isLoading) return;

      setInput('');
      setError(null);

      const userMessage = { role: 'user', content: trimmed };
      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setIsLoading(true);

      try {
        const apiMessages = updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        }));

        const result = await api.chatCoach(apiMessages);

        const assistantMessage = {
          role: 'assistant',
          content: result.reply,
          toolsUsed: result.tools_used || [],
        };
        setMessages((prev) => [...prev, assistantMessage]);
      } catch (err) {
        setMessages((prev) => prev.slice(0, -1));
        const errorMsg =
          err.data?.detail || err.message || 'AI Coach service is temporarily unavailable.';
        setError(errorMsg);
      } finally {
        setIsLoading(false);
      }
    },
    [input, messages, isLoading]
  );

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-12rem)] min-h-[460px]">
      {/* Header */}
      <div className="pb-3 flex-shrink-0 border-b border-[#E9ECEF]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1B4D3E]/10 flex items-center justify-center text-[#1B4D3E]">
            <span
              className="material-symbols-outlined text-2xl"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              psychology
            </span>
          </div>
          <div>
            <h1 className="text-sm font-bold text-neutral-900 uppercase tracking-wide">
              ASCEND AI Coach
            </h1>
            <p className="text-[11px] text-neutral-500 font-medium">
              Performance Intelligence & Training Guidance
            </p>
          </div>
          {/* Status badge */}
          <div className="ml-auto flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">
              Online
            </span>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto py-3 space-y-1" id="coach-messages">
        {/* Empty state / suggested prompts */}
        {messages.length === 0 && !isLoading && (
          <div className="pt-2 pb-4 animate-in">
            <div className="app-card p-4 mb-4 text-center">
              <div className="text-[10px] font-bold text-[#1B4D3E] tracking-wider uppercase mb-1">
                Intelligence Engine Ready
              </div>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Welcome, <span className="font-bold text-neutral-900">{user?.username}</span>. I
                have real-time access to your fitness attributes, workout history, and active quests.
                Ask for advice or training analysis.
              </p>
            </div>

            <p className="text-[10px] font-bold text-neutral-400 tracking-wider uppercase text-center mb-2.5">
              Suggested Prompts
            </p>
            <div className="flex flex-col gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt, i) => (
                <button
                  key={i}
                  id={`suggested-prompt-${i}`}
                  onClick={() => sendMessage(prompt)}
                  className="text-left px-3.5 py-2.5 rounded-xl text-xs text-neutral-700 bg-white border border-[#E9ECEF] hover:border-[#1B4D3E] hover:bg-[#F8F9FA] transition-all flex items-center gap-2 shadow-sm"
                >
                  <span className="text-[#1B4D3E] font-bold text-sm">›</span>
                  <span>{prompt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Message list */}
        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}

        {/* Typing indicator */}
        {isLoading && <TypingIndicator />}

        {/* Error state */}
        {error && (
          <div className="mb-3 px-4 py-2.5 rounded-xl text-xs bg-red-50 border border-red-200 text-[#FA5252] animate-in">
            <span className="font-bold block mb-0.5">Connection Notice</span>
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input Area */}
      <div className="flex-shrink-0 pt-2 pb-1 border-t border-[#E9ECEF]">
        <div className="flex items-end gap-2 bg-white border border-[#CED4DA] focus-within:border-[#1B4D3E] focus-within:ring-1 focus-within:ring-[#1B4D3E] rounded-xl p-2 transition-all shadow-sm">
          <textarea
            ref={inputRef}
            id="coach-input"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = 'auto';
              e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
            }}
            onKeyDown={handleKeyDown}
            placeholder="Ask your AI coach a question..."
            disabled={isLoading}
            rows={1}
            className="flex-1 resize-none bg-transparent outline-none text-xs text-neutral-900 px-1 py-1 disabled:opacity-50"
            style={{ maxHeight: '100px', lineHeight: '1.4' }}
          />
          <button
            id="coach-send-btn"
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            aria-label="Send Message"
            className="flex-shrink-0 w-8 h-8 rounded-lg bg-[#1B4D3E] hover:bg-[#153e32] text-white flex items-center justify-center transition-colors disabled:opacity-30 disabled:hover:bg-[#1B4D3E]"
          >
            <span className="material-symbols-outlined text-sm">send</span>
          </button>
        </div>
        <p className="text-[10px] text-neutral-400 text-center mt-1.5">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  );
}
