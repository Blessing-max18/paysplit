'use client';

import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAdminCreatePayIn } from '@/hooks/use-admin';
import { formatNaira } from '@/lib/format';
import { Send, CheckCircle2, AlertTriangle } from 'lucide-react';

type Eligibility = {
  eligible: boolean;
  reason?: string | null;
  activeRules?: unknown[];
};

/**
 * Drives a test salary pay-in for one user.
 *
 * The provider confirms asynchronously: the API answers REQUESTED, then a
 * background job polls the gateway and the split runs once it is CONFIRMED.
 * So this reports what was accepted, not what has settled.
 */
export function SendTestSalary({ userId, payIn }: { userId: string; payIn?: Eligibility }) {
  const createPayIn = useAdminCreatePayIn();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('500000');

  // The pay-in is only REQUESTED when the call returns; a background job confirms
  // it with the provider and the split runs after that. Without this the page
  // would sit on pre-send data and look as though nothing happened.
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
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500000"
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
                {formatNaira(amountKobo)} sent. The provider confirms it in the background — this page
                updates once it clears, usually within a minute or two.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
