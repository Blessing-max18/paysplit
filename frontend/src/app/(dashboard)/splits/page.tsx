'use client';

import { useSplits, useRunSplit } from '@/hooks/use-splits';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate } from '@/lib/format';
import { Play, ChevronRight } from 'lucide-react';
import Link from 'next/link';

export default function SplitsPage() {
  const { data: splits, isLoading } = useSplits();
  const runSplit = useRunSplit();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Split Executions</h1>
          <p className="text-sm text-gray-500">Dashboard &gt; Splits</p>
        </div>
        <Button size="sm" onClick={() => runSplit.mutate()} loading={runSplit.isPending}>
          <Play className="w-4 h-4 mr-1" /> Run Now
        </Button>
      </div>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Date</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Salary Amount</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Allocated</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Remaining</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Status</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : splits?.length ? (
                splits.map((split) => (
                  <tr key={split.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3 text-gray-850">{formatDate(split.createdAt)}</td>
                    <td className="px-6 py-3 font-medium">{formatNaira(split.salaryAmountKobo)}</td>
                    <td className="px-6 py-3">{formatNaira(split.totalAllocatedKobo)}</td>
                    <td className="px-6 py-3">{formatNaira(split.remainingKobo)}</td>
                    <td className="px-6 py-3"><Badge status={split.status === 'COMPLETED' ? 'success' : split.status.toLowerCase()}>{split.status}</Badge></td>
                    <td className="px-6 py-3">
                      <Link href={`/splits/${split.id}`}><ChevronRight className="w-4 h-4 text-gray-400" /></Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">No split executions yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
