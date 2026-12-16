'use client';

import { useDashboard } from '@/hooks/use-dashboard';
import { Card } from '@/components/ui/card';
import { formatNaira } from '@/lib/format';
import { ChevronRight, TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AnalyticsPage() {
  const { data, isLoading } = useDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-gray-100 rounded animate-pulse" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  const salaryBalance = data?.salaryAccount?.availableBalanceKobo || 0;
  const totalSplit = data?.rules?.filter((r: any) => r.status === 'ACTIVE').reduce((sum: number, r: any) => sum + (r.amountKobo || 0), 0) || 0;
  const totalInWallets = data?.wallets?.reduce((sum: number, w: any) => sum + (Number(w.balanceKobo) || 0), 0) || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Analytics</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
          {' / '}
          <span className="text-gray-500">Analytics</span>
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-gray-500 mb-1">Total Salary Received</p>
          <p className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(salaryBalance)}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-green-500 font-medium">
            <TrendingUp className="w-3 h-3" />
            +12% from last month
          </div>
        </Card>
        <Card>
          <p className="text-xs text-gray-500 mb-1">Total Split Amount</p>
          <p className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(totalSplit)}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-green-500 font-medium">
            <TrendingUp className="w-3 h-3" />
            +8% from last month
          </div>
        </Card>
        <Card>
          <p className="text-xs text-gray-500 mb-1">Wallet Savings</p>
          <p className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(totalInWallets)}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-green-500 font-medium">
            <TrendingUp className="w-3 h-3" />
            +18% growth
          </div>
        </Card>
        <Card>
          <p className="text-xs text-gray-500 mb-1">Beneficiary Transfers</p>
          <p className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(13500000)}</p>
          <div className="flex items-center gap-1 mt-2 text-xs text-red-500 font-medium">
            <TrendingDown className="w-3 h-3" />
            -5% from last month
          </div>
        </Card>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Salary Trend */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-semibold text-gray-850">Salary Trend</h2>
              <p className="text-xs text-gray-400 mt-0.5">Monthly salary income over time</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-primary-500" />
                Salary In
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                Split Out
              </span>
            </div>
          </div>

          {/* Area/Line chart */}
          <div className="relative h-[220px]">
            <div className="absolute left-0 top-0 bottom-6 flex flex-col justify-between text-[10px] text-gray-400 font-mono w-10">
              <span>₦1M</span>
              <span>₦750K</span>
              <span>₦500K</span>
              <span>₦250K</span>
              <span>₦0</span>
            </div>
            <div className="ml-12 h-full pb-6 relative">
              {/* Grid lines */}
              {[0, 1, 2, 3, 4].map(i => (
                <div key={i} className="absolute left-0 right-0 border-t border-gray-100" style={{ top: `${i * 25}%` }} />
              ))}
              {/* SVG chart */}
              <svg viewBox="0 0 400 180" className="w-full h-full" preserveAspectRatio="none">
                {/* Salary In area */}
                <defs>
                  <linearGradient id="salaryGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#33A7F5" stopOpacity="0.15" />
                    <stop offset="100%" stopColor="#33A7F5" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0,100 L33,90 L66,95 L100,80 L133,85 L166,70 L200,75 L233,60 L266,55 L300,50 L333,40 L366,35 L400,30 L400,180 L0,180 Z"
                  fill="url(#salaryGrad)"
                />
                <path
                  d="M0,100 L33,90 L66,95 L100,80 L133,85 L166,70 L200,75 L233,60 L266,55 L300,50 L333,40 L366,35 L400,30"
                  fill="none" stroke="#33A7F5" strokeWidth="2"
                />
                {/* Split Out line */}
                <path
                  d="M0,140 L33,135 L66,138 L100,125 L133,130 L166,120 L200,122 L233,110 L266,108 L300,100 L333,95 L366,90 L400,85"
                  fill="none" stroke="#34C759" strokeWidth="2" strokeDasharray="4 2"
                />
              </svg>
            </div>
            {/* X-axis labels */}
            <div className="ml-12 flex justify-between text-[10px] text-gray-400">
              {months.map(m => <span key={m}>{m}</span>)}
            </div>
          </div>
        </Card>

        {/* Split Distribution */}
        <Card>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-semibold text-gray-850">Split Distribution</h2>
            <Link href="/rules" className="text-xs text-primary-500 hover:text-primary-600 font-medium flex items-center gap-1">
              View rules <ChevronRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Donut chart */}
          <div className="flex justify-center mb-6">
            <div className="relative w-[180px] h-[180px]">
              <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
                <circle cx="100" cy="100" r="75" fill="none" stroke="#f3f4f6" strokeWidth="28" />
                <circle cx="100" cy="100" r="75" fill="none" stroke="#33A7F5" strokeWidth="28"
                  strokeDasharray={`${0.35 * 2 * Math.PI * 75} ${2 * Math.PI * 75}`} />
                <circle cx="100" cy="100" r="75" fill="none" stroke="#0F324A" strokeWidth="28"
                  strokeDasharray={`${0.25 * 2 * Math.PI * 75} ${2 * Math.PI * 75}`}
                  strokeDashoffset={`${-0.35 * 2 * Math.PI * 75}`} />
                <circle cx="100" cy="100" r="75" fill="none" stroke="#34C759" strokeWidth="28"
                  strokeDasharray={`${0.15 * 2 * Math.PI * 75} ${2 * Math.PI * 75}`}
                  strokeDashoffset={`${-0.60 * 2 * Math.PI * 75}`} />
                <circle cx="100" cy="100" r="75" fill="none" stroke="#FF9538" strokeWidth="28"
                  strokeDasharray={`${0.10 * 2 * Math.PI * 75} ${2 * Math.PI * 75}`}
                  strokeDashoffset={`${-0.75 * 2 * Math.PI * 75}`} />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] text-gray-400">Total Split</span>
                <span className="text-lg font-bold text-gray-850 font-mono">{formatNaira(totalSplit)}</span>
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-2.5">
            {[
              { color: 'bg-primary-500', label: 'Savings Wallets', value: '35%' },
              { color: 'bg-primary-850', label: 'Beneficiaries', value: '25%' },
              { color: 'bg-green-500', label: 'Emergency Fund', value: '15%' },
              { color: 'bg-orange-500', label: 'Investment', value: '10%' },
              { color: 'bg-gray-200', label: 'Remaining', value: '15%' },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                  <span className="text-gray-600">{item.label}</span>
                </div>
                <span className="font-medium text-gray-850">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Destinations */}
        <Card>
          <h2 className="text-sm font-semibold text-gray-850 mb-4">Top Destinations</h2>
          <div className="space-y-3">
            {(data?.wallets || []).slice(0, 4).map((wallet, i) => {
              const percent = [45, 25, 18, 12][i] || 10;
              const colors = ['bg-primary-500', 'bg-green-500', 'bg-purple-500', 'bg-orange-500'];
              return (
                <div key={wallet.id} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-4">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-gray-850 font-medium">{wallet.name}</span>
                      <span className="text-sm font-semibold text-gray-850 font-mono">
                        {formatNaira(wallet.balanceKobo)}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className={`h-full ${colors[i]} rounded-full`} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Monthly Summary */}
        <Card>
          <h2 className="text-sm font-semibold text-gray-850 mb-4">Monthly Summary</h2>
          <div className="space-y-3">
            {[
              { month: 'December 2025', salary: 85000000, split: 61250000 },
              { month: 'November 2025', salary: 85000000, split: 58000000 },
              { month: 'October 2025', salary: 82000000, split: 55000000 },
              { month: 'September 2025', salary: 82000000, split: 52000000 },
            ].map((row) => (
              <div key={row.month} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <span className="text-sm text-gray-600">{row.month}</span>
                <div className="flex items-center gap-6">
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Salary</p>
                    <p className="text-sm font-medium text-gray-850 font-mono">{formatNaira(row.salary)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-400">Split</p>
                    <p className="text-sm font-medium text-green-500 font-mono">{formatNaira(row.split)}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
