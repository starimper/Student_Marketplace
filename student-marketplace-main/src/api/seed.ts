import { Listing, User } from './types';
import { addDays, almatyToday } from '../utils/pricing';

export const SEED_USERS: User[] = [];

export const DEMO_USER: User = {
  id: 'user_demo',
  name: 'Demo Student',
  email: 'demo.student@univ.edu',
  avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
  faculty: 'Software Engineering',
  year: 3,
  telegram: '@demo_student',
  emailVerified: true,
};

const today = almatyToday();
const seller = {
  id: DEMO_USER.id,
  name: DEMO_USER.name,
  avatarUrl: DEMO_USER.avatarUrl,
  faculty: DEMO_USER.faculty,
};

/**
 * Demo catalog for the GitHub Pages build. One listing per discount mode:
 * fixed, progressive and free-after, so reviewers can see every price state.
 */
export const SEED_LISTINGS: Listing[] = [
  {
    id: 'seed-calculus',
    title: 'Calculus: Early Transcendentals (9th edition)',
    description:
      'Hardcover textbook in good condition. A few highlighted chapters, no missing pages. Great for MATH 101 and 102.',
    price: 18000,
    category: 'textbooks',
    condition: 'good',
    images: [
      'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=800&auto=format&fit=crop&q=80',
    ],
    status: 'active',
    sellerId: seller.id,
    seller,
    contact: '@demo_student',
    createdAt: `${addDays(today, -6)}T10:00:00.000Z`,
    discount: {
      mode: 'FIXED',
      percent: 15,
      steps: [],
      freeAfterDays: null,
      startsOn: addDays(today, -2),
    },
  },
  {
    id: 'seed-ipad',
    title: 'iPad Air 4 64GB with Apple Pencil',
    description:
      'Space grey iPad Air with Apple Pencil (2nd gen). Battery is healthy, screen has a tempered glass protector. Charger included.',
    price: 145000,
    category: 'electronics',
    condition: 'like_new',
    images: [
      'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=800&auto=format&fit=crop&q=80',
    ],
    status: 'active',
    sellerId: seller.id,
    seller,
    contact: '@demo_student',
    createdAt: `${addDays(today, -8)}T14:30:00.000Z`,
    discount: {
      mode: 'SCHEDULE',
      percent: null,
      steps: [
        { dayOffset: 3, percent: 5 },
        { dayOffset: 6, percent: 10 },
        { dayOffset: 10, percent: 15 },
      ],
      freeAfterDays: 20,
      // The listing is 4 days old, so the 5% step is active today.
      startsOn: addDays(today, -4),
    },
  },
  {
    id: 'seed-lamp',
    title: 'IKEA desk lamp (white)',
    description:
      'Simple working desk lamp for a dorm room. Moving out, so it is free for another student. Pick up on campus.',
    price: 4500,
    category: 'dorm_home',
    condition: 'fair',
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=800&auto=format&fit=crop&q=80',
    ],
    status: 'active',
    sellerId: seller.id,
    seller,
    contact: '@demo_student',
    createdAt: `${addDays(today, -9)}T09:15:00.000Z`,
    discount: {
      mode: 'FREE_AFTER',
      percent: null,
      steps: [],
      freeAfterDays: 7,
      // Already past the free day: this listing is free right now.
      startsOn: addDays(today, -8),
    },
  },
];
