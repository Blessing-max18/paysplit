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

  const salaryBalance = data?.salaryAccount?.availableBalanceKobo || 0;
  const latestSalaryKobo = data?.latestSalary?.amountKobo || 0;
  const activeRules = data?.rules?.filter(r => r.status === 'ACTIVE') || [];

  const ruleAmount = (r: { method: string; amountKobo?: number | null; percentage?: number | null }) =>
    r.method === 'PERCENT'
      ? Math.round(((r.percentage || 0) / 100) * latestSalaryKobo)
      : (r.amountKobo || 0);

  const splitAllocation = activeRules.reduce((sum, r) => sum + ruleAmount(r), 0);
  const totalInWallets = data?.wallets?.reduce((sum, w) => sum + (Number(w.balanceKobo) || 0), 0) || 0;

  const activeRulesCount = activeRules.length;
  const walletCount = data?.wallets?.length || 0;
  const percentOfSalary = latestSalaryKobo > 0 ? Math.round((splitAllocation / latestSalaryKobo) * 100) : 0;
  const walletsAlloc = activeRules.filter(r => r.destinationType === 'WALLET').reduce((s, r) => s + ruleAmount(r), 0);
  const beneficiariesAlloc = activeRules.filter(r => r.destinationType === 'BENEFICIARY').reduce((s, r) => s + ruleAmount(r), 0);
  const salaryRemaining = Math.max(latestSalaryKobo - splitAllocation, 0);
  const remainingPct = latestSalaryKobo > 0 ? Math.round((salaryRemaining / latestSalaryKobo) * 100) : 0;
  const walletsFrac = latestSalaryKobo > 0 ? walletsAlloc / latestSalaryKobo : 0;
  const beneficiariesFrac = latestSalaryKobo > 0 ? beneficiariesAlloc / latestSalaryKobo : 0;

  const nextRunDate = data?.salaryAccount && user?.salaryDay
    ? (() => {
        const now = new Date();
        const d = new Date(now.getFullYear(), now.getMonth(), user.salaryDay);
        if (d < now) d.setMonth(d.getMonth() + 1);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      })()
    : null;

  const recentExecutions = data?.recentExecutions || [];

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
              {greeting()}, {user?.firstName || 'there'}!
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
            <span className="text-gray-500">{activeRulesCount} Split{activeRulesCount === 1 ? '' : 's'} running</span>
            {percentOfSalary > 0 && (
              <span className="text-green-500 font-medium flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" />
                {percentOfSalary}% of Salary
              </span>
            )}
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
            <span className="font-medium text-gray-700">{walletCount} Target Pocket{walletCount === 1 ? '' : 's'}</span>
          </div>
        </Card>

        {/* Expected Next Split Run */}
        <Card className="cursor-pointer hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Expected Next Split Run</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-[22px] font-bold text-gray-850 mt-2 tracking-tight">
            {nextRunDate || 'Not scheduled'}
          </p>
          <div className="flex items-center justify-between mt-2 text-xs">
            <span className="text-gray-500">Fund Status:</span>
            <span className={`font-medium ${salaryBalance > 0 ? 'text-green-500' : 'text-red-500'}`}>
              {salaryBalance > 0 ? 'Available' : 'Unavailable'}
            </span>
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
              <span className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(latestSalaryKobo)}</span>
              <span className="text-xs text-gray-400">latest salary</span>
            </div>

            {recentExecutions.length > 0 ? (
              /* Bar chart — allocation per recent execution */
              <div className="relative h-[240px]">
                <div className="ml-10 h-full flex items-end gap-2 pb-6 relative">
                  {recentExecutions.slice(0, 9).map((exec) => {
                    const maxAlloc = Math.max(...recentExecutions.map(e => e.totalAllocatedKobo || 0), 1);
                    const pct = ((exec.totalAllocatedKobo || 0) / maxAlloc) * 90;
                    return (
                      <div key={exec.id} className="flex-1 flex flex-col items-center justify-end h-full">
                        <div className="w-full bg-primary-500 rounded-t-sm max-w-[32px]" style={{ height: `${pct}%` }} />
                      </div>
                    );
                  })}
                </div>
                <div className="ml-10 flex justify-between text-[10px] text-gray-400">
                  {recentExecutions.slice(0, 9).map((exec) => (
                    <span key={exec.id}>{formatDate(exec.createdAt)}</span>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-[240px] flex flex-col items-center justify-center text-center">
                <p className="text-sm text-gray-400">No cash flow data yet</p>
                <p className="text-xs text-gray-400 mt-1">Your split activity will appear here once salary is received.</p>
              </div>
            )}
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
                  strokeDasharray={`${walletsFrac * 2 * Math.PI * 80} ${2 * Math.PI * 80}`}
                  strokeLinecap="round"
                />
                {/* Beneficiaries segment (dark) */}
                <circle
                  cx="100" cy="100" r="80"
                  fill="none"
                  stroke="#0F324A"
                  strokeWidth="24"
                  strokeDasharray={`${beneficiariesFrac * 2 * Math.PI * 80} ${2 * Math.PI * 80}`}
                  strokeDashoffset={`${-walletsFrac * 2 * Math.PI * 80}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] text-gray-400">Salary Remaining</span>
                <span className="text-xl font-bold text-gray-850 font-mono">{formatNaira(salaryRemaining)}</span>
                <span className="text-xs text-green-500 font-medium">{remainingPct}% Left</span>
              </div>
            </div>
          </div>

          {/* Breakdown */}
          <div className="grid grid-cols-2 gap-4 border-t border-gray-100 pt-4">
            <Link href="/wallets" className="flex items-center justify-between group">
              <div>
                <p className="text-lg font-bold text-gray-850 font-mono">{formatNaira(walletsAlloc)}</p>
                <p className="text-xs text-gray-500">Wallets</p>
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600" />
            </Link>
            <Link href="/beneficiaries" className="flex items-center justify-between group">
              <div>
                <p className="text-lg font-bold text-gray-850 font-mono">{formatNaira(beneficiariesAlloc)}</p>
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
                {data?.recentExecutions?.length ? (
                  data.recentExecutions.slice(0, 5).map((exec) => (
                    <tr key={exec.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3">
                        <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full flex items-center justify-center bg-blue-50">
                            <ArrowUpRight className="w-3.5 h-3.5 text-primary-500" />
                          </div>
                          <span className="text-sm text-gray-850">Split Execution</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">
                          Split
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{formatDate(exec.createdAt)}</td>
                      <td className="px-4 py-3">
                        <Badge status={exec.status === 'COMPLETED' ? 'success' : exec.status.toLowerCase()}>{exec.status}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-medium font-mono text-red-500">
                        -{formatNaira(exec.totalAllocatedKobo)}
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/splits/${exec.id}`}>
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
            <span className="text-xs text-gray-400">Showing {Math.min(recentExecutions.length, 5)} of {recentExecutions.length} activity entries</span>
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

