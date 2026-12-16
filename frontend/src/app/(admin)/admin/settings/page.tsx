'use client';

import { useState } from 'react';
import { AdminLayout } from '@/components/admin/admin-layout';
import { Administrators } from '@/components/admin/administrators';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/stores/auth-store';
import { useLogout, useChangePassword } from '@/hooks/use-auth';
import { toast } from 'sonner';
import Link from 'next/link';

export default function AdminSettingsPage() {
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();
  const changePassword = useChangePassword();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const firstName = user?.firstName || '';
  const lastName = user?.lastName || '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || 'Admin';
  const initials = ((firstName?.[0] || '') + (lastName?.[0] || '')) || 'A';
  const createdAt = user?.createdAt
    ? new Date(user.createdAt).toISOString().slice(0, 10)
    : '—';

  const handleChangePassword = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    changePassword.mutate(
      { currentPassword, newPassword },
      {
        onSuccess: () => {
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
        },
      }
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Setting</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/admin/overview" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <span className="text-gray-500">Setting</span>
          </p>
        </div>

        <Card padding={false}>
          <div className="flex gap-0">
            {/* Left column - Profile card */}
            <div className="w-[380px] shrink-0 p-6 border-r border-gray-100">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center text-xl font-bold text-white shrink-0 uppercase">
                  {initials}
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-850">{fullName}</h2>
                  <p className="text-sm text-gray-400">Administrator</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Account ID:</span>
                  <span className="text-sm text-gray-600">{user?.id ? user.id.slice(0, 8) : '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Created:</span>
                  <span className="text-sm text-gray-600">{createdAt}</span>
                </div>
              </div>

              <button
                onClick={() => logout.mutate()}
                disabled={logout.isPending}
                className="w-full py-2.5 rounded-lg border border-primary-200 text-sm font-medium text-primary-500 hover:bg-primary-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                {logout.isPending ? 'Signing out…' : 'Sign Out'}
              </button>
            </div>

            {/* Right column - Details */}
            <div className="flex-1 p-6 space-y-8">
              {/* Personal details */}
              <div>
                <h3 className="text-base font-semibold text-gray-850 mb-5">Personal details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Input label="First name" value={firstName} disabled />
                  <Input label="Last name" value={lastName} disabled />
                  <Input label="Email address" value={user?.email || ''} disabled />
                  <Input label="Phone Number" value={user?.phone || 'Not provided'} disabled />
                </div>
              </div>

              {/* Security */}
              <div>
                <h3 className="text-base font-semibold text-gray-850 mb-5">Security</h3>
                <div className="border border-gray-200 rounded-xl p-5 space-y-5">
                  <div>
                    <p className="text-sm font-medium text-gray-850">Password</p>
                    <p className="text-xs text-gray-400">Keep your account secure with a strong password</p>
                  </div>

                  <Input
                    label="Current Password"
                    type="password"
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="New Password"
                      type="password"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <Input
                      label="Confirm New Password"
                      type="password"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>

                  <button
                    onClick={handleChangePassword}
                    disabled={changePassword.isPending}
                    className="px-5 py-2.5 rounded-lg border border-primary-200 text-sm font-medium text-primary-500 hover:bg-primary-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {changePassword.isPending ? 'Changing…' : 'Change password'}
                  </button>
                </div>
              </div>

              <Administrators />
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
