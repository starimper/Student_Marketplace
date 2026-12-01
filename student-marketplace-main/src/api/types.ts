export type Condition = 'new' | 'like_new' | 'good' | 'fair';

/** The seven categories that ship with the app and have translated labels. */
export type KnownCategory =
  | 'textbooks'
  | 'electronics'
  | 'furniture'
  | 'clothes'
  | 'dorm_home'
  | 'sports'
  | 'other';

/**
 * A category slug. Administrators can add categories at runtime, so any slug is allowed;
 * labels come from the dictionaries for known slugs and from the API name otherwise.
 */
export type Category = KnownCategory | (string & {});

export type ListingStatus = 'active' | 'sold' | 'reserved' | 'hidden';

// ---- Time-based discounts ----

export type DiscountMode = 'FIXED' | 'SCHEDULE' | 'FREE_AFTER';

export interface DiscountStep {
  /** Days after the discount starts. */
  dayOffset: number;
  /** Percentage off the original price, 1-90. */
  percent: number;
}

export interface DiscountPlan {
  /** "NONE" is only sent to the API to remove an existing discount. */
  mode: DiscountMode | 'NONE';
  /** Set for FIXED discounts only. */
  percent?: number | null;
  steps: DiscountStep[];
  /** When set, the listing becomes free on that day. */
  freeAfterDays?: number | null;
  /** YYYY-MM-DD; sent by the API. */
  startsOn?: string | null;
}

export interface User {
  id: string;
  name: string;
  /** Null for other people's profiles: the backend only exposes the e-mail to its owner. */
  email?: string;
  avatarUrl?: string;
  faculty?: string;
  year?: number;
  telegram?: string;
  emailVerified: boolean;
  /** Sent by the backend; only administrators see the admin panel. */
  role?: 'student' | 'admin';
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  category: Category;
  condition: Condition;
  images: string[];
  status: ListingStatus;
  sellerId: string;
  seller: Pick<User, 'id' | 'name' | 'avatarUrl' | 'faculty'>;
  contact: string;
  createdAt: string;
  /** Price after the time-based discount; equals price when there is no discount. */
  finalPrice?: number;
  originalPrice?: number;
  /** Percentage off, 0-100 (100 means free). */
  discountPercent?: number;
  free?: boolean;
  discountStartsOn?: string | null;
  nextDiscountOn?: string | null;
  discountSchedule?: DiscountStep[];
  /** The stored rule, used by the edit form. */
  discount?: DiscountPlan | null;
}

export interface ListingQuery {
  q?: string;
  category?: Category;
  minPrice?: number;
  maxPrice?: number;
  condition?: Condition;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  pageSize?: number;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type CreateListingInput = {
  title: string;
  description: string;
  price: number;
  category: Category;
  condition: Condition;
  images: string[];
  contact: string;
  sellerId?: string;
  seller?: Pick<User, 'id' | 'name' | 'avatarUrl' | 'faculty'>;
  discount?: DiscountPlan | null;
};

export type UpdateListingInput = Partial<
  Omit<Listing, 'id' | 'createdAt' | 'sellerId' | 'seller'>
>;

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInSeconds: number;
  user: User;
}

// ---- Reviews ----

export type ReviewTag =
  | 'as_described'
  | 'fast_reply'
  | 'fair_price'
  | 'on_time'
  | 'friendly'
  | 'not_as_described'
  | 'slow_reply'
  | 'late'
  | 'overpriced';

export interface Review {
  id: string;
  sellerId: string;
  reviewerId: string;
  listingId: string;
  listingTitle: string; // snapshot
  reviewerName: string; // snapshot
  reviewerAvatarUrl?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  tags: ReviewTag[];
  comment: string;
  createdAt: string;
  updatedAt: string;
}

export interface SellerStats {
  reviewCount: number;
  averageRating: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  topTags: ReviewTag[];
  badges: SellerBadge[];
}

export type SellerBadge = 'trusted_seller' | 'fast_responder' | 'honest_listings' | 'new_seller';

export interface ReviewQuery {
  sellerId?: string;
  reviewerId?: string;
  listingId?: string;
  page?: number;
  pageSize?: number;
}

