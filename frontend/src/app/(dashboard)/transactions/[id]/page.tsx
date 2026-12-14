'use client';

import { useParams, useRouter } from 'next/navigation';
import { useTransaction } from '@/hooks/use-transactions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate } from '@/lib/format';
import { ArrowLeft, Download } from 'lucide-react';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: tx, isLoading } = useTransaction(id);

  const handleExport = async () => {
    try {
      const res = await api.get(`/transactions/${id}/receipt?format=pdf`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download receipt');
    }
  };

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!tx) return <div className="text-center py-12 text-gray-500">Transaction not found</div>;

  return (
    <div className="max-w-md mx-auto space-y-6">
      <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
        <ArrowLeft className="w-5 h-5 text-gray-600" />
      </button>

      <Card className="text-center">
        <p className="text-xs text-gray-500 mb-1">Total Transacted Amount</p>
        <p className="text-3xl font-bold text-gray-850 mb-2">{formatNaira(tx.amountKobo)}</p>
        <Badge status={tx.status}>{tx.status}</Badge>

        <div className="mt-6 space-y-3 text-left">
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">Recipient / Destination</span>
            <span className="text-sm font-medium text-gray-850">{tx.destination}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">Destination Type</span>
            <span className="text-sm font-medium text-gray-850">{tx.type}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">Timestamp</span>
            <span className="text-sm text-gray-600">{formatDate(tx.createdAt)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-gray-500">Settlement Reference</span>
            <span className="text-sm text-gray-600 font-mono text-xs">Ref: {tx.reference}</span>
          </div>
        </div>

        <div className="border-t border-gray-100 mt-4 pt-4">
          <button onClick={handleExport} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-850 mx-auto cursor-pointer">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </Card>
    </div>
  );
}
