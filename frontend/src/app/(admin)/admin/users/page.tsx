'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { ChevronRight, ChevronLeft, Search, Eye } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

const stats = [
  { label: 'Total Users', value: '8', sub: 'Enrolled Employees' },
  { label: 'Verified Users', value: '5', sub: '6% verification rate' },
  { label: 'Pending Verification', value: '1', sub: 'Pending compliance ID review' },
];

const employees = Array(7).fill({
  name: 'Samuel Osie',
  email: 'samuelosie@cc',
  country: 'Nigeria',
  dateJoined: 'Nov 21, 2025 | 12:00PM',
  kycVerification: 'Verified',
  kycSub: 'BVN + Biometrics ID',
  salaryAccount: 'Providus Bank / PaySplit',
  salaryAccountSub: '******6373 NGN',
  totalPaid: '₦2,850,000',
  payDate: '28th',
  salaryAmount: '₦250,000',
});

export default function ManageUsersPage() {
  const [filter, setFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [page, setPage] = useState(1);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Users</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/admin/overview" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <span className="text-gray-500">Manage Users</span>
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500">{stat.label}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
              <p className="text-3xl font-bold text-gray-850 font-mono">{stat.value}</p>
              <span className="text-xs text-gray-400 mt-1">{stat.sub}</span>
            </div>
          ))}
        </div>

        {/* Employee Table */}
        <Card padding={false}>
          <div className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-850">All Employee</h2>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
                </div>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                  {(['all', 'verified', 'unverified'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-4 py-2 font-medium cursor-pointer transition-colors capitalize ${
                        filter === f ? 'bg-gray-100 text-gray-850' : 'text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {f === 'all' ? 'All' : f === 'verified' ? 'Verified' : 'Unverified'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-5 py-3">Employee</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Country</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Date Joined</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">KYC Verification</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Salary Account</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Total Amount paid</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Pay date</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Salary Amount</th>
                  <th className="text-center text-xs font-medium text-gray-500 px-3 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((emp, i) => (
                  <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-5 py-3">
                      <p className="text-sm font-medium text-gray-850">{emp.name}</p>
                      <p className="text-[11px] text-gray-400">{emp.email}</p>
                    </td>
                    <td className="px-3 py-3 text-sm text-gray-600">{emp.country}</td>
                    <td className="px-3 py-3 text-xs text-gray-500">{emp.dateJoined}</td>
                    <td className="px-3 py-3">
                      <p className="text-xs font-medium text-green-600">{emp.kycVerification}</p>
                      <p className="text-[11px] text-gray-400">{emp.kycSub}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs text-gray-600">{emp.salaryAccount}</p>
                      <p className="text-[11px] text-gray-400">{emp.salaryAccountSub}</p>
                    </td>
                    <td className="px-3 py-3 text-sm font-medium text-gray-850 font-mono">{emp.totalPaid}</td>
                    <td className="px-3 py-3 text-sm text-gray-600">{emp.payDate}</td>
                    <td className="px-3 py-3 text-sm font-medium text-gray-850 font-mono">{emp.salaryAmount}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {i === 0 ? (
                          <span className="text-xs text-green-600 font-medium">Paid</span>
                        ) : (
                          <button className="px-3 py-1.5 rounded-lg bg-primary-500 text-xs font-medium text-white hover:bg-primary-600 cursor-pointer">
                            Pay salary
                          </button>
                        )}
                        <Link href={`/admin/users/${i + 1}`}>
                          <Eye className="w-4 h-4 text-gray-400" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
            <span className="text-xs text-gray-400">Showing 10 of 2,045 activity entries</span>
            <div className="flex items-center gap-1">
              <button className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
              {[1, 2, 3, 4, 5].map((p) => (
                <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium cursor-pointer ${page === p ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-50'}`}>{p}</button>
              ))}
              <span className="text-gray-400 px-1">...</span>
              <button className="w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium text-gray-600 hover:bg-gray-50 cursor-pointer">10</button>
              <button className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 cursor-pointer"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
