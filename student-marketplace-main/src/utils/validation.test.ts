import { describe, it, expect } from 'vitest';
import {
  discountDraftFromPlan,
  emptyDiscountDraft,
  planFromDiscountDraft,
  validateDiscountDraft,
  validateListingDraft,
  type ListingDraft,
} from './validation';

function makeDraft(overrides: Partial<ListingDraft> = {}): ListingDraft {
  return {
    title: 'Calculus textbook',
    description: 'Minor wear on the cover, no notes inside.',
    price: '4500',
    category: 'textbooks',
    condition: 'good',
    contact: '@alex',
    ...overrides,
  };
}

describe('validateListingDraft', () => {
  it('rejects a title shorter than three characters', () => {
    const errors = validateListingDraft(makeDraft({ title: 'Hi' }));

    expect(errors.title).toBe('Must be at least 3 characters');
    expect(
      validateDiscountDraft({ ...emptyDiscountDraft(), mode: 'FIXED', percent: '0' }).percent
    ).toBe('Enter a whole discount from 1 to 90%');
  });

  it('rejects an empty, negative or non-numeric price', () => {
    for (const price of ['', '-5', 'abc']) {
      const errors = validateListingDraft(makeDraft({ price }));
      expect(errors.price).toBe('Please enter a price of 1 or higher');
    }
    const outOfOrder = validateDiscountDraft({
      ...emptyDiscountDraft(),
      mode: 'SCHEDULE',
      steps: [
        { dayOffset: '6', percent: '10' },
        { dayOffset: '3', percent: '5' },
      ],
    });
    expect(outOfOrder.steps).toBe('Step days must increase');
  });

  it('returns no errors for a complete draft', () => {
    const errors = validateListingDraft(makeDraft());

    expect(errors).toEqual({});

    const fixed = { ...emptyDiscountDraft(), mode: 'FIXED' as const, percent: '15' };
    expect(validateDiscountDraft(fixed)).toEqual({});
    expect(planFromDiscountDraft(fixed)).toMatchObject({ mode: 'FIXED', percent: 15 });

    const schedule = {
      ...emptyDiscountDraft(),
      mode: 'SCHEDULE' as const,
      steps: [
        { dayOffset: '3', percent: '5' },
        { dayOffset: '6', percent: '10' },
      ],
      freeEnabled: true,
      freeAfterDays: '7',
    };
    expect(validateDiscountDraft(schedule)).toEqual({});
    expect(planFromDiscountDraft(schedule)).toMatchObject({
      mode: 'SCHEDULE',
      freeAfterDays: 7,
      steps: [
        { dayOffset: 3, percent: 5 },
        { dayOffset: 6, percent: 10 },
      ],
    });
    expect(discountDraftFromPlan(planFromDiscountDraft(schedule))).toMatchObject({
      mode: 'SCHEDULE',
      freeEnabled: true,
      freeAfterDays: '7',
    });

    const earlyFreeDay = { ...schedule, freeAfterDays: '3' };
    expect(validateDiscountDraft(earlyFreeDay).freeAfterDays).toBe(
      'The free day must come after the last step'
    );
  });
});
