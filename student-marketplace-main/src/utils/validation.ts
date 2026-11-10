import type { DiscountPlan } from '../api/types';

export function isValidEmail(email: string): boolean {
  if (!email) return false;
  // Standard permissive email regex (no domain restriction as required)
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
}

export function validateLength(
  value: string,
  min: number,
  max: number
): { valid: boolean; error?: string } {
  const len = value.trim().length;
  if (len < min) {
    return { valid: false, error: `Must be at least ${min} characters` };
  }
  if (len > max) {
    return { valid: false, error: `Must be no more than ${max} characters` };
  }
  return { valid: true };
}

export interface ListingDraft {
  title: string;
  description: string;
  price: string;
  category: string;
  condition: string;
  contact: string;
}

export interface ListingDraftErrors {
  title?: string;
  description?: string;
  price?: string;
  category?: string;
  condition?: string;
  contact?: string;
}

/**
 * Pure listing validation shared by the form and the unit tests. Messages are
 * the same ones the form has always shown.
 */
export function validateListingDraft(draft: ListingDraft): ListingDraftErrors {
  const errors: ListingDraftErrors = {};

  const titleCheck = validateLength(draft.title, 3, 120);
  if (!titleCheck.valid) {
    errors.title = titleCheck.error || 'Title must be 3-80 characters';
  }

  if (draft.description.trim()) {
    const descCheck = validateLength(draft.description, 1, 2000);
    if (!descCheck.valid) {
      errors.description = descCheck.error || 'Description must be at most 2000 characters';
    }
  }

  const numPrice = Number(draft.price);
  if (draft.price === '' || isNaN(numPrice) || numPrice < 1) {
    errors.price = 'Please enter a price of 1 or higher';
  }

  if (!draft.category) {
    errors.category = 'Please select a category';
  }

  if (!draft.condition) {
    errors.condition = 'Please select an item condition';
  }

  if (!draft.contact.trim()) {
    errors.contact = 'Please provide a contact method (Telegram handle or email)';
  }

  return errors;
}

export const DISCOUNT_MAX_PERCENT = 90;
export const DISCOUNT_MAX_STEPS = 4;
export const DISCOUNT_MIN_DAY = 1;
export const DISCOUNT_MAX_DAY = 30;

export type DiscountFormMode = 'NONE' | 'FIXED' | 'SCHEDULE' | 'FREE_AFTER';

export interface DiscountStepDraft {
  dayOffset: string;
  percent: string;
}

export interface DiscountDraft {
  mode: DiscountFormMode;
  percent: string;
  steps: DiscountStepDraft[];
  /** Optional "free after N days" for FIXED and SCHEDULE discounts. */
  freeEnabled: boolean;
  freeAfterDays: string;
  /** Kept from the API so editing a listing does not restart its countdown. */
  startsOn?: string | null;
}

export interface DiscountDraftErrors {
  percent?: string;
  steps?: string;
  freeAfterDays?: string;
}

export function emptyDiscountDraft(): DiscountDraft {
  return {
    mode: 'NONE',
    percent: '',
    steps: [],
    freeEnabled: false,
    freeAfterDays: '7',
  };
}

/** Turns the stored rule sent by the API into the state of the form. */
export function discountDraftFromPlan(plan?: DiscountPlan | null): DiscountDraft {
  if (!plan || !plan.mode || plan.mode === 'NONE') {
    return emptyDiscountDraft();
  }
  const freeEnabled = plan.freeAfterDays != null;
  const draft: DiscountDraft = {
    mode: plan.mode,
    percent: plan.percent == null ? '' : String(plan.percent),
    steps:
      plan.mode === 'SCHEDULE'
        ? (plan.steps || []).map((step) => ({
            dayOffset: String(step.dayOffset),
            percent: String(step.percent),
          }))
        : [],
    freeEnabled,
    freeAfterDays: plan.freeAfterDays == null ? '7' : String(plan.freeAfterDays),
    startsOn: plan.startsOn || null,
  };
  if (plan.mode === 'FREE_AFTER') {
    draft.freeEnabled = true;
    draft.freeAfterDays = plan.freeAfterDays == null ? '7' : String(plan.freeAfterDays);
  }
  return draft;
}

