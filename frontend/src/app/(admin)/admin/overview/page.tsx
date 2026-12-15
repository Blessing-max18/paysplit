'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { ChevronRight, Search, Eye, ArrowDownLeft } from 'lucide-react';
import Link from 'next/link';
import { useAdminStats, useAdminUsers, useAdminSalaryPayments } from '@/hooks/use-admin';
import { useAuthStore } from '@/stores/auth-store';
import { formatNaira, formatDate } from '@/lib/format';

export default function AdminOverviewPage() {
  const { user } = useAuthStore();
  const { data: stats } = useAdminStats();
  const { data: usersData } = useAdminUsers();
  const { data: paymentsData } = useAdminSalaryPayments();

  const recentUsers = usersData?.items?.slice(0, 7) || [];
  const recentPayments = paymentsData?.items?.slice(0, 7) || [];

  const verificationRate = stats?.totalUsers > 0
    ? Math.round((stats.verifiedUsers / stats.totalUsers) * 100)
    : 0;

  const statCards = [
    { label: 'Total Users', value: String(stats?.totalUsers ?? 0), sub: 'Enrolled Employees', link: 'Browse/view all', linkHref: '/admin/users' },
    { label: 'Verified Users', value: String(stats?.verifiedUsers ?? 0), sub: `${verificationRate}% verification rate` },
    { label: 'Pending Verification', value: String(stats?.unverifiedUsers ?? 0), sub: 'Pending compliance ID review' },
    { label: 'Total Salary Paid', value: formatNaira(Number(stats?.totalSalaryPaidKobo ?? 0)), sub: `${stats?.salaryPaymentsCount ?? 0} payments` },
  ];

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Greeting */}
        <div>
          <h1 className="text-3xl font-bold text-gray-850">{greeting()}, {user?.firstName || 'Admin'}!</h1>
          <p className="text-sm text-gray-500 mt-1">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-4">
          {statCards.map((stat, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm text-gray-500">{stat.label}</span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
              <p className={`${stat.label === 'Total Salary Paid' ? 'text-2xl' : 'text-3xl'} font-bold text-gray-850 font-mono`}>
                {stat.value}
              </p>
              <div className="flex items-center justify-between mt-1">
                <span className="text-xs text-gray-400">{stat.sub}</span>
                {stat.link && (
                  <Link href={stat.linkHref!} className="text-xs text-primary-500 hover:text-primary-600">
                    {stat.link}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Two column tables */}
        <div className="grid grid-cols-2 gap-5">
          {/* Recent Users */}
          <Card padding={false}>
            <div className="p-5 pb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-850">Recent Users</h2>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200">
                <Search className="w-3.5 h-3.5 text-gray-400" />
                <input type="text" placeholder="Search" className="text-sm outline-none w-20 bg-transparent" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-100">
                    <th className="text-left text-xs font-medium text-gray-500 px-5 py-2.5 w-8">
                      <input type="checkbox" className="w-3.5 h-3.5 rounded border-gray-300" />
                    </th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Employee</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Joined</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Verification</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Status</th>
                    <th className="text-center text-xs font-medium text-gray-500 px-3 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentUsers.length > 0 ? recentUsers.map((u: any) => (
                    <tr key={u.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-2.5"><input type="checkbox" className="w-3.5 h-3.5 rounded border-gray-300" /></td>
                      <td className="px-3 py-2.5">
                        <p className="text-sm font-medium text-gray-850">{u.name}</p>
                        <p className="text-[11px] text-gray-400">{u.email}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{formatDate(u.createdAt)}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">{u.emailVerified ? 'Verified' : 'Unverified'}</td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-flex px-2 py-0.5 rounded text-[11px] font-medium ${u.kycStatus === 'APPROVED' ? 'text-green-600 bg-green-50' : 'text-amber-600 bg-amber-50'}`}>{u.kycStatus === 'APPROVED' ? 'Active' : 'Pending'}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <Link href={`/admin/users/${u.id}`}>
                          <Eye className="w-4 h-4 text-gray-400 mx-auto" />
                        </Link>
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={6} className="px-5 py-10 text-center text-gray-500 text-sm">No users yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing {recentUsers.length} recent users</span>
              <Link href="/admin/users" className="text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1">
                View Full List <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </Card>

          {/* Recent Salary Payment */}
          <Card padding={false}>
            <div className="p-5 pb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-850">Recent Salary payment</h2>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200">
                <Search className="w-3.5 h-3.5 text-gray-400" />
                <input type="text" placeholder="Search" className="text-sm outline-none w-20 bg-transparent" />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-100">
                    <th className="text-left text-xs font-medium text-gray-500 px-5 py-2.5">Employee</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Pay ID</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-2.5">Status</th>
                    <th className="text-right text-xs font-medium text-gray-500 px-3 py-2.5">Amount</th>
                    <th className="text-center text-xs font-medium text-gray-500 px-3 py-2.5">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPayments.length > 0 ? recentPayments.map((p: any) => (
                    <tr key={p.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center">
                            <ArrowDownLeft className="w-3 h-3 text-primary-500" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-850">{p.user?.firstName} {p.user?.lastName}</p>
                            <p className="text-[11px] text-gray-400">{p.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500 font-mono">{p.id.slice(0, 12)}</td>
                      <td className="px-3 py-2.5">
                        <span className="text-[11px] font-medium text-green-600">{p.isTest ? 'Test' : 'Completed'}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs font-medium text-green-600 font-mono">{formatNaira(Number(p.amountKobo))}</td>
                      <td className="px-3 py-2.5 text-center">
                        <ArrowDownLeft className="w-4 h-4 text-gray-400 mx-auto" />
                      </td>
                    </tr>
                  )) : (
                    <tr><td colSpan={5} className="px-5 py-10 text-center text-gray-500 text-sm">No payments yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing {recentPayments.length} recent payments</span>
              <Link href="/admin/payments" className="text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1">
                View Full Ledger <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
