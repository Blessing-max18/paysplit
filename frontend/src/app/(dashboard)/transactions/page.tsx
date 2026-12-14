'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks/use-transactions';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNaira, formatDate } from '@/lib/format';
import { Download, ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

export default function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'wallet' | 'beneficiary'>('all');
  const { data, isLoading } = useTransactions({ q: search || undefined });

  const handleExportCSV = async () => {
    try {
      const res = await api.get('/transactions/statements?format=csv', { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'paysplit-statement.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to export statement');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Transactions</h1>
          <p className="text-sm text-gray-500">Dashboard &gt; Transactions</p>
        </div>
        <Button size="sm" onClick={handleExportCSV}>
          <Download className="w-4 h-4 mr-1" /> Export Statement CSV
        </Button>
      </div>

      <Card padding={false}>
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-850">Transaction & Splits History</h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-9 pl-9 pr-3 rounded-lg border border-gray-200 text-sm"
                />
              </div>
              {(['all', 'wallet', 'beneficiary'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`text-xs font-medium capitalize cursor-pointer ${
                    filter === f ? 'text-primary-500' : 'text-gray-500'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'wallet' ? 'Wallet' : 'Beneficiary'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-gray-100">
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Reference</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Destination</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Category</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Date</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Status</th>
                <th className="text-right text-xs font-medium text-gray-500 px-6 py-3">Amount</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : data?.data?.length ? (
                data.data.map((tx) => (
                  <tr key={tx.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3 text-xs text-gray-500 font-mono">{tx.reference}</td>
                    <td className="px-6 py-3 text-gray-850">{tx.destination}</td>
                    <td className="px-6 py-3 text-gray-600">{tx.category || '—'}</td>
                    <td className="px-6 py-3 text-gray-500 text-xs">{formatDate(tx.createdAt)}</td>
                    <td className="px-6 py-3"><Badge status={tx.status}>{tx.status}</Badge></td>
                    <td className={`px-6 py-3 text-right font-medium ${
                      tx.type === 'credit' ? 'text-success' : 'text-danger'
                    }`}>
                      {formatNaira(tx.amountKobo)}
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
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
