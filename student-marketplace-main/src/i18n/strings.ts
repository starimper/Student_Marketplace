import { en } from './en';
import { ru } from './ru';
import { kk } from './kk';

/**
 * Interface languages. Every page reads its texts from `strings`, which is the dictionary of
 * the language the user picked in the header (stored in localStorage). Changing the language
 * reloads the page so every component re-reads the new dictionary.
 */
export type Lang = 'ru' | 'kk' | 'en';

export const LANGUAGES: { code: Lang; short: string; label: string }[] = [
  { code: 'ru', short: 'RU', label: 'Русский' },
  { code: 'kk', short: 'KZ', label: 'Қазақша' },
  { code: 'en', short: 'EN', label: 'English' },
];

const STORAGE_KEY = 'sm_lang';
const dictionaries: Record<Lang, typeof en> = { en, ru, kk };

function isLang(value: unknown): value is Lang {
  return value === 'ru' || value === 'kk' || value === 'en';
}

/** Saved choice, otherwise the browser language, otherwise English. */
export function getLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage blocked (private mode): fall through to the browser language
  }
  const browser = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2).toLowerCase() : 'en';
  if (browser === 'kk') return 'kk';
  if (browser === 'ru') return 'ru';
  return 'en';
}

export function setLang(lang: Lang): void {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // ignore: the choice just will not survive a reload
  }
  window.location.reload();
}

export const currentLang: Lang = getLang();

if (typeof document !== 'undefined') {
  document.documentElement.lang = currentLang;
}

export const strings: typeof en = dictionaries[currentLang];
