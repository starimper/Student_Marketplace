import React from 'react';
import { Listing } from '../../api/types';
import { formatPrice } from '../../utils/format';
import { discountPercentOf, effectivePrice } from '../../utils/pricing';

interface PriceTagProps {
  listing: Listing;
  /** Visual size; the default fits a card badge. */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses: Record<NonNullable<PriceTagProps['size']>, string> = {
  sm: 'text-sm',
  md: 'text-base',
  lg: 'text-3xl',
};

/**
 * Effective price of a listing (after the time-based discount). When a discount
 * is active it also shows the crossed-out original price and the percentage.
 */
export const PriceTag: React.FC<PriceTagProps> = ({ listing, size = 'md', className = '' }) => {
  const finalPrice = effectivePrice(listing);
  const percent = Math.round(discountPercentOf(listing));
  const discounted = percent > 0;

  return (
    <span className={`inline-flex items-baseline gap-1.5 min-w-0 ${className}`}>
      <span
        className={`font-display font-bold tabular-nums ${sizeClasses[size]} ${
          discounted ? 'text-coral-600' : ''
        }`}
      >
        {formatPrice(finalPrice)}
      </span>
      {discounted && (
        <>
          <span className="text-[11px] sm:text-xs font-medium text-ink-400 line-through tabular-nums">
            {formatPrice(listing.price)}
          </span>
          {finalPrice > 0 && (
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wide text-coral-600">
              −{percent}%
            </span>
          )}
        </>
      )}
    </span>
  );
};
