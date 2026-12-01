import {
  ApiClient,
  AuthResponse,
  CreateListingInput,
  DiscountPlan,
  Listing,
  ListingQuery,
  ListingStatus,
  Paged,
  Review,
  ReviewQuery,
  SellerProfile,
  UpdateListingInput,
  User,
  AdminApi,
  CategoryInfo,
  KnownCategory,
  SearchResult,
  SellerHit,
} from './types';
import { strings } from '../i18n/strings';
import { DEMO_USER, SEED_LISTINGS, SEED_USERS } from './seed';
import { computeSellerStats, sanitizeText } from '../utils/reviews';
import { almatyToday, resolvePrice } from '../utils/pricing';
import { setAccessToken } from '../auth/session';

const STORAGE_KEY_LISTINGS = 'student_marketplace_listings_live_v3';
const STORAGE_KEY_USERS = 'student_marketplace_users_live_v2';
const STORAGE_KEY_FAVORITES_PREFIX = 'student_marketplace_favs_live_v2_';
const STORAGE_KEY_REVIEWS = 'student_marketplace_reviews_v2';
const LEGACY_REVIEWS_KEYS = ['student_marketplace_reviews_v1'];

// Remove all previous demo items from browser storage
try {
  localStorage.removeItem('student_marketplace_listings_v1');
  localStorage.removeItem('student_marketplace_listings_clean');
  localStorage.removeItem('student_marketplace_listings_live_v2');
  localStorage.removeItem('student_marketplace_users_v1');
  localStorage.removeItem('student_marketplace_users_clean');
  LEGACY_REVIEWS_KEYS.forEach((key) => localStorage.removeItem(key));
} catch (e) {}

const delay = (ms = Math.floor(Math.random() * 200) + 200) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function getStoredListings(): Listing[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_LISTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(SEED_LISTINGS));
      return SEED_LISTINGS;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read listings from localStorage', e);
    return SEED_LISTINGS;
  }
}

function saveStoredListings(listings: Listing[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(listings));
  } catch (e) {
    console.error('Failed to save listings to localStorage', e);
  }
}

/** Removes empty/NONE plans and keeps the original start date when a listing is edited. */
function normalizeDiscount(
  plan: DiscountPlan | null | undefined,
  existing?: DiscountPlan | null,
  today: string = almatyToday()
): DiscountPlan | null {
  if (!plan || !plan.mode || plan.mode === 'NONE') {
    return null;
  }
  return {
    mode: plan.mode,
    percent: plan.mode === 'FIXED' ? (plan.percent ?? null) : null,
    steps:
      plan.mode === 'SCHEDULE'
        ? (plan.steps || []).map((step) => ({
            dayOffset: Number(step.dayOffset),
            percent: Number(step.percent),
          }))
        : [],
    freeAfterDays: plan.freeAfterDays == null ? null : Number(plan.freeAfterDays),
    // Editing must not restart the countdown.
    startsOn: existing?.startsOn || plan.startsOn || today,
  };
}

/** Adds the current effective price, exactly as the REST backend does. */
function withPrice(listing: Listing, today: string = almatyToday()): Listing {
  const plan = listing.discount && listing.discount.mode !== 'NONE' ? listing.discount : null;
  const resolved = resolvePrice(listing.price, plan, today);
  return {
    ...listing,
    discount: plan ?? undefined,
    finalPrice: resolved.finalPrice,
    originalPrice: resolved.basePrice,
    discountPercent: resolved.percent,
    free: resolved.free,
    discountStartsOn: plan?.startsOn ?? null,
    nextDiscountOn: resolved.nextChangeOn,
    discountSchedule: plan?.steps ?? [],
  };
}

function getStoredUsers(): User[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_USERS);
    if (!raw) {
      const allUsers = [...SEED_USERS, DEMO_USER];
      localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(allUsers));
      return allUsers;
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read users from localStorage', e);
    return [...SEED_USERS, DEMO_USER];
  }
}

function saveStoredUsers(users: User[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
  } catch (e) {
    console.error('Failed to save users to localStorage', e);
  }
}

