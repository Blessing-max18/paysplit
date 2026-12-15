'use client';

import { useAuthStore } from '@/stores/auth-store';
import { useWallets } from '@/hooks/use-wallets';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { useState } from 'react';
import { Copy, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { formatNaira } from '@/lib/format';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const { data: wallets } = useWallets();
  const [copied, setCopied] = useState(false);
  const [notifTab, setNotifTab] = useState<'push' | 'sms' | 'email'>('push');

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
                  {user?.firstName || 'Paul'} {user?.lastName || 'Clarke'}
                </h2>
                <p className="text-sm text-gray-400">Tier 2</p>
              </div>
            </div>

            <div className="space-y-3 mb-5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Account ID:</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-850">USER0842196</span>
                  <button onClick={() => copyText('USER0842196')} className="cursor-pointer hover:bg-gray-100 p-1 rounded">
                    <Copy className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400">Member since:</span>
                <span className="text-sm font-medium text-gray-850">January 2024</span>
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
                  <button onClick={() => copyText('1029384756')} className="cursor-pointer hover:bg-gray-100 p-1 rounded">
                    <Copy className="w-3.5 h-3.5 text-gray-400" />
                  </button>
                </div>
                <p className="text-3xl font-bold text-gray-850 font-mono mt-1">1029384756</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Account Name:</p>
                <p className="text-sm font-semibold text-gray-850">{user?.firstName || 'Paul'} {user?.lastName || 'Clarke'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Bank Name:</p>
                <p className="text-sm font-semibold text-gray-850">Providus Bank / PaySplit</p>
              </div>
            </div>
          </Card>

          {/* Wallets */}
          <div>
            <h3 className="text-base font-semibold text-gray-850 mb-3 px-1">Wallets</h3>
            <div className="space-y-2.5">
              {(wallets || [
                { id: '1', name: 'Dec Trip Fund', category: 'Vacation', balanceKobo: 22000000 },
                { id: '2', name: 'Emergency Buffer', category: 'Emergency', balanceKobo: 22000000 },
                { id: '3', name: 'Wealth Pocket', category: 'Investment', balanceKobo: 22000000 },
              ]).map((wallet, i) => (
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
              <Input label="First name" value={user?.firstName || 'Paul'} disabled />
              <Input label="Last name" value={user?.lastName || 'clarke'} disabled />
              <Input label="Email address" value={user?.email || 'paulclarke@gmail.com'} disabled />
              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Phone Number</label>
                <div className="flex gap-2">
                  <div className="flex items-center gap-1 px-3 h-11 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 shrink-0">
                    +1
                    <svg className="w-3 h-3 text-gray-400" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 4.5l3 3 3-3" /></svg>
                  </div>
                  <input
                    type="tel"
                    value="345 567 4567"
                    disabled
                    className="flex-1 h-11 px-3.5 rounded-lg border border-gray-200 text-sm bg-white text-gray-600"
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Salary Income Source */}
          <Card>
            <h3 className="text-base font-semibold text-gray-850 mb-5">Salary Income Source</h3>
            <div className="space-y-4">
              <Input label="Employer" value="Talent Nation" disabled />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Monthly Salary Amount</label>
                  <div className="flex gap-2">
                    <div className="flex items-center gap-1 px-3 h-11 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 shrink-0">
                      NGN
                      <svg className="w-3 h-3 text-gray-400" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 4.5l3 3 3-3" /></svg>
                    </div>
                    <input
                      type="text"
                      value="₦850,000"
                      disabled
                      className="flex-1 h-11 px-3.5 rounded-lg border border-gray-200 text-sm bg-white text-gray-600"
                    />
                  </div>
                </div>
                <Select
                  label="Expected Payday Day of Month"
                  options={Array.from({ length: 31 }, (_, i) => ({
                    value: String(i + 1),
                    label: `${i + 1}${i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'}`,
                  }))}
                  defaultValue="28"
                  disabled
                />
              </div>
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
