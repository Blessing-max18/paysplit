'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

export default function AdminSettingsPage() {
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
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center text-xl font-bold text-white shrink-0">
                  MV
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-850">Marcus Vance</h2>
                  <p className="text-sm text-gray-400">Super Admin</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Account ID:</span>
                  <span className="text-sm text-gray-600">marcusvance@paysplit</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-400">Created:</span>
                  <span className="text-sm text-gray-600">2025-01-15</span>
                </div>
              </div>

              <button className="w-full py-2.5 rounded-lg border border-primary-200 text-sm font-medium text-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
                Sign Out
              </button>
            </div>

            {/* Right column - Details */}
            <div className="flex-1 p-6 space-y-8">
              {/* Personal details */}
              <div>
                <h3 className="text-base font-semibold text-gray-850 mb-5">Personal details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <Input label="First name" value="Paul" disabled />
                  <Input label="Last name" value="clarke" disabled />
                  <Input label="Email address" value="paulclarke@gmail.com" disabled />
                  <div>
                    <label className="block text-[13px] font-medium text-gray-700 mb-1.5">Phone Number</label>
                    <div className="flex gap-2">
                      <div className="flex items-center gap-1 px-3 h-11 rounded-lg border border-gray-200 bg-white text-sm text-gray-600 shrink-0">
                        +1
                        <svg className="w-3 h-3 text-gray-400" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3 4.5l3 3 3-3" /></svg>
                      </div>
                      <input type="tel" value="345 567 4567" disabled className="flex-1 h-11 px-3.5 rounded-lg border border-gray-200 text-sm bg-white text-gray-600" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Security */}
              <div>
                <h3 className="text-base font-semibold text-gray-850 mb-5">Security</h3>
                <div className="border border-gray-200 rounded-xl p-5 space-y-5">
                  <div>
                    <p className="text-sm font-medium text-gray-850">Password</p>
                    <p className="text-xs text-gray-400">Last updated 24.04.2024</p>
                  </div>

                  <Input label="Current Password" type="password" placeholder="Enter current password" />
                  <div className="grid grid-cols-2 gap-4">
                    <Input label="New Password" type="password" placeholder="Enter new password" />
                    <Input label="Confirm New Password" type="password" placeholder="Re-enter new password" />
                  </div>

                  <button className="px-5 py-2.5 rounded-lg border border-primary-200 text-sm font-medium text-primary-500 hover:bg-primary-50 transition-colors cursor-pointer">
                    Change password
                  </button>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
