/**
 * Helpers for money fields people type into.
 *
 * A field shows `1,000,000` while the value handed to the form stays `1000000`.
 * Keeping those two apart matters: `parseFloat('1,000,000')` is 1, so a
 * grouped string reaching the submit handler would quietly create a ₦1 rule.
 */

/**
 * Keeps only what a naira amount can contain: digits, and at most one decimal
 * point with at most two places after it. Anything else the person typed or
 * pasted — commas, spaces, ₦, letters — is dropped.
 */
export function sanitizeAmount(input: string): string {
  const cleaned = input.replace(/[^\d.]/g, '');
  const [whole, ...rest] = cleaned.split('.');
  if (rest.length === 0) return whole;
  return `${whole}.${rest.join('').slice(0, 2)}`;
}

/** Groups the whole part in thousands: `1000000` becomes `1,000,000`. */
export function groupThousands(raw: string): string {
  if (raw === '') return '';
  const [whole, fraction] = raw.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}
