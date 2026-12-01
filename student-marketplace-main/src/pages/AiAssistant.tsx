import React from 'react';
import { Sparkles } from 'lucide-react';
import { AiChat } from '../components/ai/AiChat';

export const AiAssistant: React.FC = () => (
  <div className="max-w-3xl mx-auto">
    <div className="mb-6 flex items-center gap-3">
      <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-700">
        <Sparkles className="h-7 w-7" />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">AI Assistant</h1>
        <p className="text-sm text-slate-500">Умный помощник Student Marketplace</p>
      </div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <AiChat />
    </div>
    <p className="mt-3 text-xs text-slate-400">
      Не отправляйте пароли, коды подтверждения или данные банковских карт. Ответы AI могут содержать ошибки.
    </p>
  </div>
);
