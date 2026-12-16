'use client';

import { useState } from 'react';
import { useUpdateProfile } from '@/hooks/use-auth';
import type { User } from '@/types/api';

type Prefs = User['emailNotifications'];

/**
 * Which PaySplit emails the person wants.
 *
 * These are the three the server actually gates on. Account and security mail
 * — the welcome, verification results, a new sign-in — has no switch, because
 * an alert about someone reaching your account is worth nothing if it can be
 * turned off. There is no push or SMS channel, so neither is offered.
 */
const CHANNELS: { key: keyof Prefs; title: string; description: string }[] = [
  {
    key: 'salary',
    title: 'Salary arrivals',
    description: 'When a salary lands and when your salary account is ready.',
  },
  {
    key: 'splits',
    title: 'Split results',
    description: 'When your rules have run, with what went where.',
  },
  {
    key: 'transfers',
    title: 'Payouts to recipients',
    description: 'When a transfer to a recipient succeeds or fails.',
  },
];

export function EmailNotifications({ prefs }: { prefs?: Prefs }) {
  const updateProfile = useUpdateProfile();

  /**
   * Only the switches being saved are held locally. Everything else is read
   * from the server's answer, so a refused save shows the truth again rather
   * than leaving a switch that lies about what will be sent.
   */
  const [saving, setSaving] = useState<Partial<Prefs>>({});
  const shown = prefs ? { ...prefs, ...saving } : undefined;

  const toggle = (key: keyof Prefs) => {
    if (!shown) return;
    const next = { ...shown, [key]: !shown[key] };
    setSaving((current) => ({ ...current, [key]: next[key] }));
    updateProfile.mutate(
      { emailNotifications: next },
      {
        onSettled: () =>
          setSaving((current) => {
            const rest = { ...current };
            delete rest[key];
            return rest;
          }),
      },
    );
  };

  return (
    <div>
      <h3 className="text-base font-semibold text-gray-850">Email notifications</h3>
      <p className="text-xs text-gray-400 mt-0.5 mb-4">
        Everything still appears in your notifications here; this only controls email.
      </p>

      <div className="divide-y divide-gray-100">
        {CHANNELS.map(({ key, title, description }) => (
          <div key={key} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-850">{title}</p>
              <p className="text-xs text-gray-400">{description}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={shown?.[key] ?? true}
                disabled={!shown || updateProfile.isPending}
                onChange={() => toggle(key)}
                aria-label={title}
              />
              <div className="w-10 h-[22px] bg-gray-200 rounded-full peer peer-checked:bg-primary-400 peer-disabled:opacity-60 after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px] after:shadow-sm" />
            </label>
          </div>
        ))}
      </div>

      <p className="text-xs text-gray-400 mt-4 pt-3 border-t border-gray-100">
        Account and security emails — verification, and alerts about new sign-ins — are always
        sent and cannot be switched off.
      </p>
    </div>
  );
}
