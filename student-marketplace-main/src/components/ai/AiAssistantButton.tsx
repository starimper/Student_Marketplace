import React, { useState } from 'react';
import { strings } from '../../i18n/strings';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, X, Maximize2 } from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import { AiChat } from './AiChat';

/** Floating "AI Assistant" button, visible on every page; opens the chat in a panel. */
export const AiAssistantButton: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // not logged in (the API needs a JWT) or already on the full-page chat
  if (!user || location.pathname === '/ai') return null;

  return (
    <>
      {open && (
        <div className="fixed z-50 inset-x-2 bottom-20 md:inset-x-auto md:right-6 md:bottom-24 md:w-[400px] rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between bg-indigo-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <span className="font-semibold">{strings.ai.button}</span>
            </div>
            <div className="flex items-center gap-1">
              <Link
                to="/ai"
                onClick={() => setOpen(false)}
                title={strings.ai.fullscreen}
                className="rounded-lg p-1.5 hover:bg-white/20"
              >
                <Maximize2 className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={strings.ai.close}
                className="rounded-lg p-1.5 hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <AiChat heightClass="h-[50vh] max-h-[420px]" />
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={strings.ai.button}
        className="fixed z-50 right-4 bottom-20 md:right-6 md:bottom-6 flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-white font-semibold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-colors"
      >
        {open ? <X className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
        <span className="hidden sm:inline">{open ? strings.ai.close : strings.ai.button}</span>
      </button>
    </>
  );
};
