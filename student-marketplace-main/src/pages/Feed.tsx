import { categoryLabel, useCategories } from '../hooks/useCategories';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Heart,
  LayoutGrid,
  MessageCircle,
  Send,
  Share2,
  ShoppingBag,
  X,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { api, Category, Condition, Listing } from '../api';
import { useFavorites } from '../hooks/useFavorites';
import { useToast } from '../components/ui/Toast';
import { strings } from '../i18n/strings';
import { formatDate, formatPrice, getInitials } from '../utils/format';
import { effectivePrice } from '../utils/pricing';

const PAGE_SIZE = 8;


/** Builds a Telegram link when the contact looks like a Telegram handle or t.me link. */
function telegramLink(contact: string): string | null {
  const c = contact.trim();
  const tme = c.match(/(?:https?:\/\/)?t\.me\/([A-Za-z0-9_]{4,})/i);
  if (tme) return `https://t.me/${tme[1]}`;
  const handle = c.match(/^@([A-Za-z0-9_]{4,})$/);
  if (handle) return `https://t.me/${handle[1]}`;
  return null;
}

// ---------------------------------------------------------------------------
// One full-screen slide
// ---------------------------------------------------------------------------

interface SlideProps {
  listing: Listing;
  isFavorite: boolean;
  onToggleFavorite: (listing: Listing) => void;
  onContact: (listing: Listing) => void;
  onShare: (listing: Listing) => void;
}

