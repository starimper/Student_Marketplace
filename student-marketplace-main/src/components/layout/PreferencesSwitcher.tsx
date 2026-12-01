import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';
import { LANGUAGES, currentLang, setLang, strings, type Lang } from '../../i18n/strings';

/** Dark-mode button and RU / KZ / EN language picker shown in the header. */
export const PreferencesSwitcher: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const themeLabel = isDark ? strings.settings.lightMode : strings.settings.darkMode;

  return (
    <div className="flex items-center gap-1.5">
      <label htmlFor={compact ? 'lang-select-compact' : 'lang-select'} className="sr-only">
        {strings.settings.language}
      </label>
      <select
        id={compact ? 'lang-select-compact' : 'lang-select'}
        value={currentLang}
        onChange={(e) => setLang(e.target.value as Lang)}
        title={strings.settings.language}
        className="h-9 rounded-lg border border-ink-200 bg-surface px-2 text-xs font-semibold text-ink-700 hover:bg-chalk focus:outline-none focus:ring-2 focus:ring-cobalt-500 cursor-pointer"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {compact ? l.short : `${l.short} · ${l.label}`}
          </option>
        ))}
      </select>

      <button
        type="button"
        onClick={toggleTheme}
        title={themeLabel}
        aria-label={themeLabel}
        aria-pressed={isDark}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-ink-200 bg-surface text-ink-600 hover:bg-chalk hover:text-cobalt-700 transition-colors focus-visible:ring-2 focus-visible:ring-cobalt-500"
      >
        {isDark ? <Sun className="h-4 w-4 text-sun-500" /> : <Moon className="h-4 w-4" />}
      </button>
    </div>
  );
};
