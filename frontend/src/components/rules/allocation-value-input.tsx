'use client';

import { forwardRef, InputHTMLAttributes } from 'react';

/**
 * The amount or percentage a rule allocates, with its unit shown inside the
 * field.
 *
 * The unit used to live only in the method toggle above, so typing 30 while
 * "Fix Amount" happened to be selected quietly created a ₦30 rule instead of a
 * 30% one — and nothing downstream could tell the difference. The adornment
 * makes the active unit unmissable, and a percentage is capped at 100.
 */
export const AllocationValueInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { method: 'FIXED' | 'PERCENT'; error?: string }
>(({ method, error, className = '', ...props }, ref) => {
  const isPercent = method === 'PERCENT';

  return (
    <div className="space-y-1.5">
      <div className="relative">
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500">
          {isPercent ? '%' : '₦'}
        </span>
        <input
          ref={ref}
          type="number"
          inputMode="decimal"
          min={isPercent ? 1 : 1}
          max={isPercent ? 100 : undefined}
          step={isPercent ? 1 : 100}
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
});

AllocationValueInput.displayName = 'AllocationValueInput';
