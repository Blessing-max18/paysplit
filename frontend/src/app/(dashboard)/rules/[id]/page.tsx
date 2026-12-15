'use client';

import { useParams, useRouter } from 'next/navigation';
import { useRule, useDeleteRule, useActivateRule, usePauseRule } from '@/hooks/use-rules';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate, bpsToPercent } from '@/lib/format';
import { ArrowLeft, Edit2, Trash2 } from 'lucide-react';
import Link from 'next/link';

export default function RuleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: rule, isLoading } = useRule(id);
  const deleteRule = useDeleteRule();
  const activateRule = useActivateRule();
  const pauseRule = usePauseRule();

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!rule) return <div className="text-center py-12 text-gray-500">Rule not found</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Split Rules</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
          {' / '}
          <Link href="/rules" className="text-primary-500 hover:text-primary-600">Split Rules</Link>
          {' / '}
          <span className="text-gray-500">{rule.name}</span>
        </p>
      </div>

      <Card padding={false}>
        {/* Top bar */}
        <div className="flex items-center justify-between p-6 pb-4">
          <div className="flex items-center gap-3">
            <button onClick={() => router.push('/rules')} className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer">
              <ArrowLeft className="w-5 h-5 text-gray-600" />
            </button>
            <div>
              <h2 className="text-lg font-semibold text-gray-850">{rule.name}</h2>
              <Badge status={rule.status} className="mt-1">{rule.status}</Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg cursor-pointer border border-gray-200">
              <Edit2 className="w-4 h-4" />
              Edit Rule
            </button>
          </div>
        </div>

        {/* Details grid */}
        <div className="grid grid-cols-2 gap-4 px-6 pb-6">
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Destination</p>
            <p className="text-sm font-semibold text-gray-850">{(rule.destination as any)?.name || '—'}</p>
            <p className="text-xs text-gray-400 mt-0.5">{rule.destinationType === 'WALLET' ? 'Wallet' : 'Beneficiary'}</p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Allocation Method/Value</p>
            <p className="text-xl font-bold text-gray-850">
              {rule.method === 'FIXED' ? formatNaira(rule.amountKobo || 0) : `${rule.percentage || 0}%`}
            </p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Priority</p>
            <p className="text-sm font-semibold text-gray-850">{rule.priority}</p>
          </div>
          <div className="border border-gray-200 rounded-xl p-4">
            <p className="text-xs text-gray-500 mb-1">Date Created</p>
            <p className="text-sm font-semibold text-gray-850">{formatDate(rule.createdAt)}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6">
          {rule.status === 'ACTIVE' ? (
            <Button variant="outline" onClick={() => pauseRule.mutate(id)}>
              Pause Rule
            </Button>
          ) : (
            <Button onClick={() => activateRule.mutate(id)}>
              Activate Rule
            </Button>
          )}
          <button
            onClick={() => {
              if (confirm('Delete this rule?')) deleteRule.mutate(id, { onSuccess: () => router.push('/rules') });
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 rounded-lg cursor-pointer border border-red-200"
          >
            <Trash2 className="w-4 h-4" />
            Delete Rule
          </button>
        </div>
      </Card>
    </div>
  );
}
