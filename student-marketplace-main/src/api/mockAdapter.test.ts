import { describe, it, expect } from 'vitest';
import { MockApiClient } from './mockAdapter';
import type { Listing, Review } from './types';

const LISTINGS_KEY = 'student_marketplace_listings_live_v3';

function makeListing(overrides: Partial<Listing> & { id: string }): Listing {
  return {
    title: overrides.id,
    description: '',
    price: 1000,
    category: 'textbooks',
    condition: 'good',
    images: [],
    status: 'active',
    sellerId: 'seller-1',
    seller: { id: 'seller-1', name: 'Student Seller' },
    contact: '@seller',
    createdAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}

function seedListings(listings: Listing[]): void {
  localStorage.setItem(LISTINGS_KEY, JSON.stringify(listings));
}

type ReviewInput = Omit<Review, 'id' | 'createdAt' | 'updatedAt'>;

function makeReviewInput(overrides: Partial<ReviewInput> = {}): ReviewInput {
  return {
    sellerId: 'seller-1',
    reviewerId: 'reviewer-1',
    listingId: 'listing-1',
    listingTitle: 'Calculus textbook',
    reviewerName: 'Student Reviewer',
    rating: 5,
    tags: [],
    comment: 'Smooth exchange.',
    ...overrides,
  };
}

describe('MockApiClient', () => {
  it('filters listings by category and inclusive price range', async () => {
    seedListings([
      makeListing({ id: 'listing-a', category: 'textbooks', price: 1000 }),
      makeListing({ id: 'listing-b', category: 'textbooks', price: 2500 }),
      makeListing({ id: 'listing-c', category: 'electronics', price: 1500 }),
      makeListing({ id: 'listing-d', category: 'textbooks', price: 3000 }),
      makeListing({
        id: 'listing-e',
        category: 'textbooks',
        price: 3000,
        discount: { mode: 'FIXED', percent: 50, steps: [] },
      }),
      makeListing({
        id: 'listing-free',
        category: 'textbooks',
        price: 5000,
        discount: {
          mode: 'FREE_AFTER',
          steps: [],
          freeAfterDays: 7,
          startsOn: '2000-01-01',
        },
      }),
    ]);
    const client = new MockApiClient();

    const result = await client.getListings({
      category: 'textbooks',
      minPrice: 1000,
      maxPrice: 2500,
    });

    expect(result.items.map((listing) => listing.id)).toEqual([
      'listing-a',
      'listing-b',
      'listing-e',
    ]);
    expect(result.total).toBe(3);
    expect(result.items.find((listing) => listing.id === 'listing-e')?.finalPrice).toBe(1500);

    const free = await client.getListing('listing-free');
    expect(free?.free).toBe(true);
    expect(free?.finalPrice).toBe(0);
  });

  it('sorts listings by price ascending, price descending and newest', async () => {
    seedListings([
      makeListing({
        id: 'listing-old',
        price: 300,
        discount: { mode: 'FIXED', percent: 50, steps: [] },
        createdAt: '2026-11-01T10:00:00.000Z',
      }),
      makeListing({
        id: 'listing-mid',
        price: 100,
        createdAt: '2026-11-05T10:00:00.000Z',
      }),
      makeListing({
        id: 'listing-new',
        price: 200,
        createdAt: '2026-11-10T10:00:00.000Z',
      }),
    ]);
    const client = new MockApiClient();

    const ascending = await client.getListings({ sort: 'price_asc' });
    const descending = await client.getListings({ sort: 'price_desc' });
    const newest = await client.getListings({ sort: 'newest' });

    // The 300 ₸ listing costs 150 ₸ after its 50% discount, so it sorts before 200 ₸.
    expect(ascending.items.map((listing) => listing.id)).toEqual([
      'listing-mid',
      'listing-old',
      'listing-new',
    ]);
    expect(descending.items.map((listing) => listing.id)).toEqual([
      'listing-new',
      'listing-old',
      'listing-mid',
    ]);
    expect(newest.items.map((listing) => listing.id)).toEqual([
      'listing-new',
      'listing-mid',
      'listing-old',
    ]);
  });

  it('toggles a favorite on and off for a user', async () => {
    seedListings([makeListing({ id: 'listing-1' })]);
    const client = new MockApiClient();

    await expect(client.toggleFavorite('user-1', 'listing-1')).resolves.toEqual({
      isFavorite: true,
    });
    const afterAdd = await client.getFavorites('user-1');
    expect(afterAdd.map((listing) => listing.id)).toEqual(['listing-1']);

    await expect(client.toggleFavorite('user-1', 'listing-1')).resolves.toEqual({
      isFavorite: false,
    });
    const afterRemove = await client.getFavorites('user-1');
    expect(afterRemove).toEqual([]);
  });

  it('rejects a review where the reviewer is the seller', async () => {
    const client = new MockApiClient();

    await expect(
      client.createReview(makeReviewInput({ reviewerId: 'seller-1' }))
    ).rejects.toThrow('You cannot review your own listing');
  });

  it('rejects a second review by the same reviewer for the same listing', async () => {
    const client = new MockApiClient();

    await client.createReview(makeReviewInput());

    await expect(client.createReview(makeReviewInput())).rejects.toThrow(
      'You have already reviewed this seller for this listing'
    );

    seedListings([
      makeListing({
        id: 'listing-fixed',
        price: 2000,
        discount: {
          mode: 'FIXED',
          percent: 10,
          steps: [],
          startsOn: '2000-01-01',
        },
      }),
    ]);
    const updated = await client.updateListing('listing-fixed', {
      price: 2000,
      discount: { mode: 'FIXED', percent: 20, steps: [] },
    });
    // Changing the rule must not restart the countdown.
    expect(updated.discount?.startsOn).toBe('2000-01-01');
    expect(updated.finalPrice).toBe(1600);

    const created = await client.createListing({
      title: 'Discounted notes',
      description: 'Printed lecture notes.',
      price: 1000,
      category: 'textbooks',
      condition: 'good',
      images: [],
      contact: '@seller',
      discount: { mode: 'FIXED', percent: 25, steps: [] },
    });
    expect(created.finalPrice).toBe(750);
    expect(created.discountPercent).toBe(25);
  });
});

describe('MockApiClient global search', () => {
  it('finds listings, sellers and categories with one query', async () => {
    seedListings([
      makeListing({ id: 'a', title: 'Physics notes', seller: { id: 's1', name: 'Aruzhan Bekova' }, sellerId: 's1' }),
      makeListing({ id: 'b', title: 'Desk lamp', category: 'electronics', seller: { id: 's2', name: 'Timur' }, sellerId: 's2' }),
    ]);
    const api = new MockApiClient();

    const bySeller = await api.search('aruzhan');
    expect(bySeller.sellers.map((s) => s.name)).toEqual(['Aruzhan Bekova']);
    expect(bySeller.listings.map((l) => l.id)).toEqual(['a']);

    const byCategory = await api.search('electron');
    expect(byCategory.categories.map((c) => c.slug)).toContain('electronics');
    expect(byCategory.listings.map((l) => l.id)).toEqual(['b']);
  });
});

