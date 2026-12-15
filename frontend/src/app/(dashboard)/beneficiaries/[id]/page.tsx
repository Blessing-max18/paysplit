'use client';

import { useParams, useRouter } from 'next/navigation';
import { useBeneficiary, useDeleteBeneficiary } from '@/hooks/use-beneficiaries';
import { useTransactions } from '@/hooks/use-transactions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate } from '@/lib/format';
import { ArrowLeft, ArrowUpRight, Copy } from 'lucide-react';
import Link from 'next/link';
import { toast } from 'sonner';

export default function BeneficiaryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: beneficiary, isLoading } = useBeneficiary(id);
  const deleteBeneficiary = useDeleteBeneficiary();
  const { data: transactions } = useTransactions({});

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!beneficiary) return <div className="text-center py-12 text-gray-500">Beneficiary not found</div>;

  const last4 = beneficiary.accountNumberLast4 || beneficiary.accountNumber?.slice(-4);
  const transfers = (Array.isArray(transactions) ? transactions : (transactions as any)?.data || [])
    .filter((t: any) => t.beneficiary?.accountNumberLast4 === last4);
  const totalAllocated = transfers.reduce((s: number, t: any) => s + (t.amountKobo || 0), 0);

  const copyAccountNumber = () => {
    navigator.clipboard.writeText(beneficiary.accountNumber);
    toast.success('Account number copied');
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Destinations</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
          {' / '}
          <Link href="/wallets" className="text-primary-500 hover:text-primary-600">Destinations</Link>
          {' / '}
          <span className="text-gray-500">{beneficiary.name}</span>
        </p>
      </div>

      {/* Main card */}
      <Card padding={false}>
        {/* Header */}
        <div className="flex items-center gap-3 p-6 pb-4">
          <button onClick={() => router.push('/wallets')} className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h2 className="text-lg font-semibold text-gray-850">{beneficiary.name}</h2>
        </div>

        {/* Two column layout */}
        <div className="flex gap-6 px-6 pb-6">
          {/* Left column - Info */}
          <div className="w-[340px] shrink-0 space-y-5">
            {/* Total Allocated Card */}
            <div className="border border-gray-200 rounded-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-gray-500">Total Allocated</span>
                <svg className="w-4 h-4 text-gray-400" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M6 4l4 4-4 4" />
                </svg>
              </div>
              <p className="text-3xl font-bold text-gray-850 font-mono">{formatNaira(totalAllocated)}</p>
              <p className="text-xs text-gray-400 mt-1">Cumulative transfers</p>
            </div>

            {/* Linked Rule */}
            <div>
              <h3 className="text-base font-semibold text-gray-850 mb-3">Split Rules</h3>
              <Link href="/rules" className="block border border-dashed border-gray-200 rounded-xl p-5 text-center text-sm text-gray-500 hover:border-primary-300 hover:text-primary-600 transition-colors">
                Manage split rules for this destination
              </Link>
            </div>

            {/* Account Details */}
            <div className="border border-gray-200 rounded-xl p-5 space-y-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">Account Number:</p>
                <div className="flex items-center justify-between">
                  <p className="text-3xl font-bold text-gray-850 font-mono">{beneficiary.accountNumber}</p>
                  <button onClick={copyAccountNumber} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
                    <Copy className="w-4 h-4 text-gray-400" />
                  </button>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Account Name:</p>
                <p className="text-sm font-semibold text-gray-850">{beneficiary.accountName || beneficiary.name}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Bank Name:</p>
                <p className="text-sm font-semibold text-gray-850">{beneficiary.bankName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Category:</p>
                <p className="text-sm font-semibold text-gray-850">{beneficiary.category}</p>
              </div>
              {beneficiary.narration && (
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Narration:</p>
                  <p className="text-sm text-gray-600">{beneficiary.narration}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right column - Transfer History */}
          <div className="flex-1 border border-gray-200 rounded-xl overflow-hidden">
            <div className="p-5 pb-3">
              <h3 className="text-base font-semibold text-gray-850">Transfer History</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-t border-gray-100">
                    <th className="text-left text-xs font-medium text-gray-500 px-5 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Reference</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Destination</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Category</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Date</th>
                    <th className="text-left text-xs font-medium text-gray-500 px-3 py-3">Status</th>
                    <th className="text-right text-xs font-medium text-gray-500 px-3 py-3">Amount</th>
                    <th className="px-3 py-3 w-8" />
                  </tr>
                </thead>
                <tbody>
                  {transfers.length > 0 ? (
                    transfers.map((t: any) => (
                      <tr key={t.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                        <td className="px-5 py-3"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                        <td className="px-3 py-3 text-sm text-gray-600 font-mono text-xs">{t.id.slice(0, 12)}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full flex items-center justify-center bg-blue-50">
                              <ArrowUpRight className="w-3 h-3 text-primary-500" />
                            </div>
                            <span className="text-xs text-gray-850 truncate max-w-[120px]">{t.beneficiary?.name || beneficiary.name}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded border border-gray-200 text-xs text-gray-600">{beneficiary.category}</span>
                        </td>
                        <td className="px-3 py-3 text-xs text-gray-500 whitespace-nowrap">{formatDate(t.createdAt)}</td>
                        <td className="px-3 py-3"><Badge status={t.status === 'COMPLETED' ? 'success' : t.status.toLowerCase()}>{t.status}</Badge></td>
                        <td className="px-3 py-3 text-right font-medium font-mono text-xs text-red-500">-{formatNaira(t.amountKobo)}</td>
                        <td className="px-3 py-3" />
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-5 py-12 text-center text-gray-500 text-sm">
                        No transfers yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
