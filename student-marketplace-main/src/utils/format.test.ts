import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatDate, formatPrice } from './format';
import { resolvePrice } from './pricing';
import { strings } from '../i18n/strings';

afterEach(() => {
  vi.useRealTimers();
});

describe('format', () => {
  it('formats prices with grouping and KZT, and renders zero as Free', () => {
    const formatted = formatPrice(125000);

    expect(formatted).toMatch(/125[\s\u00A0\u202F\u2009]*000/);
    expect(formatted).toMatch(/₸|KZT/);
    expect(formatPrice(0)).toBe(strings.common.free);

    const fixed = resolvePrice(
      20000,
      { mode: 'FIXED', percent: 15, steps: [] },
      '2026-05-10'
    );
    expect(fixed.finalPrice).toBe(17000);
    expect(formatPrice(fixed.finalPrice)).toMatch(/17[\s\u00A0\u202F\u2009]*000/);

    const progressive = resolvePrice(
      1000,
      {
        mode: 'SCHEDULE',
        steps: [{ dayOffset: 3, percent: 5 }],
        startsOn: '2026-05-01',
      },
      '2026-05-05'
    );
    expect(progressive.percent).toBe(5);
    expect(progressive.finalPrice).toBe(950);

    const free = resolvePrice(
      4500,
      { mode: 'FREE_AFTER', steps: [], freeAfterDays: 7, startsOn: '2026-05-01' },
      '2026-05-10'
    );
    expect(free.free).toBe(true);
    expect(formatPrice(free.finalPrice)).toBe(strings.common.free);
  });

  it('formats relative and calendar dates against a fixed clock', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-17T12:00:00'));

    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();

    expect(formatDate(new Date().toISOString())).toBe('Just now');
    expect(formatDate(fiveMinutesAgo)).toBe('5m ago');
    expect(formatDate(threeHoursAgo)).toBe('3h ago');
    expect(formatDate(yesterday)).toBe('Yesterday');
    expect(formatDate(threeDaysAgo)).toBe('3d ago');
    expect(formatDate('2026-11-01')).toBe('Nov 1');
  });
});
