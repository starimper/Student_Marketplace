import React, { FormEvent, useEffect, useRef, useState } from 'react';
import { Bot, Send, User, Loader2, RotateCcw } from 'lucide-react';
import { getAccessToken, notifyAuthExpired } from '../../auth/session';
import { isMockMode } from '../../api';

export type AiMessage = { role: 'user' | 'assistant'; content: string };

const STORAGE_KEY = 'sm_ai_chat';
const GREETING: AiMessage = {
  role: 'assistant',
  content:
    'Привет! Я AI-помощник Student Marketplace. Помогу составить объявление, улучшить описание товара или разобраться с покупкой и продажей.',
};

const suggestions = [
  'Помоги написать объявление о продаже ноутбука',
  'Как сделать описание товара более привлекательным?',
  'Как безопасно покупать товары у других студентов?',
];

function loadHistory(): AiMessage[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    if (Array.isArray(saved) && saved.length > 0) return saved;
  } catch {
    /* ignore broken storage */
  }
  return [GREETING];
}

/** Renders **bold** from the model's markdown; everything else stays plain text (no HTML injection). */
function renderText(text: string): React.ReactNode {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .split(/(\*\*[^*]+\*\*)/g)
    .map((part, i) =>
      part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : (
        part
      )
    );
}

/** Base URL of the backend (VITE_API_BASE_URL points to /api/client, the AI lives at /api/ai). */
function backendBase(): string {
  return (import.meta.env.VITE_API_BASE_URL || '/api/client').replace(/\/api\/client\/?$/, '');
}

interface AiChatProps {
  /** Tailwind height classes for the message list. */
  heightClass?: string;
}

export const AiChat: React.FC<AiChatProps> = ({ heightClass = 'h-[52vh] min-h-[360px]' }) => {
  const [messages, setMessages] = useState<AiMessage[]>(loadHistory);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    // previous turns (without the greeting) so the assistant keeps the context
    const history = messages.slice(1).slice(-10);
    setMessages((prev) => [...prev, { role: 'user', content: message }]);
    setInput('');
    setError('');
    setLoading(true);
    try {
      if (isMockMode) {
        throw new Error(
          'AI-помощник работает только с запущенным backend (локально). В демо-режиме GitHub Pages он недоступен.'
        );
      }
      const token = getAccessToken();
      const response = await fetch(`${backendBase()}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ message, history }),
      });
      if (response.status === 401) {
        notifyAuthExpired();
        throw new Error('Сессия истекла. Войдите в аккаунт снова.');
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 502 && !data.message) {
          throw new Error('Backend не запущен. Запустите сервер (порт 8080) и попробуйте снова.');
        }
        throw new Error(data.message || data.detail || `Ошибка сервера: ${response.status}`);
      }
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось получить ответ. Попробуйте ещё раз.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setMessages([GREETING]);
    setError('');
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  return (
    <div className="flex flex-col">
      <div ref={listRef} className={`${heightClass} space-y-4 overflow-y-auto p-4`}>
        {messages.map((item, index) => (
          <div key={index} className={`flex gap-3 ${item.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div
              className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${
                item.role === 'assistant' ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {item.role === 'assistant' ? <Bot size={18} /> : <User size={18} />}
            </div>
            <div
              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                item.role === 'assistant' ? 'bg-slate-100 text-slate-800' : 'bg-indigo-600 text-white'
              }`}
            >
              {renderText(item.content)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> AI думает...
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      </div>
      {messages.length === 1 && (
        <div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void send(s)}
              className="rounded-full border border-indigo-100 px-3 py-2 text-xs text-indigo-700 hover:bg-indigo-50"
            >
              {s}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={onSubmit} className="flex gap-2 border-t border-slate-200 p-3">
        {messages.length > 1 && (
          <button
            type="button"
            onClick={reset}
            title="Новый чат"
            className="rounded-xl border border-slate-200 px-3 text-slate-500 hover:bg-slate-50"
          >
            <RotateCcw size={16} />
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          placeholder="Напишите свой вопрос..."
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
        />
        <button
          disabled={loading || !input.trim()}
          className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
        >
          <Send size={16} />
          <span className="hidden sm:inline">Отправить</span>
        </button>
      </form>
    </div>
  );
};
