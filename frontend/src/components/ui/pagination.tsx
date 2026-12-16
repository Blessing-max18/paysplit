'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * A table footer that reports what is actually on screen.
 *
 * `total` is how many rows exist in all, `shown` how many this page holds.
 * With one page's worth or fewer there is nothing to page through, so the
 * controls are left out rather than rendered as dead buttons.
 */
export function Pagination({
  page,
  pageSize,
  total,
  shown,
  onPageChange,
  noun = 'entries',
}: {
  page: number;
  pageSize: number;
  total: number;
  shown: number;
  onPageChange?: (page: number) => void;
  noun?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = (page - 1) * pageSize + shown;

  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
      <span className="text-xs text-gray-400">
        {total === 0
          ? `No ${noun}`
          : `Showing ${first}–${last} of ${total.toLocaleString()} ${noun}`}
      </span>

      {pageCount > 1 && onPageChange && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {pageWindow(page, pageCount).map((entry, i) =>
            entry === null ? (
              <span key={`gap-${i}`} className="text-gray-400 px-1">…</span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === page ? 'page' : undefined}
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium cursor-pointer ${
                  entry === page ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {entry}
              </button>
            ),
          )}

          <button
            type="button"
            aria-label="Next page"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

/** Up to seven slots: the ends, the neighbours of the current page, and gaps. */
function pageWindow(page: number, pageCount: number): (number | null)[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }

  const pages = new Set([1, pageCount, page, page - 1, page + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= pageCount).sort((a, b) => a - b);

  const slots: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) slots.push(null);
    slots.push(p);
  });
  return slots;
}
