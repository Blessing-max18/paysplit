'use client';

import { InputHTMLAttributes } from 'react';
import { Input } from './input';
import { groupThousands, sanitizeAmount } from '@/lib/money-input';

type MoneyInputProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> & {
  label?: string;
  error?: string;
  hint?: string;
  /** The amount in naira, ungrouped, as the form holds it. '' when empty. */
  value: string;
  onValueChange: (raw: string) => void;
};

/**
 * A naira field that shows thousands separators as it is typed.
 *
 * It is `type="text"`, because a number input refuses to display a comma. The
 * value handed back is always ungrouped, so callers can keep doing arithmetic
 * on it.
 */
export function MoneyInput({ value, onValueChange, ...props }: MoneyInputProps) {
  return (
    <Input
      {...props}
      type="text"
      inputMode="decimal"
      value={groupThousands(value)}
      onChange={(e) => onValueChange(sanitizeAmount(e.target.value))}
    />
  );
}
