'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { ChevronRight, Search, Eye } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useAdminStats, useAdminUsers } from '@/hooks/use-admin';
import { formatDate } from '@/lib/format';

export default function ManageUsersPage() {
  const [filter, setFilter] = useState<'all' | 'verified' | 'unverified'>('all');
  const [search, setSearch] = useState('');

  const { data: statsData } = useAdminStats();
  const { data: usersData } = useAdminUsers({ q: search || undefined });

  const verificationRate = statsData?.totalUsers > 0
    ? Math.round((statsData.verifiedUsers / statsData.totalUsers) * 100)
    : 0;

  const stats = [
    { label: 'Total Users', value: String(statsData?.totalUsers ?? 0), sub: 'Enrolled Employees' },
    { label: 'Verified Users', value: String(statsData?.verifiedUsers ?? 0), sub: `${verificationRate}% verification rate` },
    { label: 'Pending Verification', value: String(statsData?.unverifiedUsers ?? 0), sub: 'Pending compliance ID review' },
  ];

  const allUsers = usersData?.items || [];
  const employees = allUsers.filter((u: any) =>
    filter === 'all' ? true : filter === 'verified' ? u.emailVerified : !u.emailVerified
  );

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
                  <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} className="text-sm outline-none w-28 bg-transparent" />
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
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Date Joined</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">KYC Verification</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Salary Account</th>
                  <th className="text-center text-xs font-medium text-gray-500 px-3 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {employees.length > 0 ? employees.map((emp: any) => (
                  <tr key={emp.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-5 py-3">
                      <p className="text-sm font-medium text-gray-850">{emp.name}</p>
                      <p className="text-[11px] text-gray-400">{emp.email}</p>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-500">{formatDate(emp.createdAt)}</td>
                    <td className="px-3 py-3">
                      <p className={`text-xs font-medium ${emp.kycStatus === 'APPROVED' ? 'text-green-600' : 'text-amber-600'}`}>
                        {emp.kycStatus === 'APPROVED' ? 'Verified' : emp.kycStatus}
                      </p>
                      <p className="text-[11px] text-gray-400">{emp.emailVerified ? 'Email verified' : 'Email unverified'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="text-xs text-gray-600">{emp.hasSalaryAccount ? 'Provisioned' : 'Not provisioned'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <Link href={`/admin/users/${emp.id}`}>
                          <Eye className="w-4 h-4 text-gray-400" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                )) : (
                  <tr><td colSpan={5} className="px-5 py-12 text-center text-gray-500 text-sm">No users found</td></tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
            <span className="text-xs text-gray-400">Showing {employees.length} user{employees.length === 1 ? '' : 's'}</span>
          </div>
        </Card>
      </div>
    </AdminLayout>
  );
}
