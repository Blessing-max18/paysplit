'use client';

import { useParams, useRouter } from 'next/navigation';
import { useWallet, useDeleteWallet, useMoveToSalary } from '@/hooks/use-wallets';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatNaira } from '@/lib/format';
import { ArrowLeft, Edit2, Trash2 } from 'lucide-react';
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

  const progress = wallet.targetKobo
    ? Math.min(100, Math.round((wallet.balanceKobo / wallet.targetKobo) * 100))
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">{wallet.name}</h1>
          <p className="text-sm text-gray-500">Dashboard &gt; Destinations &gt; {wallet.name}</p>
        </div>
        <div className="ml-auto flex gap-2">
          <Link href={`/rules/new?walletId=${id}`}>
            <Button size="sm" variant="outline">Create/Edit Rule</Button>
          </Link>
          <Button size="sm" variant="outline" onClick={() => setShowMoveModal(true)}>
            Move to Salary
          </Button>
          <button onClick={handleDelete} className="p-2 hover:bg-red-50 rounded-lg cursor-pointer">
            <Trash2 className="w-4 h-4 text-danger" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <p className="text-xs text-gray-500">Available Balance</p>
          <p className="text-xl font-bold text-gray-850">{formatNaira(wallet.balanceKobo)}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Total Allocated</p>
          <p className="text-xl font-bold text-gray-850">{formatNaira(wallet.balanceKobo)}</p>
        </Card>
        <Card>
          <p className="text-xs text-gray-500">Total Moved back</p>
          <p className="text-xl font-bold text-gray-850">{formatNaira(0)}</p>
        </Card>
        {wallet.targetKobo && (
          <Card>
            <p className="text-xs text-gray-500">Goal Progress Target</p>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-primary-500 rounded-full" style={{ width: `${progress}%` }} />
              </div>
              <span className="text-sm font-semibold text-gray-850">{progress}%</span>
            </div>
          </Card>
        )}
      </div>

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
