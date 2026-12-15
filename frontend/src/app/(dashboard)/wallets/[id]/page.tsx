'use client';

import { useParams, useRouter } from 'next/navigation';
import { useWallet, useDeleteWallet, useMoveToSalary } from '@/hooks/use-wallets';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatNaira } from '@/lib/format';
import { ArrowLeft, Edit2, ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';

export default function WalletDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: wallet, isLoading } = useWallet(id);
  const deleteWallet = useDeleteWallet();
  const moveToSalary = useMoveToSalary();
  const [showMoveModal, setShowMoveModal] = useState(false);
  const [moveAmount, setMoveAmount] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'allocated' | 'moved'>('all');

  if (isLoading) {
    return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  }

  if (!wallet) {
    return <div className="text-center py-12 text-gray-500">Wallet not found</div>;
  }

  const handleDelete = () => {
    if (confirm('Are you sure you want to delete this wallet?')) {
      deleteWallet.mutate(id, { onSuccess: () => router.push('/wallets') });
    }
  };

  const handleMove = () => {
    const kobo = Math.round(parseFloat(moveAmount) * 100);
    if (kobo > 0) {
      moveToSalary.mutate({ walletId: id, amountKobo: kobo }, {
        onSuccess: () => { setShowMoveModal(false); setMoveAmount(''); },
      });
    }
  };

  const targetKobo = wallet.targetKobo || 0;
  const progress = wallet.targetProgressPercent ?? (targetKobo > 0 ? Math.min(100, Math.round((wallet.balanceKobo / targetKobo) * 100)) : 0);
  const linkedRule = wallet.rule;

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
          <span className="text-gray-500">{wallet.name}</span>
        </p>
      </div>

      {/* Main card */}
      <Card padding={false}>
        {/* Header row */}
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/wallets')} className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <h2 className="text-lg font-semibold text-gray-850">{wallet.name}</h2>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer">
              <Edit2 className="w-4 h-4" />
              Edit Wallet
            </button>
            <button
              onClick={() => setShowMoveModal(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-500 hover:bg-primary-600 rounded-lg cursor-pointer"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12L12 4M12 4H6M12 4V10" />
              </svg>
              Move
            </button>
          </div>
        </div>

        {/* Stat cards row */}
        <div className="grid grid-cols-4 gap-4 px-6 pb-6">
          <div className="border border-gray-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">Available Balance</span>
              <ChevronRight className="w-4 h-4 text-gray-400" />
            </div>
            <p className="text-2xl font-bold text-gray-850 font-mono">{formatNaira(wallet.balanceKobo)}</p>
            <p className="text-xs text-gray-400 mt-1">Available in wallet</p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">Target</span>
            </div>
            <p className="text-2xl font-bold text-gray-850 font-mono">{targetKobo > 0 ? formatNaira(targetKobo) : '—'}</p>
            <p className="text-xs text-gray-400 mt-1">Savings goal</p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm text-gray-500">Category</span>
            </div>
            <p className="text-2xl font-bold text-gray-850 capitalize">{wallet.category?.toLowerCase() || '—'}</p>
            <p className="text-xs text-gray-400 mt-1">Wallet type</p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <div className="mb-3">
              <span className="text-sm text-gray-500">Goal Progress Target</span>
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
              <span>Target: {formatNaira(targetKobo)}</span>
              <span className="font-semibold text-primary-500">{progress}%</span>
            </div>
            <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden relative">
              <div className="h-full bg-gray-850 rounded-full relative" style={{ width: `${progress}%` }}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-5 h-5 bg-gray-500 rounded-full border-2 border-white shadow" />
              </div>
            </div>
          </div>
        </div>

        {/* Linked Rule section */}
        <div className="px-6 pb-6">
          <h3 className="text-base font-semibold text-gray-850 mb-3">Linked Rule</h3>
          {linkedRule ? (
            <div className="border border-gray-200 rounded-xl p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-500 mb-1">Allocation Method/Value</p>
                <p className="text-xl font-bold text-gray-850">
                  {linkedRule.method === 'PERCENT' ? `${linkedRule.percentage || 0}%` : formatNaira(linkedRule.amountKobo || 0)}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-400">Status: {linkedRule.status}</span>
                <Link href={`/rules/${linkedRule.id}`} className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-500 border border-primary-200 rounded-lg hover:bg-primary-50 cursor-pointer">
                  Reconfigure Rule
                </Link>
              </div>
            </div>
          ) : (
            <Link href="/rules/new" className="block border border-dashed border-gray-200 rounded-xl p-5 text-center text-sm text-gray-500 hover:border-primary-300 hover:text-primary-600 transition-colors">
              No rule linked to this wallet — create a split rule
            </Link>
          )}
        </div>

        {/* Transaction History */}
        <div className="px-6 pb-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-850">Wallet Transaction History</h3>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                <Search className="w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
              </div>
              <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                {([['all', 'All'], ['allocated', 'Allocated'], ['moved', 'Moved']] as const).map(([key, label]) => (
                  <button key={key} onClick={() => setActivityFilter(key as typeof activityFilter)}
                    className={`px-4 py-2 font-medium cursor-pointer transition-colors ${activityFilter === key ? 'bg-gray-100 text-gray-850' : 'text-gray-500 hover:bg-gray-50'}`}>
                    {label}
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
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8"><input type="checkbox" className="w-4 h-4 rounded border-gray-300" /></th>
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
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-gray-500 text-sm">
                  No transactions yet
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Move to Salary Modal */}
      <Modal open={showMoveModal} onClose={() => setShowMoveModal(false)} title="Move to Salary Account">
        <div className="space-y-4">
          <Input
            label="Amount (₦)"
            type="number"
            placeholder="Enter amount"
            value={moveAmount}
            onChange={(e) => setMoveAmount(e.target.value)}
          />
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setShowMoveModal(false)}>Cancel</Button>
            <Button className="flex-1" onClick={handleMove} loading={moveToSalary.isPending}>Confirm</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
