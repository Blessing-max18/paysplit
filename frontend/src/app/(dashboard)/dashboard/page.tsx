'use client';

import { useDashboard } from '@/hooks/use-dashboard';
import { useAuthStore } from '@/stores/auth-store';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNaira, formatDateShort, formatDate } from '@/lib/format';
import { Copy, ArrowUpRight, ArrowDownLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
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

  const copyAccount = () => {
    if (data?.salaryAccount?.accountNumber) {
      navigator.clipboard.writeText(data.salaryAccount.accountNumber);
      toast.success('Account number copied');
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-gray-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-80 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">
          {greeting()}, {user?.firstName || 'User'}!
        </h1>
        <p className="text-sm text-gray-500">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="col-span-1 md:col-span-2 lg:col-span-1">
          <p className="text-xs text-gray-500 mb-1">Salary Account Balance</p>
          <p className="text-2xl font-bold text-gray-850">
            {formatNaira(data?.salaryBalanceKobo || 0)}
          </p>
          {data?.salaryAccount && (
            <button
              onClick={copyAccount}
              className="flex items-center gap-1.5 text-xs text-primary-500 mt-2 hover:text-primary-600 cursor-pointer"
            >
              {data.salaryAccount.accountNumber} · {data.salaryAccount.bankName}
              <Copy className="w-3 h-3" />
            </button>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Split Allocation</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-xl font-bold text-gray-850 mt-1">
            {formatNaira(data?.totalAllocatedKobo || 0)}
          </p>
          <p className="text-xs text-gray-500 mt-1">Across wallets</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Total in Wallets</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-xl font-bold text-gray-850 mt-1">
            {formatNaira(data?.totalWalletBalanceKobo || 0)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {data?.wallets?.length || 0} {data?.wallets?.length === 1 ? 'wallet' : 'wallets'}
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500">Expected Next Split Run</p>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </div>
          <p className="text-xl font-bold text-gray-850 mt-1">
            {data?.nextSplitDate ? formatDateShort(data.nextSplitDate) : 'Not set'}
          </p>
          <p className="text-xs text-gray-500 mt-1">Fund balance</p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2" padding={false}>
          <div className="p-6 pb-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-850">Recent Activity & Splits</h2>
              <div className="flex items-center gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Search"
                  className="h-8 px-3 rounded-lg border border-gray-200 text-xs"
                />
                <span className="text-gray-500">All Transactions</span>
                <span className="text-gray-500">Wallets</span>
                <span className="text-gray-500">Beneficiaries</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t border-gray-100">
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Destination / Date</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Category</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Date</th>
                  <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Status</th>
                  <th className="text-right text-xs font-medium text-gray-500 px-6 py-3">Amount</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody>
                {data?.recentTransactions?.length ? (
                  data.recentTransactions.map((tx) => (
                    <tr key={tx.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-6 py-3">
                        <div className="flex items-center gap-2">
                          <div className={`w-7 h-7 rounded-full flex items-center justify-center ${
                            tx.type === 'credit' ? 'bg-green-50' : 'bg-blue-50'
                          }`}>
                            {tx.type === 'credit'
                              ? <ArrowDownLeft className="w-3.5 h-3.5 text-success" />
                              : <ArrowUpRight className="w-3.5 h-3.5 text-primary-500" />
                            }
                          </div>
                          <span className="text-sm text-gray-850">{tx.destination}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-gray-600">{tx.category || '—'}</td>
                      <td className="px-6 py-3 text-gray-500 text-xs">{formatDate(tx.createdAt)}</td>
                      <td className="px-6 py-3">
                        <Badge status={tx.status}>{tx.status}</Badge>
                      </td>
                      <td className={`px-6 py-3 text-right font-medium ${
                        tx.type === 'credit' ? 'text-success' : 'text-danger'
                      }`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatNaira(tx.amountKobo)}
                      </td>
                      <td className="px-6 py-3">
                        <Link href={`/transactions/${tx.id}`}>
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500 text-sm">
                      No activity yet
                      <br />
                      <span className="text-xs">Activities will be displayed here.</span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-850">Wallets</h2>
              <Link href="/wallets" className="text-xs text-primary-500 hover:text-primary-600">
                View all
              </Link>
            </div>

            {data?.wallets?.length ? (
              <div className="space-y-3">
                {data.wallets.slice(0, 4).map((wallet) => (
                  <Link
                    key={wallet.id}
                    href={`/wallets/${wallet.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                        <span className="text-xs font-medium text-primary-700">
                          {wallet.name[0]}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-850">{wallet.name}</p>
                        <p className="text-xs text-gray-500">{wallet.category}</p>
                      </div>
                    </div>
                    <span className="text-sm font-semibold text-gray-850">
                      {formatNaira(wallet.balanceKobo)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-gray-500 mb-1">No wallet yet</p>
                <p className="text-xs text-gray-400 mb-3">You have no wallet or Wallets yet.</p>
                <Link href="/wallets/new">
                  <Button size="sm" variant="outline">Create a wallet</Button>
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
