'use client';

import { InputHTMLAttributes } from 'react';
import { groupThousands, sanitizeAmount } from '@/lib/money-input';

/**
 * The amount or percentage a rule allocates, with its unit shown inside the
 * field.
 *
 * The unit used to live only in the method toggle above, so typing 30 while
 * "Fix Amount" happened to be selected quietly created a ₦30 rule instead of a
 * 30% one — and nothing downstream could tell the difference. The adornment
 * makes the active unit unmissable.
 *
 * An amount is grouped in thousands as it is typed; a percentage never is,
 * since nobody writes 3,0%. Either way the value handed back is ungrouped.
 */
type AllocationValueInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> & {
  method: 'FIXED' | 'PERCENT';
  error?: string;
  value: string;
  onValueChange: (raw: string) => void;
};

export function AllocationValueInput({
  method,
  error,
  value,
  onValueChange,
  className = '',
  ...props
}: AllocationValueInputProps) {
  const isPercent = method === 'PERCENT';

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
          {isPercent ? '%' : '₦'}
        </span>
        <input
          type="text"
          inputMode="decimal"
          value={isPercent ? value : groupThousands(value)}
          onChange={(e) => onValueChange(sanitizeAmount(e.target.value))}
          placeholder={isPercent ? '30' : '50,000'}
          aria-label={isPercent ? 'Percentage of salary' : 'Fixed amount in naira'}
          className={`w-full h-11 pl-9 pr-24 rounded-lg border text-sm transition-colors bg-white
            ${error
              ? 'border-danger focus:border-danger focus:ring-1 focus:ring-danger'
              : 'border-gray-200 hover:border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20'
            } outline-none ${className}`}
          {...props}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400">
          {isPercent ? 'of each salary' : 'every salary'}
        </span>
      </div>
      {error && <p className="text-xs text-danger font-medium">{error}</p>}
    </div>
  );
}
