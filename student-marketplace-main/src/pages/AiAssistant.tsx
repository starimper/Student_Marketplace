import React from 'react';
import { Sparkles } from 'lucide-react';
import { AiChat } from '../components/ai/AiChat';
import { strings } from '../i18n/strings';

export const AiAssistant: React.FC = () => (
  <div className="max-w-3xl mx-auto">
    <div className="mb-6 flex items-center gap-3">
      <div className="rounded-2xl bg-indigo-100 p-3 text-indigo-700">
        <Sparkles className="h-7 w-7" />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{strings.ai.title}</h1>
        <p className="text-sm text-slate-500">{strings.ai.subtitle}</p>
      </div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <AiChat />
    </div>
    <p className="mt-3 text-xs text-slate-400">
      {strings.ai.disclaimer}
    </p>
  </div>
);