/** Builds the request object the API expects. "NONE" clears an existing discount. */
export function planFromDiscountDraft(draft: DiscountDraft): DiscountPlan {
  if (draft.mode === 'NONE') {
    return { mode: 'NONE', percent: null, steps: [], freeAfterDays: null };
  }
  const freeAfterDays =
    draft.mode === 'FREE_AFTER' || draft.freeEnabled ? Number(draft.freeAfterDays) : null;
  return {
    mode: draft.mode,
    percent: draft.mode === 'FIXED' ? Number(draft.percent) : null,
    steps:
      draft.mode === 'SCHEDULE'
        ? draft.steps.map((step) => ({
            dayOffset: Number(step.dayOffset),
            percent: Number(step.percent),
          }))
        : [],
    freeAfterDays,
  };
}

/**
 * Pure discount validation shared by the form and the unit tests. Mirrors the
 * backend rules: whole percents 1-90, at most four increasing steps, and a free
 * day that comes after the last step.
 */
export function validateDiscountDraft(draft: DiscountDraft): DiscountDraftErrors {
  const errors: DiscountDraftErrors = {};
  if (draft.mode === 'NONE') {
    return errors;
  }

  if (draft.mode === 'FIXED') {
    const percent = Number(draft.percent);
    if (
      !draft.percent.trim() ||
      !Number.isInteger(percent) ||
      percent < 1 ||
      percent > DISCOUNT_MAX_PERCENT
    ) {
      errors.percent = `Enter a whole discount from 1 to ${DISCOUNT_MAX_PERCENT}%`;
    }
  }

  let lastStepDay = 0;
  if (draft.mode === 'SCHEDULE') {
    if (draft.steps.length === 0) {
      errors.steps = 'Add at least one discount step';
    } else if (draft.steps.length > DISCOUNT_MAX_STEPS) {
      errors.steps = `Use at most ${DISCOUNT_MAX_STEPS} discount steps`;
    } else {
      let previousDay = 0;
      let previousPercent = 0;
      for (const step of draft.steps) {
        const day = Number(step.dayOffset);
        const percent = Number(step.percent);
        if (
          !step.dayOffset.trim() ||
          !Number.isInteger(day) ||
          day < DISCOUNT_MIN_DAY ||
          day > DISCOUNT_MAX_DAY
        ) {
          errors.steps = `Step days must be whole numbers from ${DISCOUNT_MIN_DAY} to ${DISCOUNT_MAX_DAY}`;
          break;
        }
        if (day <= previousDay) {
          errors.steps = 'Step days must increase';
          break;
        }
        if (
          !step.percent.trim() ||
          !Number.isInteger(percent) ||
          percent < 1 ||
          percent > DISCOUNT_MAX_PERCENT
        ) {
          errors.steps = `Step percents must be whole numbers from 1 to ${DISCOUNT_MAX_PERCENT}`;
          break;
        }
        if (percent < previousPercent) {
          errors.steps = 'Step percents must not decrease';
          break;
        }
        previousDay = day;
        previousPercent = percent;
        lastStepDay = day;
      }
    }
  }

  if (draft.mode === 'FREE_AFTER' || draft.freeEnabled) {
    const days = Number(draft.freeAfterDays);
    if (
      !draft.freeAfterDays.trim() ||
      !Number.isInteger(days) ||
      days < DISCOUNT_MIN_DAY ||
      days > DISCOUNT_MAX_DAY
    ) {
      errors.freeAfterDays = `Free day must be a whole number from ${DISCOUNT_MIN_DAY} to ${DISCOUNT_MAX_DAY}`;
    } else if (draft.mode === 'SCHEDULE' && lastStepDay > 0 && days <= lastStepDay) {
      errors.freeAfterDays = 'The free day must come after the last step';
    }
  }

  return errors;
}

export function hasDiscountDraftErrors(errors: DiscountDraftErrors): boolean {
  return Object.keys(errors).length > 0;
}

/**
 * Resizes an image file if it exceeds maxDimension and converts it to a JPEG data URL.
 * Protects localStorage quota in mock mode.
 */
export async function resizeImageToDataUrl(
  file: File,
  maxDimension = 1024,
  quality = 0.8
): Promise<string> {
  return new Promise((resolve, reject) => {
    // Check file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      reject(new Error('Please upload JPG, PNG, or WebP images only.'));
      return;
    }

    // Check size limit (5MB)
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image file must be under 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Failed to process image canvas.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}