export interface SellerProfile {
  user: User;
  stats: SellerStats;
  activeListingsCount: number;
  soldCount: number;
}

// ---- Categories and global search ----

export interface CategoryInfo {
  id?: number;
  slug: Category;
  name: string;
  description?: string | null;
  active?: boolean;
}

export interface SellerHit {
  id: string;
  name: string;
  faculty?: string | null;
  avatarUrl?: string | null;
  activeListings: number;
}

export interface CategoryHit {
  slug: Category;
  name: string;
  description?: string | null;
}

/** One search box, three kinds of results. */
export interface SearchResult {
  q: string;
  listings: Listing[];
  listingsTotal: number;
  sellers: SellerHit[];
  categories: CategoryHit[];
}

// ---- Admin panel ----

export interface SpringPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export type AdminRole = 'STUDENT' | 'ADMIN';

export interface AdminUser {
  id: number;
  email: string;
  displayName: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
}

export type AdminListingStatus = 'AVAILABLE' | 'RESERVED' | 'SOLD' | 'HIDDEN';

export interface AdminListing {
  id: string;
  title: string;
  sellerId: string;
  sellerName: string;
  category: string;
  categorySlug: string;
  priceKzt: number;
  status: AdminListingStatus;
  createdAt: string;
}

export interface AdminSummary {
  listingsByStatus: Record<AdminListingStatus, number>;
  users: number;
  purchases: number;
}

export interface AdminCategoryInput {
  name: string;
  description?: string;
}

export interface AdminApi {
  summary(): Promise<AdminSummary>;
  users(page?: number): Promise<SpringPage<AdminUser>>;
  setUserActive(id: number, active: boolean): Promise<AdminUser>;
  setUserRole(id: number, role: AdminRole): Promise<AdminUser>;
  categories(): Promise<CategoryInfo[]>;
  createCategory(data: AdminCategoryInput): Promise<CategoryInfo>;
  updateCategory(id: number, data: AdminCategoryInput): Promise<CategoryInfo>;
  setCategoryActive(id: number, active: boolean): Promise<CategoryInfo>;
  deleteCategory(id: number): Promise<void>;
  listings(q?: string, status?: AdminListingStatus | '', page?: number): Promise<SpringPage<AdminListing>>;
  setListingStatus(id: string, status: AdminListingStatus): Promise<AdminListing>;
  deleteListing(id: string): Promise<void>;
}

export interface ApiClient {
  /** Search listings, sellers and categories at once. */
  search(q: string): Promise<SearchResult>;
  /** Active categories (including ones an administrator added). */
  getCategories(): Promise<CategoryInfo[]>;
  admin: AdminApi;
  login(email: string, password: string): Promise<AuthResponse>;
  register(name: string, email: string, password: string): Promise<AuthResponse>;
  me(): Promise<User>;
  getListings(query?: ListingQuery): Promise<Paged<Listing>>;
  getListing(id: string): Promise<Listing | null>;
  createListing(data: CreateListingInput): Promise<Listing>;
  updateListing(id: string, data: UpdateListingInput): Promise<Listing>;
  deleteListing(id: string): Promise<boolean>;
  setListingStatus(id: string, status: ListingStatus): Promise<Listing>;
  getMyListings(userId: string): Promise<Listing[]>;
  getFavorites(userId: string): Promise<Listing[]>;
  toggleFavorite(userId: string, listingId: string): Promise<{ isFavorite: boolean }>;
  isFavorite(userId: string, listingId: string): Promise<boolean>;
  getProfile(userId: string): Promise<User | null>;
  updateProfile(userId: string, data: Partial<User>): Promise<User>;
  // Reviews
  getReviews(query: ReviewQuery): Promise<Paged<Review>>;
  getSellerReviews(sellerId: string): Promise<Review[]>;
  getMyReviewForListing(reviewerId: string, listingId: string): Promise<Review | null>;
  createReview(data: Omit<Review, 'id' | 'createdAt' | 'updatedAt'>): Promise<Review>;
  updateReview(id: string, data: Partial<Pick<Review, 'rating' | 'tags' | 'comment'>>): Promise<Review>;
  deleteReview(id: string): Promise<boolean>;
  getSellerProfile(sellerId: string): Promise<SellerProfile>;
}
