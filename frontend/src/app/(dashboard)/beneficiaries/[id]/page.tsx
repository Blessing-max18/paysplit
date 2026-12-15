'use client';

import { useParams, useRouter } from 'next/navigation';
import { useBeneficiary, useDeleteBeneficiary } from '@/hooks/use-beneficiaries';
import { useTransactions } from '@/hooks/use-transactions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate } from '@/lib/format';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, Copy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

export default function BeneficiaryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: beneficiary, isLoading } = useBeneficiary(id);
  const deleteBeneficiary = useDeleteBeneficiary();
  const { data: transactions } = useTransactions({});
  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!beneficiary) return <div className="text-center py-12 text-gray-500">Beneficiary not found</div>;

  const copyAccountNumber = () => {
    navigator.clipboard.writeText(beneficiary.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
              <p className="text-3xl font-bold text-gray-850 font-mono">{formatNaira(261000000)}</p>
              <p className="text-xs text-gray-400 mt-1">Cumulative salary split</p>
            </div>

            {/* Linked Rule */}
            <div>
              <h3 className="text-base font-semibold text-gray-850 mb-3">Linked Rule</h3>
              <div className="border border-gray-200 rounded-xl p-5">
                <p className="text-xs text-gray-500 mb-1">Allocation Method & Value</p>
                <p className="text-xl font-bold text-gray-850 mb-4">20%</p>
                <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-primary-500 border border-primary-200 rounded-lg hover:bg-primary-50 cursor-pointer">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M1 4v6a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2H3a2 2 0 00-2 2z" />
                    <path d="M1 6l7 4 7-4" />
                  </svg>
                  Reconfigure Rule
                </button>
                <p className="text-xs text-gray-400 mt-3">Last Modified: Nov, 21 2025</p>
              </div>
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
                <p className="text-sm font-semibold text-gray-850">{beneficiary.name}</p>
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
                  <p className="text-sm text-gray-600">{beneficiary.narration || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse'}</p>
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
                  {[...Array(10)].map((_, i) => (
                    <tr key={i} className="border-t border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-3"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></td>
                      <td className="px-3 py-3 text-sm text-gray-600 font-mono text-xs">PAY-20261025-9901</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center bg-blue-50">
                            <ArrowUpRight className="w-3 h-3 text-primary-500" />
                          </div>
                          <span className="text-xs text-gray-850 truncate max-w-[100px]">Transfer from Tal...</span>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className="inline-flex px-2 py-0.5 rounded border border-gray-200 text-xs text-gray-600">Salary</span>
                      </td>
                      <td className="px-3 py-3 text-xs text-gray-500 whitespace-nowrap">Nov 21, 2025...</td>
                      <td className="px-3 py-3"><Badge status="success">Success</Badge></td>
                      <td className="px-3 py-3 text-right font-medium font-mono text-xs text-red-500">-₦850,000</td>
                      <td className="px-3 py-3">
                        <ArrowDownLeft className="w-3.5 h-3.5 text-gray-400" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
