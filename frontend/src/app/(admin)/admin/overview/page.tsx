'use client';

import { AdminLayout } from '@/components/admin/admin-layout';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronRight, Search, Eye, ArrowDownLeft } from 'lucide-react';
import Link from 'next/link';

const stats = [
  { label: 'Total Users', value: '8', sub: 'Enrolled Employees', link: 'Browse/view all', linkHref: '/admin/users' },
  { label: 'Verified Users', value: '5', sub: '6% verification rate' },
  { label: 'Pending Verification', value: '1', sub: 'Pending compliance ID review' },
  { label: 'Total Salary Paid', value: '₦55,612,500', sub: 'disbursed to 7 employees' },
];

const recentUsers = Array(7).fill({
  name: 'Samuel Osie',
  email: 'samuelosie@company.com',
  joined: 'Nov 21, 2025',
  verification: 'Verified',
  status: 'Active',
});

const recentPayments = Array(7).fill({
  name: 'Samuel Osie',
  email: 'samuelosie@company.com',
  payId: 'pay-sal-8374',
  status: 'Completed',
  amount: '-₦850,000',
});

export default function AdminOverviewPage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Greeting */}
        <div>
          <h1 className="text-3xl font-bold text-gray-850">Good Afternoon, Marcus!</h1>
          <p className="text-sm text-gray-500 mt-1">Saturday, December 25th, 2025</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-4 gap-4">
          {stats.map((stat, i) => (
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
                  {recentUsers.map((u, i) => (
                    <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-2.5"><input type="checkbox" className="w-3.5 h-3.5 rounded border-gray-300" /></td>
                      <td className="px-3 py-2.5">
                        <p className="text-sm font-medium text-gray-850">{u.name}</p>
                        <p className="text-[11px] text-gray-400">{u.email}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{u.joined}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">{u.verification}</td>
                      <td className="px-3 py-2.5">
                        <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-medium text-green-600 bg-green-50">{u.status}</span>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <Link href="/admin/users/1">
                          <Eye className="w-4 h-4 text-gray-400 mx-auto" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing 5 of 7 activity entries</span>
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
                  {recentPayments.map((p, i) => (
                    <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center">
                            <ArrowDownLeft className="w-3 h-3 text-primary-500" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-850">{p.name}</p>
                            <p className="text-[11px] text-gray-400">{p.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500 font-mono">{p.payId}</td>
                      <td className="px-3 py-2.5">
                        <span className="text-[11px] font-medium text-green-600">{p.status}</span>
                      </td>
                      <td className="px-3 py-2.5 text-right text-xs font-medium text-red-500 font-mono">{p.amount}</td>
                      <td className="px-3 py-2.5 text-center">
                        <ArrowDownLeft className="w-4 h-4 text-gray-400 mx-auto" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100">
              <span className="text-xs text-gray-400">Showing 5 of 7 activity entries</span>
              <Link href="#" className="text-xs text-primary-500 hover:text-primary-600 flex items-center gap-1">
                View Full Ledger <ChevronRight className="w-3 h-3" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
