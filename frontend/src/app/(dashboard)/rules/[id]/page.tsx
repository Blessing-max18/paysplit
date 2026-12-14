'use client';

import { useParams, useRouter } from 'next/navigation';
import { useRule, useDeleteRule, useActivateRule, usePauseRule } from '@/hooks/use-rules';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate, bpsToPercent } from '@/lib/format';
import { ArrowLeft } from 'lucide-react';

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
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-gray-850">{rule.name}</h1>
          <Badge status={rule.status}>{rule.status}</Badge>
        </div>
      </div>

      <Card>
        <dl className="space-y-4">
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Destination</dt>
            <dd className="text-sm font-medium text-gray-850">{rule.wallet?.name || rule.beneficiary?.name}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Method</dt>
            <dd className="text-sm font-medium text-gray-850">
              {rule.method === 'fixed' ? formatNaira(rule.amountKobo || 0) : bpsToPercent(rule.percentBps || 0)}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Priority</dt>
            <dd className="text-sm font-medium text-gray-850">{rule.priority}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Created</dt>
            <dd className="text-sm text-gray-600">{formatDate(rule.createdAt)}</dd>
          </div>
        </dl>
      </Card>

      <div className="flex gap-3">
        {rule.status === 'active' ? (
          <Button variant="outline" onClick={() => pauseRule.mutate(id)}>Pause Rule</Button>
        ) : (
          <Button onClick={() => activateRule.mutate(id)}>Activate Rule</Button>
        )}
        <Button
          variant="danger"
          onClick={() => {
            if (confirm('Delete this rule?')) deleteRule.mutate(id, { onSuccess: () => router.push('/rules') });
          }}
        >
          Delete Rule
        </Button>
      </div>
    </div>
  );
}
