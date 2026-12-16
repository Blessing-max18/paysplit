'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminCreatePayIn } from '@/hooks/use-admin';
import { formatNaira } from '@/lib/format';
import { groupThousands, sanitizeAmount } from '@/lib/money-input';
import { Send, CheckCircle2, AlertTriangle } from 'lucide-react';

type PayInRecord = {
  id: string;
  status: 'REQUESTED' | 'CONFIRMED' | 'FAILED';
  amountKobo: number;
  note?: string | null;
  createdAt: string;
};

type Eligibility = {
  eligible: boolean;
  reason?: string | null;
  activeRules?: unknown[];
  recent?: PayInRecord[];
};

const STATUS_STYLES: Record<PayInRecord['status'], string> = {
  REQUESTED: 'text-amber-700 bg-amber-50 border-amber-200',
  CONFIRMED: 'text-green-700 bg-green-50 border-green-200',
  FAILED: 'text-red-700 bg-red-50 border-red-200',
};

/**
 * Drives a test salary pay-in for one user.
 *
 * The API credits it and runs the split before it answers, so a send comes back
 * CONFIRMED. The status of each one is still shown rather than assumed: a send
 * can fail, and pay-ins made before test salaries were simulated are still out
 * there waiting on a provider that will never confirm them.
 */
export function SendTestSalary({ userId, payIn }: { userId: string; payIn?: Eligibility }) {
  const createPayIn = useAdminCreatePayIn();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('500000');

  // The pay-in and the split are done when the call returns, and the mutation
  // invalidates for those. The payouts they trigger are not: a transfer sits at
  // PENDING until the provider answers or the reconcile job picks it up, so keep
  // refreshing for a few minutes to show where each one ended up.
  useEffect(() => {
    if (!createPayIn.isSuccess) return;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: ['admin'] });
      if (Date.now() - startedAt > 3 * 60_000) clearInterval(timer);
    }, 10_000);
    return () => clearInterval(timer);
  }, [createPayIn.isSuccess, queryClient]);

  const naira = Number(amount.replace(/[^0-9.]/g, ''));
  const amountKobo = Math.round(naira * 100);
  const activeRuleCount = payIn?.activeRules?.length ?? 0;
  const recent = payIn?.recent ?? [];

  const eligible = payIn?.eligible ?? false;
  const amountValid = Number.isFinite(amountKobo) && amountKobo >= 100;
  const canSend = eligible && amountValid && !createPayIn.isPending;

  const handleSend = () => {
    if (!canSend) return;
    createPayIn.mutate({ userId, amountKobo });
  };

  return (
    <div className="border border-gray-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-1">
        <h3 className="text-base font-semibold text-gray-850">Send Test Salary</h3>
        <span className="text-[11px] font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
          Test
        </span>
      </div>
      <p className="text-xs text-gray-400 mb-4">
        Simulates a salary landing in this user&apos;s account so their split rules run.
      </p>

      {!eligible ? (
        <div className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-700">
            {payIn?.reason || 'This user cannot receive a test salary yet.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="test-salary-amount" className="block text-[13px] font-medium text-gray-700 mb-1.5">
                Amount (₦)
              </label>
              <input
                id="test-salary-amount"
                type="text"
                inputMode="decimal"
                value={groupThousands(amount)}
                onChange={(e) => setAmount(sanitizeAmount(e.target.value))}
                placeholder="500,000"
                className="w-full h-11 px-3.5 rounded-lg border border-gray-200 text-sm font-mono bg-white hover:border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all"
              />
            </div>
            <button
              type="button"
              onClick={handleSend}
              disabled={!canSend}
              className="h-11 px-4 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shrink-0"
            >
              <Send className="w-4 h-4" />
              {createPayIn.isPending ? 'Sending…' : 'Send'}
            </button>
          </div>

          {!amountValid && amount.trim() !== '' && (
            <p className="text-xs text-red-500 mt-1.5">Enter at least ₦1.</p>
          )}

          <p className="text-xs text-gray-400 mt-3">
            {activeRuleCount > 0
              ? `${activeRuleCount} active rule${activeRuleCount === 1 ? '' : 's'} will run on arrival.`
              : 'This user has no active split rules, so the money will stay in their salary account.'}
          </p>

          {createPayIn.isSuccess && (
            <div className="flex items-start gap-2 rounded-lg bg-green-50 border border-green-200 p-3 mt-3">
              <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0 mt-0.5" />
              <p className="text-xs text-green-700">
                {formatNaira(amountKobo)} credited and the split has run. Simulated money, no real
                funds moved — the payouts to recipients below are real requests to the provider.
              </p>
            </div>
          )}
        </>
      )}

      {/* What actually became of the salaries sent here. Without this, a pay-in
          that never confirmed was invisible — which is how every one of them
          silently failing went unnoticed. */}
      {recent.length > 0 && (
        <div className="border-t border-gray-100 mt-4 pt-4">
          <p className="text-[13px] font-medium text-gray-700 mb-2">Test salaries sent</p>
          <ul className="space-y-2">
            {recent.map((payIn) => (
              <li key={payIn.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-850 font-mono">
                    {formatNaira(Number(payIn.amountKobo))}
                  </p>
                  {payIn.note && <p className="text-[11px] text-gray-400">{payIn.note}</p>}
                </div>
                <span
                  className={`shrink-0 inline-flex px-2 py-0.5 rounded text-[11px] font-medium border ${STATUS_STYLES[payIn.status]}`}
                >
                  {payIn.status === 'REQUESTED' ? 'Awaiting provider' : payIn.status}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
