import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Users,
  Tags,
  Package,
  LayoutDashboard,
  Plus,
  Pencil,
  Trash2,
  EyeOff,
  Eye,
  Ban,
  CheckCircle2,
  Search,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { api } from '../api';
import {
  AdminListing,
  AdminListingStatus,
  AdminSummary,
  AdminUser,
  CategoryInfo,
} from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { strings } from '../i18n/strings';
import { formatPrice } from '../utils/format';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { useDebounce } from '../hooks/useDebounce';
import { categoryLabel, invalidateCategories } from '../hooks/useCategories';

type Tab = 'overview' | 'users' | 'categories' | 'listings';
const t = strings.admin;

const STATUSES: AdminListingStatus[] = ['AVAILABLE', 'RESERVED', 'SOLD', 'HIDDEN'];

const statusClass: Record<AdminListingStatus, string> = {
  AVAILABLE: 'bg-mint-100 text-mint-800',
  RESERVED: 'bg-sun-100 text-sun-800',
  SOLD: 'bg-ink-100 text-ink-700',
  HIDDEN: 'bg-coral-50 text-coral-700',
};

const fill = (template: string, name: string) => template.replace('{name}', name);

// ---------------------------------------------------------------------------

export const AdminPanel: React.FC = () => {
  const [tab, setTab] = useState<Tab>('overview');

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'overview', label: t.tabs.overview, icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'users', label: t.tabs.users, icon: <Users className="w-4 h-4" /> },
    { key: 'categories', label: t.tabs.categories, icon: <Tags className="w-4 h-4" /> },
    { key: 'listings', label: t.tabs.listings, icon: <Package className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-start gap-3 mb-6">
        <div className="w-11 h-11 rounded-xl bg-cobalt-600 text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">{t.title}</h1>
          <p className="text-sm text-ink-500">{t.subtitle}</p>
        </div>
      </div>

      <div className="flex gap-1 p-1 mb-6 bg-chalk rounded-xl overflow-x-auto" role="tablist">
        {tabs.map((item) => (
          <button
            key={item.key}
            role="tab"
            aria-selected={tab === item.key}
            onClick={() => setTab(item.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
              tab === item.key
                ? 'bg-surface text-cobalt-700 shadow-sm'
                : 'text-ink-600 hover:text-ink-900'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && <OverviewTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'listings' && <ListingsTab />}
    </div>
  );
};

// ---------------------------------------------------------------------------

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`bg-surface border border-ink-200 rounded-xl ${className}`}>{children}</div>
);

const Loading: React.FC = () => (
  <div className="flex justify-center py-12">
    <Loader2 className="w-6 h-6 animate-spin text-cobalt-600" />
  </div>
);

const Th: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <th className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-ink-500 ${className}`}>
    {children}
  </th>
);

const Td: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <td className={`px-4 py-3 text-sm text-ink-700 align-middle ${className}`}>{children}</td>
);

const Pill: React.FC<{ className: string; children: React.ReactNode }> = ({ className, children }) => (
  <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}>{children}</span>
);

const TableWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Card className="overflow-x-auto">
    <table className="min-w-full divide-y divide-ink-100">{children}</table>
  </Card>
);

function useLoader<T>(load: () => Promise<T>) {
  const toast = useToast();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    setLoading(true);
    try {
      setData(await load());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : strings.common.error);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, loading, reload };
}

/** Runs an admin action, shows a toast and reloads the table. */
function useAction(reload: () => Promise<void>) {
  const toast = useToast();
  return async (action: () => Promise<unknown>, message = t.saved) => {
    try {
      await action();
      toast.success(message);
      await reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : strings.common.error);
    }
  };
}

// ---------------------------------------------------------------------------

const OverviewTab: React.FC = () => {
  const load = useCallback(() => api.admin.summary(), []);
  const { data, loading } = useLoader<AdminSummary>(load);
  if (loading || !data) return <Loading />;

  const cards = [
    { label: t.stats.users, value: data.users, tone: 'text-cobalt-700' },
    { label: t.stats.purchases, value: data.purchases, tone: 'text-cobalt-700' },
    { label: t.stats.available, value: data.listingsByStatus.AVAILABLE ?? 0, tone: 'text-mint-700' },
    { label: t.stats.reserved, value: data.listingsByStatus.RESERVED ?? 0, tone: 'text-sun-700' },
    { label: t.stats.sold, value: data.listingsByStatus.SOLD ?? 0, tone: 'text-ink-700' },
    { label: t.stats.hidden, value: data.listingsByStatus.HIDDEN ?? 0, tone: 'text-coral-600' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {cards.map((c) => (
        <Card key={c.label} className="p-5">
          <p className="text-sm text-ink-500">{c.label}</p>
          <p className={`text-3xl font-bold mt-1 ${c.tone}`}>{c.value}</p>
        </Card>
      ))}
    </div>
  );
};

// ---------------------------------------------------------------------------

const UsersTab: React.FC = () => {
  const { user: me } = useAuth();
  const load = useCallback(() => api.admin.users(), []);
  const { data, loading, reload } = useLoader(load);
  const run = useAction(reload);
  if (loading && !data) return <Loading />;
  const users: AdminUser[] = data?.content ?? [];

  return (
    <TableWrap>
      <thead className="bg-chalk">
        <tr>
          <Th>{t.columns.id}</Th>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.email}</Th>
          <Th>{t.columns.role}</Th>
          <Th>{t.columns.status}</Th>
          <Th className="text-right">{t.columns.actions}</Th>
        </tr>
      </thead>
      <tbody className="divide-y divide-ink-100">
        {users.map((u) => {
          const isMe = String(u.id) === me?.id;
          return (
            <tr key={u.id} className="hover:bg-chalk/60">
              <Td className="text-ink-400">{u.id}</Td>
              <Td className="font-semibold text-ink-900">
                {u.displayName} {isMe && <span className="text-xs text-ink-400">({t.you})</span>}
              </Td>
              <Td>{u.email}</Td>
              <Td>
                <Pill className={u.role === 'ADMIN' ? 'bg-cobalt-100 text-cobalt-800' : 'bg-ink-100 text-ink-700'}>
                  {t.roles[u.role]}
                </Pill>
              </Td>
              <Td>
                <Pill className={u.active ? 'bg-mint-100 text-mint-800' : 'bg-coral-50 text-coral-700'}>
                  {u.active ? t.active : t.blocked}
                </Pill>
              </Td>
              <Td className="text-right whitespace-nowrap">
                {!isMe && (
                  <div className="inline-flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        run(() => api.admin.setUserRole(u.id, u.role === 'ADMIN' ? 'STUDENT' : 'ADMIN'))
                      }
                    >
                      {u.role === 'ADMIN' ? t.makeStudent : t.makeAdmin}
                    </Button>
                    <Button
                      size="sm"
                      variant={u.active ? 'danger' : 'secondary'}
                      leftIcon={u.active ? <Ban className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                      onClick={() => run(() => api.admin.setUserActive(u.id, !u.active))}
                    >
                      {u.active ? t.block : t.unblock}
                    </Button>
                  </div>
                )}
              </Td>
            </tr>
          );
        })}
      </tbody>
    </TableWrap>
  );
};

// ---------------------------------------------------------------------------

const CategoriesTab: React.FC = () => {
  const load = useCallback(() => api.admin.categories(), []);
  const { data, loading, reload } = useLoader(load);
  const reloadAll = useCallback(async () => {
    invalidateCategories();
    await reload();
  }, [reload]);
  const run = useAction(reloadAll);
  const [editing, setEditing] = useState<CategoryInfo | 'new' | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const open = (c: CategoryInfo | 'new') => {
    setEditing(c);
    setName(c === 'new' ? '' : c.name);
    setDescription(c === 'new' ? '' : c.description || '');
  };

  const save = async () => {
    if (!editing || !name.trim()) return;
    setSaving(true);
    const body = { name: name.trim(), description: description.trim() };
    await run(() =>
      editing === 'new' ? api.admin.createCategory(body) : api.admin.updateCategory(editing.id as number, body)
    );
    setSaving(false);
    setEditing(null);
  };

  if (loading && !data) return <Loading />;
  const categories = data ?? [];

  return (
    <>
      <div className="flex justify-end mb-4">
        <Button leftIcon={<Plus className="w-4 h-4" />} onClick={() => open('new')}>
          {t.newCategory}
        </Button>
      </div>
      <TableWrap>
        <thead className="bg-chalk">
          <tr>
            <Th>{t.columns.name}</Th>
            <Th>{t.columns.slug}</Th>
            <Th>{t.columns.description}</Th>
            <Th>{t.columns.status}</Th>
            <Th className="text-right">{t.columns.actions}</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-100">
          {categories.map((c) => (
            <tr key={c.id} className="hover:bg-chalk/60">
              <Td className="font-semibold text-ink-900">
                {categoryLabel(c.slug, c.name)}
                {categoryLabel(c.slug, c.name) !== c.name && (
                  <span className="block text-xs font-normal text-ink-400">{c.name}</span>
                )}
              </Td>
              <Td className="font-mono text-xs text-ink-500">{c.slug}</Td>
              <Td className="max-w-xs truncate">{c.description}</Td>
              <Td>
                <Pill className={c.active ? 'bg-mint-100 text-mint-800' : 'bg-ink-100 text-ink-600'}>
                  {c.active ? t.active : t.inactive}
                </Pill>
              </Td>
              <Td className="text-right whitespace-nowrap">
                <div className="inline-flex gap-2">
                  <Button size="sm" variant="ghost" leftIcon={<Pencil className="w-4 h-4" />} onClick={() => open(c)}>
                    {t.edit}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => run(() => api.admin.setCategoryActive(c.id as number, !c.active))}
                  >
                    {c.active ? t.deactivate : t.activate}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon={<Trash2 className="w-4 h-4" />}
                    onClick={() => {
                      if (window.confirm(fill(t.confirmDeleteCategory, c.name))) {
                        run(() => api.admin.deleteCategory(c.id as number), t.deleted);
                      }
                    }}
                  >
                    {t.delete}
                  </Button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </TableWrap>

      <Modal
        isOpen={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? t.newCategory : t.editCategory}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {t.cancel}
            </Button>
            <Button onClick={save} isLoading={saving} disabled={!name.trim()}>
              {editing === 'new' ? t.create : t.save}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Input
            label={t.categoryName}
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
          <Input
            label={t.categoryDescription}
            value={description}
            maxLength={255}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </Modal>
    </>
  );
};

// ---------------------------------------------------------------------------

const ListingsTab: React.FC = () => {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<AdminListingStatus | ''>('');
  const debounced = useDebounce(q, 300);
  const load = useCallback(() => api.admin.listings(debounced, status), [debounced, status]);
  const { data, loading, reload } = useLoader(load);
  const run = useAction(reload);
  const listings: AdminListing[] = data?.content ?? [];

  return (
    <>
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex-1">
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.searchListings}
            aria-label={t.searchListings}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as AdminListingStatus | '')}
          aria-label={t.columns.status}
          className="px-3 py-2 border border-ink-200 rounded-lg bg-surface text-sm text-ink-700"
        >
          <option value="">{t.allStatuses}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.statuses[s]}
            </option>
          ))}
        </select>
      </div>

      {loading && !data ? (
        <Loading />
      ) : listings.length === 0 ? (
        <Card className="p-10 text-center text-ink-500">{t.empty}</Card>
      ) : (
        <TableWrap>
          <thead className="bg-chalk">
            <tr>
              <Th>{t.columns.id}</Th>
              <Th>{t.columns.title}</Th>
              <Th>{t.columns.seller}</Th>
              <Th>{t.columns.category}</Th>
              <Th>{t.columns.price}</Th>
              <Th>{t.columns.status}</Th>
              <Th className="text-right">{t.columns.actions}</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {listings.map((l) => (
              <tr key={l.id} className="hover:bg-chalk/60">
                <Td className="font-mono text-xs text-ink-400 whitespace-nowrap">{l.id}</Td>
                <Td className="font-semibold text-ink-900 max-w-[220px] truncate">{l.title}</Td>
                <Td className="whitespace-nowrap">
                  <Link to={`/seller/${l.sellerId}`} className="text-cobalt-700 hover:underline">
                    {l.sellerName}
                  </Link>
                </Td>
                <Td className="whitespace-nowrap">{categoryLabel(l.categorySlug, l.category)}</Td>
                <Td className="whitespace-nowrap">{formatPrice(l.priceKzt)}</Td>
                <Td>
                  <Pill className={statusClass[l.status]}>{t.statuses[l.status]}</Pill>
                </Td>
                <Td className="text-right whitespace-nowrap">
                  <div className="inline-flex gap-2">
                    <Link
                      to={`/listing/${l.id}`}
                      title={t.view}
                      aria-label={t.view}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-ink-500 hover:text-cobalt-700 hover:bg-chalk"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                    {l.status !== 'SOLD' && (
                      <Button
                        size="sm"
                        variant="outline"
                        title={l.status === 'HIDDEN' ? t.restore : t.hide}
                        aria-label={l.status === 'HIDDEN' ? t.restore : t.hide}
                        leftIcon={l.status === 'HIDDEN' ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        onClick={() =>
                          run(() => api.admin.setListingStatus(l.id, l.status === 'HIDDEN' ? 'AVAILABLE' : 'HIDDEN'))
                        }
                      >
                        <span className="hidden xl:inline">{l.status === 'HIDDEN' ? t.restore : t.hide}</span>
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="danger"
                      title={t.delete}
                      aria-label={t.delete}
                      leftIcon={<Trash2 className="w-4 h-4" />}
                      onClick={() => {
                        if (window.confirm(fill(t.confirmDeleteListing, l.title))) {
                          run(() => api.admin.deleteListing(l.id), t.deleted);
                        }
                      }}
                    >
                      <span className="hidden xl:inline">{t.delete}</span>
                    </Button>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
    </>
  );
};

export default AdminPanel;
