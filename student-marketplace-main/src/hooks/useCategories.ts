import { useEffect, useState } from 'react';
import { api } from '../api';
import { Category, CategoryInfo, KnownCategory } from '../api/types';
import { strings } from '../i18n/strings';

export const KNOWN_CATEGORIES: KnownCategory[] = [
  'textbooks',
  'electronics',
  'furniture',
  'clothes',
  'dorm_home',
  'sports',
  'other',
];

const DEFAULT: CategoryInfo[] = KNOWN_CATEGORIES.map((slug) => ({ slug, name: slug }));
/** Names from the API for categories an administrator added (no dictionary entry). */
const apiNames = new Map<string, string>();
let cache: CategoryInfo[] | null = null;
let pending: Promise<CategoryInfo[]> | null = null;

/** Translated label for known slugs, the name from the API for categories added by an administrator. */
export function categoryLabel(slug: Category, fallbackName?: string): string {
  const known = (strings.catalog.categories as Record<string, string>)[slug];
  return known || fallbackName || apiNames.get(slug) || slug;
}

function load(): Promise<CategoryInfo[]> {
  if (cache) return Promise.resolve(cache);
  if (!pending) {
    pending = api
      .getCategories()
      .then((list) => {
        list.forEach((c) => apiNames.set(c.slug, c.name));
        // keep the familiar order of the built-in categories, new ones go after them
        const known = KNOWN_CATEGORIES.filter((k) => list.some((c) => c.slug === k)).map(
          (k) => list.find((c) => c.slug === k) as CategoryInfo
        );
        const extra = list.filter((c) => !(KNOWN_CATEGORIES as string[]).includes(c.slug));
        cache = [...known, ...extra];
        return cache;
      })
      .catch(() => DEFAULT)
      .finally(() => {
        pending = null;
      });
  }
  return pending;
}

/** Call after an administrator changed categories so the next render reloads them. */
export function invalidateCategories(): void {
  cache = null;
}

/** Active categories from the server (falls back to the built-in list offline). */
export function useCategories(): CategoryInfo[] {
  const [list, setList] = useState<CategoryInfo[]>(cache || DEFAULT);
  useEffect(() => {
    let alive = true;
    load().then((l) => alive && setList(l));
    return () => {
      alive = false;
    };
  }, []);
  return list;
}
