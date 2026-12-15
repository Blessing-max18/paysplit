'use client';

import { useDashboard } from '@/hooks/use-dashboard';
import { useAuthStore } from '@/stores/auth-store';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNaira, formatDate } from '@/lib/format';
import { ArrowUpRight, ArrowDownLeft, ChevronRight, Eye, Upload, Plus, Search as SearchIcon } from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { data, isLoading } = useDashboard();

  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-[200px] bg-gray-100 rounded-xl animate-pulse" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  const walletColors = [
    { bg: 'bg-blue-50', icon: 'bg-blue-500', text: 'text-blue-600' },
    { bg: 'bg-orange-50', icon: 'bg-orange-500', text: 'text-orange-600' },
    { bg: 'bg-purple-50', icon: 'bg-purple-500', text: 'text-purple-600' },
    { bg: 'bg-green-50', icon: 'bg-green-500', text: 'text-green-600' },
  ];

  const salaryBalance = data?.salaryBalanceKobo || 85000000;
  const splitAllocation = data?.totalAllocatedKobo || 61250000;
  const totalInWallets = data?.totalWalletBalanceKobo || 161000000;

  return (
    <div className="space-y-6">
      {/* Hero section — dark gradient */}
      <div className="relative rounded-2xl overflow-hidden bg-gradient-to-r from-[#0a1628] to-[#162035] px-8 py-8">
        {/* Subtle radial glow */}
        <div className="absolute inset-0 opacity-20" style={{
          background: 'radial-gradient(ellipse at 30% 50%, rgba(51,167,245,0.3), transparent 70%)'
        }} />

        <div className="relative z-10 flex items-start justify-between">
          <div>
            <h1 className="text-[28px] font-semibold text-white font-display">
              {greeting()}, {user?.firstName || 'Paul'}!
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              <span className="font-semibold text-white/80">{today.split(',')[0]},</span> {today.split(',').slice(1).join(',')}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" className="border-white/20 text-white hover:bg-white/10 bg-transparent">
              <Upload className="w-4 h-4 mr-2" />
              Export
            </Button>
            <Link href="/wallets/new">
              <Button>
                <Plus className="w-4 h-4 mr-1" />
                Create Wallet
              </Button>
            </Link>
          </div>
        </div>

        {/* Carousel dots */}
        <div className="flex gap-1.5 justify-center mt-6">
          <span className="w-6 h-1.5 rounded-full bg-primary-500" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
          <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
        </div>
      </div>

      {/* Stat cards row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Salary Account Balance */}
        <Card className="relative">
          <p className="text-xs text-gray-500 mb-1">Salary Account Balance</p>
          <div className="flex items-center gap-2">
            <p className="text-[26px] font-bold text-gray-850 font-mono tracking-tight">
              {formatNaira(salaryBalance)}
            </p>
            <button className="text-gray-400 hover:text-gray-600 cursor-pointer">
              <Eye className="w-5 h-5" />
            </button>
          </div>
          {data?.salaryAccount && (
            <div className="mt-2">
              <p className="text-xs text-gray-400">
                *****{data.salaryAccount.accountNumber?.slice(-4)} {user?.firstName} {user?.lastName}
              </p>
              <Link href="/settings" className="text-xs text-primary-500 hover:text-primary-600 font-medium">
                View Account Details
              </Link>
            </div>
          )}
        </Card>

        {/* Split Allocation */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Split Allocation</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-[22px] font-bold text-gray-850 mt-2 font-mono tracking-tight">
            {formatNaira(splitAllocation)}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs">
            <span className="text-gray-500">6 Split running</span>
            <span className="text-green-500 font-medium flex items-center gap-0.5">
              <ArrowUpRight className="w-3 h-3" />
              72% of Salary
            </span>
          </div>
        </Card>

        {/* Total in Wallets */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total in Wallets</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-[22px] font-bold text-gray-850 mt-2 font-mono tracking-tight">
            {formatNaira(totalInWallets)}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
            <span>Active wallets</span>
            <span className="font-medium text-gray-700">4 Target Pockets</span>
          </div>
        </Card>

        {/* Expected Next Split Run */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Expected Next Split Run</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-[22px] font-bold text-gray-850 mt-2 tracking-tight">
            Nov 25, 2026
          </p>
          <div className="flex items-center justify-between mt-2 text-xs">
            <span className="text-gray-500">Fund Status:</span>
            <span className="text-red-500 font-medium">Unavailable</span>
          </div>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Salary Allocation & Split Cash Flow */}
        <Card className="lg:col-span-2" padding={false}>
          <div className="p-6">
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-semibold text-gray-850">Salary Allocation & Split Cash Flow</h2>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-primary-500" />
                    Wallets
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-gray-850" />
                    Beneficiaries
                  </span>
                </div>
                <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 text-gray-600">
                  Dec 01 - Dec 09
                  <ChevronRight className="w-3 h-3 rotate-90" />
                </div>
              </div>
            </div>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-2xl font-bold text-gray-850 font-mono">₦850,000</span>
              <span className="text-xs text-green-500 font-medium">+18%</span>
              <span className="text-xs text-gray-400">from last month</span>
            </div>

            {/* Bar chart */}
            <div className="relative h-[240px]">
              {/* Y-axis labels */}
              <div className="absolute left-0 top-0 bottom-6 flex flex-col justify-between text-[10px] text-gray-400 font-mono w-8">
                <span>₦65</span>
                <span>₦45</span>
                <span>₦25</span>
                <span>₦0</span>
                <span>-₦25</span>
                <span>-₦45</span>
                <span>-₦65</span>
              </div>
              {/* Chart area */}
              <div className="ml-10 h-full flex items-end gap-2 pb-6 relative">
                {/* Zero line */}
                <div className="absolute left-0 right-0 top-[52%] border-t border-dashed border-gray-200" />

                {[
                  { w: 40, b: -20 }, { w: 55, b: -15 }, { w: 35, b: -25 },
                  { w: 65, b: -30 }, { w: 50, b: -20 }, { w: 70, b: -35 },
                  { w: 45, b: -15 }, { w: 60, b: -25 }, { w: 80, b: -40 },
                ].map((bar, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-0.5 relative h-full justify-center">
                    {/* Positive bar (wallet) */}
                    <div
                      className="w-full bg-primary-500 rounded-t-sm max-w-[32px]"
                      style={{ height: `${bar.w * 0.45}%` }}
                    />
                    {/* Negative bar (beneficiary) */}
                    <div
                      className="w-full bg-gray-850 rounded-b-sm max-w-[32px]"
                      style={{ height: `${Math.abs(bar.b) * 0.45}%` }}
                    />
                  </div>
                ))}
              </div>
              {/* X-axis labels */}
              <div className="ml-10 flex justify-between text-[10px] text-gray-400">
                {['Jun 25', 'Jul 25', 'Aug 25', 'Sep 25', 'Oct 25', 'Nov 25', 'Dec 25', 'Jan 25', 'Feb 25'].map(m => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Salary Partition donut */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold text-gray-850">Salary Partition</h2>
            <Link href="/rules" className="text-xs text-primary-500 hover:text-primary-600 font-medium flex items-center gap-1">
              See rules <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Donut chart */}
          <div className="flex justify-center mb-6">
            <div className="relative w-[200px] h-[200px]">
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                {/* Background circle */}
                <circle cx="100" cy="100" r="80" fill="none" stroke="#f3f4f6" strokeWidth="24" />
                {/* Wallets segment (blue) */}
                <circle
                  cx="100" cy="100" r="80"
                  fill="none"
                  stroke="#33A7F5"
                  strokeWidth="24"
                  strokeDasharray={`${0.56 * 2 * Math.PI * 80} ${2 * Math.PI * 80}`}
                  strokeLinecap="round"
                />
                {/* Beneficiaries segment (dark) */}
                <circle
                  cx="100" cy="100" r="80"
                  fill="none"
                  stroke="#0F324A"
                  strokeWidth="24"
                  strokeDasharray={`${0.16 * 2 * Math.PI * 80} ${2 * Math.PI * 80}`}
                  strokeDashoffset={`${-0.56 * 2 * Math.PI * 80}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] text-gray-400">Salary Remaining</span>
                <span className="text-xl font-bold text-gray-850 font-mono">₦237,500</span>
                <span className="text-xs text-green-500 font-medium">28% Left</span>
              </div>
            </div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <Link href="/wallets" className="flex items-center justify-between group">
              <div>
                <p className="text-lg font-bold text-gray-850 font-mono">₦477,500</p>
                <p className="text-xs text-gray-500">Wallets</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
            </Link>
            <Link href="/wallets" className="flex items-center justify-between group">
              <div>
                <p className="text-lg font-bold text-gray-850 font-mono">₦135,000</p>
                <p className="text-xs text-gray-500">Beneficiaries</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
            </Link>
          </div>
        </Card>
      </div>

      {/* Activity table + wallets sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity & Splits */}
        <Card className="lg:col-span-2" padding={false}>
          <div className="p-6 pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-850">Recent Activity & Splits</h2>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200">
                  <SearchIcon className="w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search"
                    className="text-sm outline-none w-24 bg-transparent"
                  />
                </div>
                <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-xs">
                  <button className="px-3 py-1.5 bg-gray-100 font-medium text-gray-700">All Transactions</button>
                  <button className="px-3 py-1.5 text-gray-500 hover:bg-gray-50">Wallets</button>
                  <button className="px-3 py-1.5 text-gray-500 hover:bg-gray-50">Beneficiaries</button>
                </div>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8">
                    <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                  </th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Destination / Rule</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Category</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Date</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Status</th>
                  <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">Amount</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {data?.recentTransactions?.length ? (
                  data.recentTransactions.slice(0, 5).map((tx) => (
                    <tr key={tx.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3">
                        <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                            tx.type === 'credit' ? 'bg-green-50' : 'bg-blue-50'
                          }`}>
                            {tx.type === 'credit'
                              ? <ArrowDownLeft className="w-3.5 h-3.5 text-green-500" />
                              : <ArrowUpRight className="w-3.5 h-3.5 text-primary-500" />
                            }
                          </div>
                          <span className="text-sm text-gray-850">{tx.destination}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">
                          {tx.category || 'Savings'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{formatDate(tx.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Badge status={tx.status}>{tx.status}</Badge>
                      </td>
                      <td className={`px-4 py-3 text-right font-medium font-mono ${
                        tx.type === 'credit' ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {tx.type === 'credit' ? '' : '-'}{formatNaira(tx.amountKobo)}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/transactions/${tx.id}`}>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500 text-sm">
                      No activity yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
            <span className="text-xs text-gray-400">Showing 5 of 7 activity entries</span>
            <Link href="/transactions" className="text-xs text-primary-500 hover:text-primary-600 font-medium flex items-center gap-1">
              View Full Ledger <ChevronRight className="w-3 h-3" />
            </Link>
          </div>
        </Card>

        {/* Wallets sidebar */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-850">Wallets</h2>
            <Link href="/wallets" className="text-gray-400 hover:text-gray-600">
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-1">
            {(data?.wallets || []).slice(0, 4).map((wallet, i) => {
              const color = walletColors[i % walletColors.length];
              return (
                <Link
                  key={wallet.id}
                  href={`/wallets/${wallet.id}`}
                  className={`flex items-center justify-between p-3 rounded-xl ${color.bg} hover:opacity-90 transition-opacity`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 ${color.icon} rounded-xl flex items-center justify-center`}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
                        <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
                        <path d="M18 12a2 2 0 0 0 0 4h4v-4Z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-850">{wallet.name}</p>
                      <p className="text-xs text-gray-500">{wallet.category}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-gray-850 font-mono">
                    {formatNaira(wallet.balanceKobo)}
                  </span>
                </Link>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