const FeedSlide: React.FC<SlideProps> = ({
  listing,
  isFavorite,
  onToggleFavorite,
  onContact,
  onShare,
}) => {
  const images =
    listing.images && listing.images.length > 0
      ? listing.images
      : [`https://picsum.photos/seed/${listing.id}/720/1280`];
  const [imageIndex, setImageIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [burst, setBurst] = useState(0);
  const galleryRef = useRef<HTMLDivElement>(null);
  const lastTap = useRef(0);
  const isSold = listing.status === 'sold';

  const handleGalleryScroll = () => {
    const el = galleryRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== imageIndex) setImageIndex(idx);
  };

  // Double-tap / double-click on the photo likes the item, like TikTok.
  const handleTap = () => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      if (!isFavorite) onToggleFavorite(listing);
      setBurst((b) => b + 1);
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  return (
    <section
      className="relative h-full w-full overflow-hidden bg-black"
      aria-label={listing.title}
    >
      {/* Blurred backdrop so portrait and landscape photos both fill the screen */}
      <img
        src={images[imageIndex]}
        alt=""
        aria-hidden
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />

      {/* Photo gallery: swipe left/right between photos */}
      <div
        ref={galleryRef}
        onScroll={handleGalleryScroll}
        onClick={handleTap}
        className="relative flex h-full w-full snap-x snap-mandatory overflow-x-auto no-scrollbar"
      >
        {images.map((src, i) => (
          <div key={i} className="flex h-full w-full shrink-0 snap-center items-center justify-center">
            <img
              src={src}
              alt={`${listing.title} — photo ${i + 1}`}
              className={`max-h-full max-w-full select-none object-contain ${isSold ? 'grayscale' : ''}`}
              draggable={false}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          </div>
        ))}
      </div>

      {/* Double-tap heart burst */}
      {burst > 0 && (
        <div key={burst} className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <Heart className="h-28 w-28 animate-feed-heart fill-rose-500 text-rose-500 drop-shadow-2xl" />
        </div>
      )}

      {/* Photo dots */}
      {images.length > 1 && (
        <div className="pointer-events-none absolute left-0 right-0 top-28 flex justify-center gap-1.5">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${
                i === imageIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/50'
              }`}
            />
          ))}
        </div>
      )}

      {isSold && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/70 px-5 py-2 text-sm font-bold uppercase tracking-widest text-white">
          {strings.feed.sold}
        </div>
      )}

      {/* Bottom gradient for legibility */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

      {/* Right-hand action rail */}
      <div className="absolute bottom-28 right-3 z-10 flex flex-col items-center gap-5 text-white sm:right-5">
        <Link
          to={`/seller/${listing.sellerId}`}
          className="relative mb-2"
          aria-label={`Seller: ${listing.seller?.name || 'Student'}`}
        >
          {listing.seller?.avatarUrl ? (
            <img
              src={listing.seller.avatarUrl}
              alt=""
              className="h-12 w-12 rounded-full border-2 border-white object-cover"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-cobalt-600 text-sm font-bold">
              {getInitials(listing.seller?.name || 'S')}
            </div>
          )}
        </Link>

        <RailButton
          label={isFavorite ? strings.feed.saved : strings.feed.save}
          onClick={() => onToggleFavorite(listing)}
          icon={
            <Heart
              className={`h-8 w-8 transition-transform active:scale-75 ${
                isFavorite ? 'fill-rose-500 text-rose-500' : ''
              }`}
            />
          }
        />
        <RailButton
          label={strings.feed.contact}
          onClick={() => onContact(listing)}
          icon={<MessageCircle className="h-8 w-8" />}
        />
        <RailButton label={strings.feed.share} onClick={() => onShare(listing)} icon={<Share2 className="h-8 w-8" />} />
      </div>

      {/* Bottom info */}
      <div className="absolute bottom-0 left-0 right-16 px-4 pb-6 text-white sm:right-20 sm:px-6">
        <Link
          to={`/seller/${listing.sellerId}`}
          className="text-sm font-semibold hover:underline"
        >
          @{listing.seller?.name || 'Student'}
        </Link>
        <span className="ml-2 text-xs text-white/60">{formatDate(listing.createdAt)}</span>

        <div className="mt-1 text-2xl font-extrabold tracking-tight">{formatPrice(effectivePrice(listing))}</div>
        <h2 className="mt-0.5 text-base font-semibold leading-snug">{listing.title}</h2>

        {listing.description && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className={`mt-1 w-full text-left text-sm text-white/85 ${expanded ? 'max-h-40 overflow-y-auto' : 'line-clamp-2'}`}
          >
            {listing.description}
          </button>
        )}

        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 backdrop-blur">
            {strings.catalog.conditions[listing.condition as Condition] || listing.condition}
          </span>
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 backdrop-blur">
            {categoryLabel(listing.category)}
          </span>
        </div>

        <Link
          to={`/listing/${listing.id}`}
          className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow-lg transition-colors hover:bg-cobalt-50"
        >
          <ShoppingBag className="h-4 w-4" />
          {strings.feed.viewDetails}
        </Link>
      </div>
    </section>
  );
};

const RailButton: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({
  icon,
  label,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="flex flex-col items-center gap-1 drop-shadow-lg focus:outline-none"
    aria-label={label}
  >
    {icon}
    <span className="text-[11px] font-semibold">{label}</span>
  </button>
);

// ---------------------------------------------------------------------------
// Feed page
// ---------------------------------------------------------------------------

export const Feed: React.FC = () => {
  const CATEGORY_KEYS = useCategories().map((c) => c.slug);
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const { favoriteIds, toggleFavorite } = useFavorites();

  const [listings, setListings] = useState<Listing[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [contactFor, setContactFor] = useState<Listing | null>(null);

  const scrollerRef = useRef<HTMLDivElement>(null);

  const category = (searchParams.get('category') as Category | null) || undefined;
  const q = searchParams.get('q') || undefined;
  const condition = (searchParams.get('condition') as Condition | null) || undefined;
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined;
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
  const sort = (searchParams.get('sort') as 'newest' | 'price_asc' | 'price_desc' | null) || 'newest';

  const load = useCallback(
    async (pageToLoad: number, append: boolean) => {
      if (append) setIsLoadingMore(true);
      else setIsLoading(true);
      setError(null);
      try {
        const res = await api.getListings({
          q,
          category,
          condition,
          minPrice,
          maxPrice,
          sort,
          page: pageToLoad,
          pageSize: PAGE_SIZE,
        });
        const items = res.items.filter((l) => l.status !== 'hidden');
        setListings((prev) => (append ? [...prev, ...items] : items));
        setTotal(res.total);
        setPage(pageToLoad);
      } catch (err: any) {
        setError(err?.message || strings.catalog.fetchError);
      } finally {
        setIsLoading(false);
        setIsLoadingMore(false);
      }
    },
    [q, category, condition, minPrice, maxPrice, sort]
  );

  useEffect(() => {
    setActiveIndex(0);
    scrollerRef.current?.scrollTo({ top: 0 });
    load(1, false);
  }, [load]);

  const hasMore = listings.length < total;

  // Track which slide is on screen and prefetch the next page near the end.
  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex) setActiveIndex(idx);
    if (hasMore && !isLoadingMore && idx >= listings.length - 3) {
      load(page + 1, true);
    }
  };

  const goTo = useCallback(
    (idx: number) => {
      const el = scrollerRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(idx, listings.length - 1));
      el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    },
    [listings.length]
  );

  // Keyboard: arrow keys / J-K move between items, L likes, Esc closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (contactFor) {
        if (e.key === 'Escape') setContactFor(null);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        goTo(activeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        goTo(activeIndex - 1);
      } else if (e.key === 'l' && listings[activeIndex]) {
        toggleFavorite(listings[activeIndex]);
      } else if (e.key === 'Escape') {
        navigate('/');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, goTo, listings, toggleFavorite, contactFor, navigate]);

  const handleShare = async (listing: Listing) => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}/listing/${listing.id}`;
    const data = { title: listing.title, text: `${listing.title} — ${formatPrice(effectivePrice(listing))}`, url };
    try {
      if (navigator.share) {
        await navigator.share(data);
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(strings.feed.linkCopied);
    } catch {
      // User cancelled the share sheet: nothing to do.
    }
  };

  const setCategory = (c?: Category) => {
    const next = new URLSearchParams(searchParams);
    if (c) next.set('category', c);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const gridLink = `/${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

  return (
    <div className="fixed inset-0 z-50 bg-black text-white">
      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-black/70 to-transparent pb-6 pt-3">
        <div className="flex items-center justify-between px-3 sm:px-5">
          <button
            type="button"
            onClick={() => navigate(gridLink)}
            className="rounded-full p-2 hover:bg-white/10"
            aria-label={strings.feed.back}
          >
            <ArrowLeft className="h-6 w-6" />
          </button>
          <span className="text-base font-bold tracking-tight">
            {q ? `“${q}”` : strings.feed.forYou}
          </span>
          <Link to={gridLink} className="rounded-full p-2 hover:bg-white/10" aria-label={strings.feed.grid}>
            <LayoutGrid className="h-6 w-6" />
          </Link>
        </div>

        {/* Category chips */}
        <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto px-3 sm:justify-center sm:px-5">
          <CategoryChip active={!category} onClick={() => setCategory(undefined)}>
            {strings.catalog.allCategories}
          </CategoryChip>
          {CATEGORY_KEYS.map((c) => (
            <CategoryChip key={c} active={category === c} onClick={() => setCategory(c)}>
              {categoryLabel(c)}
            </CategoryChip>
          ))}
        </div>
      </div>

      {/* Desktop up/down buttons */}
      {listings.length > 1 && (
        <div className="absolute right-6 top-1/2 z-20 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
          <button
            type="button"
            onClick={() => goTo(activeIndex - 1)}
            disabled={activeIndex === 0}
            className="rounded-full bg-white/15 p-3 backdrop-blur hover:bg-white/25 disabled:opacity-30"
            aria-label={strings.feed.prev}
          >
            <ChevronUp className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => goTo(activeIndex + 1)}
            disabled={activeIndex >= listings.length - 1}
            className="rounded-full bg-white/15 p-3 backdrop-blur hover:bg-white/25 disabled:opacity-30"
            aria-label={strings.feed.next}
          >
            <ChevronDown className="h-6 w-6" />
          </button>
        </div>
      )}

      {/* Vertical snap scroller. On wide screens the column is phone-shaped, like TikTok web. */}
      <div className="mx-auto h-full w-full max-w-[min(100vw,calc(100dvh*0.5625))]">
        {isLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-white" />
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-white/80">{error}</p>
            <button
              type="button"
              onClick={() => load(1, false)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-slate-900"
            >
              <RefreshCw className="h-4 w-4" /> {strings.catalog.retry}
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <ShoppingBag className="h-12 w-12 text-white/50" />
            <p className="text-lg font-semibold">{strings.feed.noListings}</p>
            <p className="text-sm text-white/60">{strings.feed.beFirst}</p>
            <Link
              to="/listings/new"
              className="mt-2 rounded-xl bg-cobalt-600 px-4 py-2 text-sm font-semibold hover:bg-cobalt-500"
            >
              {strings.feed.postListing}
            </Link>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            onScroll={handleScroll}
            className="no-scrollbar h-full snap-y snap-mandatory overflow-y-auto overscroll-contain"
          >
            {listings.map((l) => (
              <div key={l.id} className="h-full w-full snap-start snap-always">
                <FeedSlide
                  listing={l}
                  isFavorite={favoriteIds.has(l.id)}
                  onToggleFavorite={toggleFavorite}
                  onContact={setContactFor}
                  onShare={handleShare}
                />
              </div>
            ))}
            {!hasMore && listings.length > 1 && (
              <div className="flex h-40 snap-end items-center justify-center text-sm text-white/50">
                You’ve seen everything 🎓
              </div>
            )}
            {isLoadingMore && (
              <div className="flex h-24 items-center justify-center">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-white/20 border-t-white" />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Contact bottom sheet */}
      {contactFor && (
        <ContactSheet listing={contactFor} onClose={() => setContactFor(null)} />
      )}
    </div>
  );
};

const CategoryChip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
      active ? 'bg-white text-slate-900' : 'bg-white/15 text-white backdrop-blur hover:bg-white/25'
    }`}
  >
    {children}
  </button>
);

const ContactSheet: React.FC<{ listing: Listing; onClose: () => void }> = ({ listing, onClose }) => {
  const toast = useToast();
  const tg = telegramLink(listing.contact || '');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(listing.contact);
      toast.success(strings.feed.contactCopied);
    } catch {
      toast.error(strings.feed.copyFailed);
    }
  };

  return (
    <div className="absolute inset-0 z-30 flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Contact seller"
        className="w-full max-w-md animate-feed-sheet rounded-t-3xl bg-white p-5 pb-8 text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold">{strings.feed.contactSeller.replace('{name}', listing.seller?.name || strings.feed.seller)}</h3>
          <button type="button" onClick={onClose} className="rounded-full p-1.5 hover:bg-slate-100" aria-label={strings.common.close}>
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">{strings.feed.about}</p>
        <p className="mb-4 text-sm font-semibold">
          {listing.title} · {formatPrice(effectivePrice(listing))}
        </p>
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">
          {strings.listingDetails.contactInfoTitle}
        </p>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2.5">
          <span className="truncate text-sm font-medium">{listing.contact || '—'}</span>
          {listing.contact && (
            <button type="button" onClick={copy} className="rounded-lg p-1.5 text-slate-600 hover:bg-white" aria-label={strings.feed.copy}>
              <Copy className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="mt-4 flex gap-2">
          {tg && (
            <a
              href={tg}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
            >
              <Send className="h-4 w-4" /> {strings.feed.openTelegram}
            </a>
          )}
          <Link
            to={`/listing/${listing.id}`}
            className="flex flex-1 items-center justify-center rounded-xl border border-slate-200 py-2.5 text-sm font-semibold hover:bg-slate-50"
          >
            {strings.feed.viewDetails}
          </Link>
        </div>
      </div>
    </div>
  );
};
