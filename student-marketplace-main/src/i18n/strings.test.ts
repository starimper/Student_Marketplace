import { describe, expect, it } from 'vitest';
import { en } from './en';
import { ru } from './ru';
import { kk } from './kk';
import { getLang } from './strings';

/** Every key path of a dictionary, e.g. "catalog.categories.textbooks". */
function keyPaths(obj: object, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keyPaths(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe('i18n dictionaries', () => {
  it('Russian and Kazakh have exactly the same keys as English', () => {
    const base = keyPaths(en).sort();
    expect(keyPaths(ru).sort()).toEqual(base);
    expect(keyPaths(kk).sort()).toEqual(base);
  });

  it('keeps {placeholders} in every translation', () => {
    const lookup = (dict: object, path: string) =>
      path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], dict) as string;
    for (const path of keyPaths(en)) {
      const placeholders = lookup(en, path).match(/\{\w+\}/g) ?? [];
      for (const dict of [ru, kk]) {
        for (const p of placeholders) expect(lookup(dict, path)).toContain(p);
      }
    }
  });

  it('uses the saved language and falls back to a supported one', () => {
    localStorage.setItem('sm_lang', 'kk');
    expect(getLang()).toBe('kk');
    localStorage.setItem('sm_lang', 'de');
    expect(['ru', 'kk', 'en']).toContain(getLang());
    localStorage.removeItem('sm_lang');
  });
});
