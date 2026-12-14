'use client';

import { useRules } from '@/hooks/use-rules';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { formatNaira, formatDate, bpsToPercent } from '@/lib/format';
import { Plus, Edit2, Trash2, Pause, Play } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useActivateRule, usePauseRule, useDeleteRule } from '@/hooks/use-rules';

export default function RulesPage() {
  const { data: rules, isLoading } = useRules();
  const { data: dashboard } = useDashboard();
  const [filter, setFilter] = useState<'all' | 'active' | 'paused'>('all');
  const activateRule = useActivateRule();
  const pauseRule = usePauseRule();
  const deleteRule = useDeleteRule();

  const filtered = rules?.filter((r) => filter === 'all' || r.status === filter) || [];

  const totalAllocated = rules
    ?.filter((r) => r.status === 'active')
    .reduce((sum, r) => sum + (r.amountKobo || 0), 0) || 0;

  const salaryKobo = dashboard?.salaryBalanceKobo || 0;
  const remaining = salaryKobo - totalAllocated;
  const percentAllocated = salaryKobo > 0 ? Math.round((totalAllocated / salaryKobo) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Split Rules</h1>
          <p className="text-sm text-gray-500">Dashboard &gt; Split Rules</p>
        </div>
        <Link href="/rules/new">
          <Button size="sm">
            <Plus className="w-4 h-4 mr-1" /> Add New Rule
          </Button>
        </Link>
      </div>

      <Card className="bg-primary-850 text-white">
        <div className="flex items-center justify-between mb-2">
          <div>
            <p className="text-xs text-primary-200">Monthly Salary Income</p>
            <p className="text-2xl font-bold">{formatNaira(salaryKobo)}</p>
          </div>
          <div className="text-right">
            <div className="flex gap-6">
              <div>
                <p className="text-xs text-primary-200">Total Allocated</p>
                <p className="text-sm font-semibold">{formatNaira(totalAllocated)}</p>
              </div>
              <div>
                <p className="text-xs text-primary-200">Spend Account Remainder</p>
                <p className="text-sm font-semibold text-success">{formatNaira(remaining)}</p>
              </div>
            </div>
          </div>
        </div>
        <div>
          <p className="text-xs text-primary-200 mb-1">Allocation Progress {percentAllocated}% of Salary</p>
          <div className="h-2 bg-primary-700 rounded-full overflow-hidden">
            <div className="h-full bg-primary-400 rounded-full" style={{ width: `${percentAllocated}%` }} />
          </div>
        </div>
      </Card>

      <Card padding={false}>
        <div className="p-6 pb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-850">All Salary Rules</h2>
          <div className="flex items-center gap-2">
            {(['all', 'active', 'paused'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors capitalize cursor-pointer ${
                  filter === f ? 'bg-primary-50 text-primary-600' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-t border-gray-100">
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Rule Name</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Destination</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Method</th>
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3">Date Created</th>
                <th className="text-right text-xs font-medium text-gray-500 px-6 py-3">Allocated This Month</th>
                <th className="text-center text-xs font-medium text-gray-500 px-6 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : filtered.length ? (
                filtered.map((rule) => (
                  <tr key={rule.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3 font-medium text-gray-850">{rule.name}</td>
                    <td className="px-6 py-3 text-gray-600">
                      {rule.wallet?.name || rule.beneficiary?.name || '—'}
                    </td>
                    <td className="px-6 py-3 text-gray-600">
                      {rule.method === 'fixed'
                        ? formatNaira(rule.amountKobo || 0)
                        : bpsToPercent(rule.percentBps || 0)}
                    </td>
                    <td className="px-6 py-3 text-gray-500 text-xs">{formatDate(rule.createdAt)}</td>
                    <td className="px-6 py-3 text-right font-medium text-gray-850">
                      {formatNaira(rule.amountKobo || 0)}
                    </td>
                    <td className="px-6 py-3">
                      <div className="flex items-center justify-center gap-1">
                        <Link href={`/rules/${rule.id}`} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                        </Link>
                        {rule.status === 'active' ? (
                          <button onClick={() => pauseRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                            <Pause className="w-3.5 h-3.5 text-gray-500" />
                          </button>
                        ) : (
                          <button onClick={() => activateRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                            <Play className="w-3.5 h-3.5 text-gray-500" />
                          </button>
                        )}
                        <button onClick={() => deleteRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5 text-danger" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                    No rules found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
