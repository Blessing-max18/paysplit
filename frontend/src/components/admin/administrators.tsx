'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useAdmins, useGrantAdmin, useRevokeAdmin } from '@/hooks/use-admin';
import { useAuthStore } from '@/stores/auth-store';
import { formatDate } from '@/lib/format';
import { UserPlus, Trash2 } from 'lucide-react';

/**
 * Grants and removes administrator access.
 *
 * This is how every administrator after the first is added: the person signs
 * up as a normal user, then someone already in promotes them by email. The
 * server refuses to remove the last administrator, or your own access.
 */
export function Administrators() {
  const me = useAuthStore((s) => s.user);
  const { data: admins, isLoading } = useAdmins();
  const grant = useGrantAdmin();
  const revoke = useRevokeAdmin();
  const [email, setEmail] = useState('');

  const handleGrant = () => {
    const value = email.trim();
    if (!value) return;
    grant.mutate(value, { onSuccess: () => setEmail('') });
  };

  return (
    <div>
      <h3 className="text-base font-semibold text-gray-850 mb-5">Administrators</h3>

      <div className="border border-gray-200 rounded-xl p-5 space-y-5">
        <div>
          <p className="text-sm font-medium text-gray-850">Grant access</p>
          <p className="text-xs text-gray-400">
            The person signs up as a normal user first, then you grant them access by email.
            An administrator cannot receive a salary, so this retires their own salary account.
          </p>
        </div>

        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              label="Email address"
              type="email"
              placeholder="colleague@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleGrant();
                }
              }}
            />
          </div>
          <button
            type="button"
            onClick={handleGrant}
            disabled={grant.isPending || !email.trim()}
            className="h-11 px-4 rounded-lg bg-primary-500 hover:bg-primary-600 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            {grant.isPending ? 'Granting…' : 'Grant'}
          </button>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <p className="text-sm font-medium text-gray-850 mb-3">
            {isLoading ? 'Loading…' : `${admins?.length ?? 0} with access`}
          </p>
          <ul className="divide-y divide-gray-100">
            {(admins ?? []).map((admin) => (
              <li key={admin.id} className="flex items-center justify-between py-2.5">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-850 truncate">
                    {admin.name}
                    {admin.id === me?.id && (
                      <span className="ml-2 text-[11px] font-medium text-gray-500 bg-gray-100 rounded px-1.5 py-0.5">
                        You
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-gray-400 truncate">{admin.email}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs text-gray-400">{formatDate(admin.createdAt)}</span>
                  {admin.id !== me?.id && (
                    <button
                      type="button"
                      onClick={() => revoke.mutate(admin.id)}
                      disabled={revoke.isPending}
                      title={`Remove administrator access from ${admin.email}`}
                      className="text-red-400 hover:text-red-600 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
