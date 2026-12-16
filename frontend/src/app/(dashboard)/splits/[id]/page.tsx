'use client';

import { useParams, useRouter } from 'next/navigation';
import { useSplit } from '@/hooks/use-splits';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate } from '@/lib/format';
import { ArrowLeft } from 'lucide-react';

export default function SplitDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: split, isLoading } = useSplit(id);

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!split) return <div className="text-center py-12 text-gray-500">Split not found</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-2xl font-semibold text-gray-850">Split Execution</h1>
        <Badge status={split.status === 'SUCCESSFUL' ? 'success' : split.status.toLowerCase()}>{split.status}</Badge>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card><p className="text-xs text-gray-500">Salary Amount</p><p className="text-xl font-bold">{formatNaira(split.baseKobo)}</p></Card>
        <Card><p className="text-xs text-gray-500">Total Allocated</p><p className="text-xl font-bold">{formatNaira(split.allocatedKobo)}</p></Card>
        <Card><p className="text-xs text-gray-500">Remaining</p><p className="text-xl font-bold">{formatNaira(split.remainingKobo)}</p></Card>
      </div>

      <Card padding={false}>
        <div className="p-6 pb-3"><h2 className="text-sm font-semibold text-gray-850">Breakdown</h2></div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-t border-gray-100">
              <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Rule</th>
              <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Destination</th>
              <th className="text-right text-xs font-medium text-gray-500 px-6 py-3">Requested</th>
              <th className="text-right text-xs font-medium text-gray-500 px-6 py-3">Actual</th>
              <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {split.allocations?.map((item) => (
              <tr key={item.id} className="border-t border-gray-50">
                <td className="px-6 py-3 font-medium text-gray-850">{item.ruleName}</td>
                <td className="px-6 py-3 text-gray-600">{item.destinationName}</td>
                <td className="px-6 py-3 text-right">{formatNaira(item.requestedKobo)}</td>
                <td className="px-6 py-3 text-right font-medium">{formatNaira(item.amountKobo)}</td>
                <td className="px-6 py-3">
                  <Badge status={item.status === 'SUCCESS' ? 'success' : item.status.toLowerCase()}>
                    {item.status.replace(/_/g, ' ')}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
