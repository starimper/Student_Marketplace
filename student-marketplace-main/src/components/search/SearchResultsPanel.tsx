import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Store, Tag } from 'lucide-react';
import { api } from '../../api';
import { Category, SearchResult } from '../../api/types';
import { strings } from '../../i18n/strings';
import { getInitials } from '../../utils/format';
import { categoryLabel } from '../../hooks/useCategories';

interface Props {
  q: string;
  onPickCategory: (slug: Category) => void;
}

/**
 * Global search results shown above the listing grid: the same query is matched against
 * sellers (name, faculty) and categories (name, description) — GET /api/client/search.
 */
export const SearchResultsPanel: React.FC<Props> = ({ q, onPickCategory }) => {
  const [result, setResult] = useState<SearchResult | null>(null);

  useEffect(() => {
    let alive = true;
    if (!q.trim()) {
      setResult(null);
      return;
    }
    api
      .search(q)
      .then((r) => alive && setResult(r))
      .catch(() => alive && setResult(null));
    return () => {
      alive = false;
    };
  }, [q]);

  if (!result || (result.sellers.length === 0 && result.categories.length === 0)) {
    return q.trim() ? (
      <h2 className="text-sm font-semibold text-ink-600 mt-4 mb-3">
        {strings.search.resultsFor.replace('{q}', q)}
      </h2>
    ) : null;
  }

  return (
    <section className="mt-4 mb-6 space-y-4" aria-label={strings.search.resultsFor.replace('{q}', q)}>
      <h2 className="text-sm font-semibold text-ink-600">{strings.search.resultsFor.replace('{q}', q)}</h2>

      {result.categories.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500 mb-2">
            <Tag className="w-3.5 h-3.5" /> {strings.search.categories}
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.categories.map((c) => (
              <button
                key={c.slug}
                onClick={() => onPickCategory(c.slug)}
                className="px-3 py-1.5 rounded-full text-sm font-semibold bg-cobalt-50 text-cobalt-700 border border-cobalt-100 hover:bg-cobalt-100 transition-colors"
              >
                {categoryLabel(c.slug, c.name)}
              </button>
            ))}
          </div>
        </div>
      )}

      {result.sellers.length > 0 && (
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500 mb-2">
            <Store className="w-3.5 h-3.5" /> {strings.search.sellers}
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {result.sellers.map((s) => (
              <Link
                key={s.id}
                to={`/seller/${s.id}`}
                className="flex items-center gap-3 min-w-[220px] p-3 rounded-xl bg-surface border border-ink-200 hover:border-cobalt-300 transition-colors"
              >
                {s.avatarUrl ? (
                  <img src={s.avatarUrl} alt={s.name} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-cobalt-600 text-white text-sm font-semibold flex items-center justify-center">
                    {getInitials(s.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-ink-900 truncate">{s.name}</p>
                  <p className="text-xs text-ink-500 truncate">
                    {s.faculty ? `${s.faculty} · ` : ''}
                    {strings.search.activeListings.replace('{n}', String(s.activeListings))}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">{strings.search.listings}</h3>
    </section>
  );
};
