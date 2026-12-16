'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { useChangePassword } from '@/hooks/use-auth';
import { toast } from 'sonner';

/**
 * Last-changed date and the form to change it.
 *
 * `passwordChangedAt` is null until the first change, which is the honest
 * answer for an account that still has its signup password.
 */
export function ChangePassword({ changedAt }: { changedAt?: string | null }) {
  const changePassword = useChangePassword();
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const lastUpdated = changedAt
    ? `Last changed ${new Date(changedAt).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })}`
    : 'Never changed since you signed up';

  const reset = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const submit = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Fill in all three password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('The new passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('Your new password must be at least 8 characters');
      return;
    }
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
        },
      },
    );
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-gray-850">Password</p>
          <p className="text-xs text-gray-400">{lastUpdated}</p>
        </div>
        <button
          onClick={() => {
            if (open) reset();
            setOpen(!open);
          }}
          className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer shrink-0"
        >
          {open ? 'Cancel' : 'Change password'}
        </button>
      </div>

      {open && (
        <div className="mt-5 space-y-4 border-t border-gray-100 pt-5">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter current password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Input
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <button
            onClick={submit}
            disabled={changePassword.isPending}
            className="px-4 py-2.5 rounded-lg bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {changePassword.isPending ? 'Updating…' : 'Update password'}
          </button>
        </div>
      )}
    </div>
  );
}
