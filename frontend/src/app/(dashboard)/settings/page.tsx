'use client';

import { useAuthStore } from '@/stores/auth-store';
import { useWallets } from '@/hooks/use-wallets';
import { useSalaryAccount } from '@/hooks/use-salary-account';
import { useRules } from '@/hooks/use-rules';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Copy, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';
import { formatNaira } from '@/lib/format';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { data: wallets } = useWallets();
  const { data: salaryAccount } = useSalaryAccount();
  const { data: rules } = useRules();
  const [notifTab, setNotifTab] = useState<'push' | 'sms' | 'email'>('push');

  const kycApproved = user?.kycStatus === 'APPROVED';
  const setupComplete = !!salaryAccount && (rules?.length ?? 0) > 0;

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || '—';
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : '—';

  const copyText = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success('Copied');
  };

  const walletColors = [
    'bg-gradient-to-r from-blue-50 to-blue-100/50',
    'bg-gradient-to-r from-orange-50 to-red-50',
    'bg-gradient-to-r from-purple-50 to-violet-50',
  ];

  const walletIconColors = ['bg-blue-500', 'bg-orange-500', 'bg-purple-500'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Profile & Setting</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
          {' / '}
          <span className="text-gray-500">Profile & Setting</span>
        </p>
      </div>

      <div className="flex gap-6">
        {/* Left Column */}
        <div className="w-[380px] shrink-0 space-y-5">
          {/* Profile Card */}
          <Card>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center text-xl font-bold text-white shrink-0 ring-2 ring-white shadow">
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-850">
                  {fullName}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 mt-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                    user?.kycStatus === 'APPROVED'
                      ? 'bg-green-50 text-green-600'
                      : 'bg-amber-50 text-amber-600'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      user?.kycStatus === 'APPROVED' ? 'bg-green-500' : 'bg-amber-500'
                    }`}
                  />
                  {user?.kycStatus === 'APPROVED' ? 'Verified' : 'Unverified'}
                </span>
              </div>
            </div>

            {!kycApproved && (
              <Link
                href="/kyc"
                className="flex items-center justify-between gap-3 mb-5 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 hover:bg-amber-50 transition-colors"
              >
                <span>
                  <span className="block text-sm font-medium text-gray-850">Finish verification</span>
                  <span className="block text-xs text-gray-500">Complete KYC to unlock all features</span>
                </span>
                <ChevronRight className="w-4 h-4 text-amber-600 shrink-0" />
              </Link>
            )}

            {kycApproved && !setupComplete && (
              <Link
                href="/setup"
                className="flex items-center justify-between gap-3 mb-5 rounded-xl border border-primary-200 bg-primary-50/60 px-4 py-3 hover:bg-primary-50 transition-colors"
              >
                <span>
                  <span className="block text-sm font-medium text-gray-850">Continue setup</span>
                  <span className="block text-xs text-gray-500">Finish configuring your salary partitions</span>
                </span>
                <ChevronRight className="w-4 h-4 text-primary-600 shrink-0" />
              </Link>
            )}

            <div className="space-y-3 mb-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Account ID:</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-850 font-mono">{user?.id?.slice(0, 8).toUpperCase() || '—'}</span>
                  {user?.id && (
                    <button onClick={() => copyText(user.id)} className="cursor-pointer hover:bg-gray-100 p-1 rounded">
                      <Copy className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Member since:</span>
                <span className="text-sm font-medium text-gray-850">{memberSince}</span>
              </div>
            </div>

            <button className="w-full py-2.5 rounded-lg border border-primary-200 text-sm font-medium text-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
              Change profile photo
            </button>
          </Card>

          {/* Account Details */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-4">Account Details</h3>
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-gray-400">Account Number:</p>
                  {salaryAccount?.accountNumber && (
                    <button onClick={() => copyText(salaryAccount.accountNumber)} className="cursor-pointer hover:bg-gray-100 p-1 rounded">
                      <Copy className="w-3.5 h-3.5 text-gray-400" />
                    </button>
                  )}
                </div>
                <p className="text-3xl font-bold text-gray-850 font-mono mt-1">{salaryAccount?.accountNumber || 'Not provisioned'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Account Name:</p>
                <p className="text-sm font-semibold text-gray-850">{fullName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Bank Name:</p>
                <p className="text-sm font-semibold text-gray-850">{salaryAccount?.bankName || 'Not provisioned'}</p>
              </div>
            </div>
          </Card>

          {/* Wallets */}
          <div>
            <h3 className="text-base font-semibold text-gray-850 mb-3 px-1">Wallets</h3>
            <div className="space-y-2.5">
              {(wallets && wallets.length > 0) && wallets.map((wallet, i) => (
                <Link
                  key={wallet.id}
                  href={`/wallets/${wallet.id}`}
                  className={`flex items-center gap-3 p-3.5 rounded-xl ${walletColors[i % walletColors.length]} hover:shadow-sm transition-all`}
                >
                  <div className={`w-10 h-10 ${walletIconColors[i % walletIconColors.length]} rounded-xl flex items-center justify-center`}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
                      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
                      <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-850">{wallet.name}</p>
                    <p className="text-xs text-gray-500">{wallet.category}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-gray-850 font-mono">{formatNaira(wallet.balanceKobo)}</span>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                </Link>
              ))}
              {(!wallets || wallets.length === 0) && (
                <Link href="/wallets/new" className="block p-4 rounded-xl border border-dashed border-gray-200 text-center text-sm text-gray-500 hover:border-primary-300 hover:text-primary-600 transition-colors">
                  No wallets yet — create your first wallet
                </Link>
              )}
            </div>
          </div>

          {/* Help */}
          <Card className="bg-gray-50 border-0">
            <h3 className="text-base font-semibold text-gray-850 mb-2">Here to help</h3>
            <p className="text-sm text-gray-500 mb-3">
              Questions about your account? Our support team is available around the clock.
            </p>
            <Link href="#" className="text-sm font-medium text-primary-500 hover:text-primary-600 flex items-center gap-1">
              Contact support <span>→</span>
            </Link>
          </Card>
        </div>

        {/* Right Column */}
        <div className="flex-1 space-y-6">
          {/* Personal Details */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-5">Personal details</h3>
            <div className="grid grid-cols-2 gap-4">
              <Input label="First name" value={user?.firstName || ''} disabled />
              <Input label="Last name" value={user?.lastName || ''} disabled />
              <Input label="Email address" value={user?.email || ''} disabled />
              <Input label="Phone Number" value={user?.phone || 'Not set'} disabled />
            </div>
          </Card>

          {/* Salary Income Source */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-5">Salary Income Source</h3>
            <div className="space-y-4">
              <Input
                label="Expected Payday Day of Month"
                value={user?.salaryDay ? `${user.salaryDay}${user.salaryDay === 1 ? 'st' : user.salaryDay === 2 ? 'nd' : user.salaryDay === 3 ? 'rd' : 'th'} of each month` : 'Not set'}
                disabled
              />
              <Input label="Country" value={user?.country || 'Not set'} disabled />
            </div>
          </Card>

          {/* Notifications */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-4">Notifications</h3>
            <div className="flex gap-1 mb-5">
              {([['push', 'Push Notifications'], ['sms', 'SMS Alerts'], ['email', 'Email Notifications']] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setNotifTab(key as typeof notifTab)}
                  className={`px-4 py-2 text-sm font-medium cursor-pointer transition-colors ${
                    notifTab === key
                      ? 'text-primary-500 border-b-2 border-primary-500'
                      : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="space-y-1">
              {[
                'Lorem Ipsum is simply dummy text of the printing',
                'Lorem Ipsum is simply dummy text of the printing',
                'Lorem Ipsum is simply dummy text of the printing',
                'Lorem Ipsum is simply dummy text of the printing',
              ].map((text, i) => (
                <div key={i} className="flex items-center justify-between py-3">
                  <p className="text-sm text-gray-600">{text}</p>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" defaultChecked={i < 3} className="sr-only peer" />
                    <div className="w-10 h-[22px] bg-gray-200 rounded-full peer peer-checked:bg-primary-400 after:content-[''] after:absolute after:top-[3px] after:left-[3px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-[18px] after:shadow-sm" />
                  </label>
                </div>
              ))}
            </div>
          </Card>

          {/* Security */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-4">Security</h3>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-850">Password</p>
                <p className="text-xs text-gray-400">Last updated 24.04.2024</p>
              </div>
              <button
                onClick={() => toast.info('Password change dialog coming soon')}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Change password
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
