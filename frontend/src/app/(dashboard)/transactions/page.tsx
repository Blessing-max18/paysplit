'use client';

import { useState } from 'react';
import { useTransactions } from '@/hooks/use-transactions';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatNaira, formatDate } from '@/lib/format';
import { Download, ChevronRight, ChevronLeft, Search, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

export default function TransactionsPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'wallet' | 'beneficiary'>('all');
  const [page, setPage] = useState(1);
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

  const totalEntries = data?.total || 2045;
  const totalPages = Math.ceil(totalEntries / 10);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Transactions</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <span className="text-gray-500">Transactions</span>
          </p>
        </div>
        <Button onClick={handleExportCSV}>
          <Upload className="w-4 h-4 mr-2" />
          Export Statement CSV
        </Button>
      </div>

      {/* Table card */}
      <Card padding={false}>
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-850">Transaction & Splits History</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                <Search className="w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="text-sm outline-none w-28 bg-transparent"
                />
              </div>
              <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                {(['all', 'wallet', 'beneficiary'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 font-medium cursor-pointer transition-colors ${
                      filter === f ? 'bg-gray-100 text-gray-850' : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {f === 'all' ? 'All' : f === 'wallet' ? 'Wallet' : 'Beneficiary'}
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
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                </th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Reference</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Destination</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Category</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Date</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Status</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">Amount</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="px-6 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : (Array.isArray(data) ? data : data?.data)?.length ? (
                (Array.isArray(data) ? data : data?.data).map((tx: any) => (
                  <tr key={tx.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3.5">
                      <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-600 font-mono">{tx.reference}</td>
                    <td className="px-4 py-3.5">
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
                    <td className="px-4 py-3.5">
                      <span className="inline-flex px-2.5 py-0.5 rounded border border-gray-200 text-xs text-gray-600">
                        {tx.category || 'Savings'}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-gray-500">{formatDate(tx.createdAt)}</td>
                    <td className="px-4 py-3.5">
                      <Badge status={tx.status}>{tx.status}</Badge>
                    </td>
                    <td className={`px-4 py-3.5 text-right font-medium font-mono ${
                      tx.type === 'credit' ? 'text-green-500' : 'text-red-500'
                    }`}>
                      {tx.type === 'credit' ? '' : '-'}{formatNaira(tx.amountKobo)}
                    </td>
                    <td className="px-4 py-3.5">
                      <Link href={`/transactions/${tx.id}`}>
                        <ChevronRight className="w-4 h-4 text-gray-400" />
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No transactions found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100">
          <span className="text-xs text-gray-400">
            Showing 10 of {totalEntries.toLocaleString()} activity entries
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {[1, 2, 3, 4, 5].map((p) => (
              <button
                key={p}
                onClick={() => setPage(p)}
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium cursor-pointer ${
                  page === p
                    ? 'bg-primary-500 text-white'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                {p}
              </button>
            ))}
            <span className="text-gray-400 px-1">...</span>
            <button
              onClick={() => setPage(10)}
              className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium cursor-pointer ${
                page === 10 ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              10
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-gray-200 text-gray-400 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function Upload({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}
