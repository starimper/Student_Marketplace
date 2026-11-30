import { DiscountPlan, DiscountStep, Listing } from '../api/types';

/** Discounted price of a listing on a given calendar day. */
export interface ResolvedPrice {
  basePrice: number;
  finalPrice: number;
  /** 0-100; 100 means the listing is free right now. */
  percent: number;
  free: boolean;
  /** YYYY-MM-DD of the next price change, or null when the price will not change again. */
  nextChangeOn: string | null;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_PERCENT = 90;

/** The backend calculates dates in Asia/Almaty, so the preview must do the same. */
export function almatyToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Almaty',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = Date.parse(`${fromIso}T00:00:00Z`);
  const to = Date.parse(`${toIso}T00:00:00Z`);
  if (isNaN(from) || isNaN(to)) return 0;
  return Math.floor((to - from) / MS_PER_DAY);
}

export function addDays(iso: string, days: number): string {
  const base = Date.parse(`${iso}T00:00:00Z`);
  return new Date(base + days * MS_PER_DAY).toISOString().slice(0, 10);
}

function percentAt(steps: DiscountStep[], days: number): number {
  let percent = 0;
  for (const step of steps) {
    if (step.dayOffset <= days) percent = step.percent;
  }
  return percent;
}

function nextChange(days: number, today: string, steps: DiscountStep[], freeAfterDays?: number | null): string | null {
  let nearest: number | null = null;
  for (const step of steps) {
    if (step.dayOffset > days) nearest = nearest === null ? step.dayOffset : Math.min(nearest, step.dayOffset);
  }
  if (freeAfterDays != null && freeAfterDays > days) {
    nearest = nearest === null ? freeAfterDays : Math.min(nearest, freeAfterDays);
  }
  return nearest === null ? null : addDays(today, nearest - days);
}

/**
 * The same formula the backend uses (DiscountService.resolve). Shared by the form preview,
 * the mock API and any screen that wants to show a price for a future day.
 */
export function resolvePrice(
  basePrice: number,
  discount?: DiscountPlan | null,
  today: string = almatyToday()
): ResolvedPrice {
  const base = Math.max(0, Math.round(basePrice || 0));
  if (!discount || !discount.mode || discount.mode === 'NONE') {
    return { basePrice: base, finalPrice: base, percent: 0, free: false, nextChangeOn: null };
  }
  const startsOn = discount.startsOn || today;
  const days = Math.max(0, daysBetween(startsOn, today));
  const steps = discount.steps || [];

  const free = discount.freeAfterDays != null && days >= discount.freeAfterDays;
  let percent = free
    ? 100
    : discount.mode === 'FIXED'
      ? discount.percent || 0
      : discount.mode === 'SCHEDULE'
        ? percentAt(steps, days)
        : 0;

  const applied = Math.min(percent, MAX_PERCENT);
  const finalPrice = free ? 0 : Math.round((base * (100 - applied)) / 100);

  return {
    basePrice: base,
    finalPrice,
    percent,
    free,
    nextChangeOn: nextChange(days, today, steps, discount.freeAfterDays),
  };
}

/** Price a buyer pays right now; the API sends finalPrice, an old payload falls back to price. */
export function effectivePrice(listing: Listing): number {
  return typeof listing.finalPrice === 'number' ? listing.finalPrice : listing.price;
}

export function discountPercentOf(listing: Listing): number {
  if (typeof listing.discountPercent === 'number') return listing.discountPercent;
  return resolvePrice(listing.price, listing.discount).percent;
}

/** Short human label used on badges and headings. */
export function discountLabel(percent: number, free: boolean): string {
  if (free) return 'Free';
  return `−${Math.round(percent)}%`;
}

export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(y, m - 1, d));
}