function getFavoritesSet(userId: string): Set<string> {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_FAVORITES_PREFIX}${userId}`);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) {
    return new Set();
  }
}

function saveFavoritesSet(userId: string, set: Set<string>): void {
  try {
    localStorage.setItem(
      `${STORAGE_KEY_FAVORITES_PREFIX}${userId}`,
      JSON.stringify(Array.from(set))
    );
  } catch (e) {
    console.error('Failed to save favorites', e);
  }
}

function getStoredReviews(): Review[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_REVIEWS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_REVIEWS, '[]');
      return [];
    }
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to read reviews from localStorage', e);
    return [];
  }
}

function saveStoredReviews(reviews: Review[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_REVIEWS, JSON.stringify(reviews));
  } catch (e) {
    console.error('Failed to save reviews to localStorage', e);
  }
}

const KNOWN_CATEGORIES: KnownCategory[] = [
  'textbooks',
  'electronics',
  'furniture',
  'clothes',
  'dorm_home',
  'sports',
  'other',
];

function categoryLabelOf(slug: string): string {
  return (strings.catalog.categories as Record<string, string>)[slug] || slug;
}

/** The admin panel needs the real Spring Boot backend: roles are checked by the server. */
function backendOnly(): Promise<never> {
  return Promise.reject(new Error(strings.admin.backendOnly));
}

export class MockApiClient implements ApiClient {
  admin: AdminApi = {
    summary: backendOnly,
    users: backendOnly,
    setUserActive: backendOnly,
    setUserRole: backendOnly,
    categories: backendOnly,
    createCategory: backendOnly,
    updateCategory: backendOnly,
    setCategoryActive: backendOnly,
    deleteCategory: backendOnly,
    listings: backendOnly,
    setListingStatus: backendOnly,
    deleteListing: backendOnly,
  };

  async getCategories(): Promise<CategoryInfo[]> {
    return KNOWN_CATEGORIES.map((slug) => ({ slug, name: categoryLabelOf(slug) }));
  }

  async search(q: string): Promise<SearchResult> {
    const query = q.trim();
    const lower = query.toLowerCase();
    if (!lower) return { q: query, listings: [], listingsTotal: 0, sellers: [], categories: [] };
    const page = await this.getListings({ q: query, pageSize: 8 });
    const all = getStoredListings().filter((l) => l.status === 'active');
    const sellers = new Map<string, SellerHit>();
    for (const l of all) {
      const name = l.seller?.name || '';
      const matches =
        name.toLowerCase().includes(lower) || (l.seller?.faculty || '').toLowerCase().includes(lower);
      if (!matches) continue;
      const hit = sellers.get(l.sellerId) || {
        id: l.sellerId,
        name,
        faculty: l.seller?.faculty,
        avatarUrl: l.seller?.avatarUrl,
        activeListings: 0,
      };
      hit.activeListings += 1;
      sellers.set(l.sellerId, hit);
    }
    const categories = KNOWN_CATEGORIES.filter(
      (slug) => slug.includes(lower) || categoryLabelOf(slug).toLowerCase().includes(lower)
    ).map((slug) => ({ slug, name: categoryLabelOf(slug) }));
    return {
      q: query,
      listings: page.items,
      listingsTotal: page.total,
      sellers: [...sellers.values()].slice(0, 5),
      categories,
    };
  }

  constructor() {
    getStoredListings();
    getStoredUsers();
    getStoredReviews();
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    await delay();
    const users = getStoredUsers();
    let found = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (!found) {
      found = {
        id: `user-${Date.now()}`,
        name: email.split('@')[0],
        email,
        emailVerified: true,
      };
      users.push(found);
      saveStoredUsers(users);
    }
    const token = `mock-jwt-token-${found.id}`;
    setAccessToken(token);
    return {
      token,
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: found,
    };
  }

  async register(name: string, email: string, password: string): Promise<AuthResponse> {
    await delay();
    const users = getStoredUsers();
    const existing = users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('An account with this email already exists');
    }
    const newUser: User = {
      id: `user-${Date.now()}`,
      name,
      email,
      emailVerified: true,
    };
    users.push(newUser);
    saveStoredUsers(users);
    const token = `mock-jwt-token-${newUser.id}`;
    setAccessToken(token);
    return {
      token,
      tokenType: 'Bearer',
      expiresInSeconds: 3600,
      user: newUser,
    };
  }

  async me(): Promise<User> {
    await delay(100);
    const users = getStoredUsers();
    return users[0] || DEMO_USER;
  }

  async getListings(query?: ListingQuery): Promise<Paged<Listing>> {
    await delay();
    const today = almatyToday();
    let listings = getStoredListings().map((listing) => withPrice(listing, today));

    if (query?.q) {
      const q = query.q.toLowerCase().trim();
      listings = listings.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          (l.seller?.name || '').toLowerCase().includes(q) ||
          categoryLabelOf(l.category).toLowerCase().includes(q)
      );
    }

    if (query?.category) {
      listings = listings.filter((l) => l.category === query.category);
    }

    if (query?.condition) {
      listings = listings.filter((l) => l.condition === query.condition);
    }

    if (query?.minPrice !== undefined && query.minPrice !== null && !isNaN(query.minPrice)) {
      listings = listings.filter(
        (l) => (l.finalPrice ?? l.price) >= (query.minPrice as number)
      );
    }

    if (query?.maxPrice !== undefined && query.maxPrice !== null && !isNaN(query.maxPrice)) {
      listings = listings.filter(
        (l) => (l.finalPrice ?? l.price) <= (query.maxPrice as number)
      );
    }

    const sort = query?.sort || 'newest';
    listings.sort((a, b) => {
      const priceA = a.finalPrice ?? a.price;
      const priceB = b.finalPrice ?? b.price;
      if (sort === 'price_asc') return priceA - priceB;
      if (sort === 'price_desc') return priceB - priceA;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const total = listings.length;
    const page = Math.max(1, query?.page || 1);
    const pageSize = Math.max(1, query?.pageSize || 12);
    const startIndex = (page - 1) * pageSize;
    const items = listings.slice(startIndex, startIndex + pageSize);

    return {
      items,
      total,
      page,
      pageSize,
    };
  }

  async getListing(id: string): Promise<Listing | null> {
    await delay();
    const listings = getStoredListings();
    const found = listings.find((l) => l.id === id);
    return found ? withPrice(found) : null;
  }

  async createListing(data: CreateListingInput): Promise<Listing> {
    await delay();
    const listings = getStoredListings();
    const users = getStoredUsers();
    const today = almatyToday();
    const seller = data.seller || {
      id: users[0]?.id || 'user_demo',
      name: users[0]?.name || 'Student',
      avatarUrl: users[0]?.avatarUrl,
      faculty: users[0]?.faculty,
    };
    const discount = normalizeDiscount(data.discount, null, today);

    const newListing: Listing = withPrice(
      {
        ...data,
        discount: discount ?? undefined,
        id: `listing-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        sellerId: data.sellerId || seller.id,
        seller,
        status: 'active',
        createdAt: new Date().toISOString(),
      },
      today
    );
    listings.unshift(newListing);
    saveStoredListings(listings);
    return newListing;
  }

  async updateListing(id: string, data: UpdateListingInput): Promise<Listing> {
    await delay();
    const listings = getStoredListings();
    const index = listings.findIndex((l) => l.id === id);
    if (index === -1) {
      throw new Error(`Listing with id ${id} not found`);
    }
    const existing = listings[index];
    const today = almatyToday();
    const nextDiscount = Object.prototype.hasOwnProperty.call(data, 'discount')
      ? normalizeDiscount(data.discount, existing.discount, today)
      : existing.discount ?? null;
    const updated: Listing = withPrice(
      {
        ...existing,
        ...data,
        discount: nextDiscount ?? undefined,
      },
      today
    );
    listings[index] = updated;
    saveStoredListings(listings);
    return updated;
  }

  async deleteListing(id: string): Promise<boolean> {
    await delay();
    const listings = getStoredListings();
    const filtered = listings.filter((l) => l.id !== id);
    saveStoredListings(filtered);
    return true;
  }

  async setListingStatus(id: string, status: ListingStatus): Promise<Listing> {
    await delay();
    const listings = getStoredListings();
    const index = listings.findIndex((l) => l.id === id);
    if (index === -1) {
      throw new Error(`Listing with id ${id} not found`);
    }
    listings[index].status = status;
    listings[index] = withPrice(listings[index]);
    saveStoredListings(listings);
    return listings[index];
  }

  async getMyListings(userId: string): Promise<Listing[]> {
    await delay();
    const today = almatyToday();
    const listings = getStoredListings();
    return listings
      .filter((l) => l.sellerId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((listing) => withPrice(listing, today));
  }

  async getFavorites(userId: string): Promise<Listing[]> {
    await delay();
    const favSet = getFavoritesSet(userId);
    const today = almatyToday();
    const listings = getStoredListings();
    return listings
      .filter((l) => favSet.has(l.id))
      .map((listing) => withPrice(listing, today));
  }

  async toggleFavorite(userId: string, listingId: string): Promise<{ isFavorite: boolean }> {
    await delay(100);
    const favSet = getFavoritesSet(userId);
    let isFavorite = false;
    if (favSet.has(listingId)) {
      favSet.delete(listingId);
      isFavorite = false;
    } else {
      favSet.add(listingId);
      isFavorite = true;
    }
    saveFavoritesSet(userId, favSet);
    return { isFavorite };
  }

  async isFavorite(userId: string, listingId: string): Promise<boolean> {
    const favSet = getFavoritesSet(userId);
    return favSet.has(listingId);
  }

  async getProfile(userId: string): Promise<User | null> {
    await delay();
    const users = getStoredUsers();
    const found = users.find((u) => u.id === userId);
    if (found) return found;
    if (userId === DEMO_USER.id) return DEMO_USER;
    return null;
  }

  async updateProfile(userId: string, data: Partial<User>): Promise<User> {
    await delay();
    const users = getStoredUsers();
    let index = users.findIndex((u) => u.id === userId);
    let user: User;
    if (index === -1) {
      user = {
        id: userId,
        name: data.name || 'Student User',
        email: data.email || 'student@univ.edu',
        emailVerified: false,
        ...data,
      };
      users.push(user);
    } else {
      user = {
        ...users[index],
        ...data,
      };
      users[index] = user;
    }
    saveStoredUsers(users);
    return user;
  }

  // ---- Reviews ----

  async getReviews(query: ReviewQuery): Promise<Paged<Review>> {
    await delay();
    let reviews = getStoredReviews();
    if (query.sellerId) {
      reviews = reviews.filter((r) => r.sellerId === query.sellerId);
    }
    if (query.reviewerId) {
      reviews = reviews.filter((r) => r.reviewerId === query.reviewerId);
    }
    if (query.listingId) {
      reviews = reviews.filter((r) => r.listingId === query.listingId);
    }
    reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const total = reviews.length;
    const page = Math.max(1, query.page || 1);
    const pageSize = Math.max(1, query.pageSize || 10);
    const items = reviews.slice((page - 1) * pageSize, page * pageSize);
    return { items, total, page, pageSize };
  }

  async getSellerReviews(sellerId: string): Promise<Review[]> {
    await delay();
    const reviews = getStoredReviews();
    return reviews
      .filter((r) => r.sellerId === sellerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getMyReviewForListing(reviewerId: string, listingId: string): Promise<Review | null> {
    await delay(100);
    const reviews = getStoredReviews();
    return reviews.find((r) => r.reviewerId === reviewerId && r.listingId === listingId) || null;
  }

  async createReview(data: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review> {
    await delay();
    if (data.reviewerId === data.sellerId) {
      throw new Error('You cannot review your own listing');
    }
    const reviews = getStoredReviews();
    const existing = reviews.find(
      (r) => r.reviewerId === data.reviewerId && r.listingId === data.listingId
    );
    if (existing) {
      throw new Error('You have already reviewed this seller for this listing');
    }
    const now = new Date().toISOString();
    const newReview: Review = {
      ...data,
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      comment: sanitizeText(data.comment || ''),
      createdAt: now,
      updatedAt: now,
    };
    reviews.unshift(newReview);
    saveStoredReviews(reviews);
    return newReview;
  }

  async updateReview(
    id: string,
    data: Partial<Pick<Review, 'rating' | 'tags' | 'comment'>>
  ): Promise<Review> {
    await delay();
    const reviews = getStoredReviews();
    const idx = reviews.findIndex((r) => r.id === id);
    if (idx === -1) {
      throw new Error('Review not found');
    }
    const updated: Review = {
      ...reviews[idx],
      ...data,
      comment: data.comment !== undefined ? sanitizeText(data.comment) : reviews[idx].comment,
      updatedAt: new Date().toISOString(),
    };
    reviews[idx] = updated;
    saveStoredReviews(reviews);
    return updated;
  }

  async deleteReview(id: string): Promise<boolean> {
    await delay();
    const reviews = getStoredReviews();
    const filtered = reviews.filter((r) => r.id !== id);
    saveStoredReviews(filtered);
    return true;
  }

  async getSellerProfile(sellerId: string): Promise<SellerProfile> {
    await delay();
    const user = (await this.getProfile(sellerId)) || {
      id: sellerId,
      name: 'Student Seller',
      email: `${sellerId}@univ.edu`,
      emailVerified: true,
    };
    const sellerReviews = await this.getSellerReviews(sellerId);
    const stats = computeSellerStats(sellerReviews);
    const listings = getStoredListings().filter((l) => l.sellerId === sellerId);
    const activeListingsCount = listings.filter((l) => l.status === 'active').length;
    const soldCount = listings.filter((l) => l.status === 'sold').length;

    return {
      user,
      stats,
      activeListingsCount,
      soldCount,
    };
  }
}
