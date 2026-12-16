'use client';

import { useRules, useActivateRule, usePauseRule, useDeleteRule, useCreateRule } from '@/hooks/use-rules';
import { useWallets } from '@/hooks/use-wallets';
import { useBeneficiaries } from '@/hooks/use-beneficiaries';
import { useDashboard } from '@/hooks/use-dashboard';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { formatNaira, formatDate, bpsToPercent } from '@/lib/format';
import { Plus, Edit2, Trash2, Pause, Play, Search, X, Wallet, Users } from 'lucide-react';
import { Pagination } from '@/components/ui/pagination';
import { AllocationValueInput } from '@/components/rules/allocation-value-input';
import { toast } from 'sonner';
import Link from 'next/link';
import { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';

export default function RulesPage() {
  const { data: rules, isLoading } = useRules();
  const { data: dashboard } = useDashboard();
  const { data: wallets } = useWallets();
  const { data: beneficiaries } = useBeneficiaries();
  const [filter, setFilter] = useState<'all' | 'ACTIVE' | 'PAUSED'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const activateRule = useActivateRule();
  const pauseRule = usePauseRule();
  const deleteRule = useDeleteRule();
  const createRule = useCreateRule();

  const [destType, setDestType] = useState<'WALLET' | 'BENEFICIARY'>('WALLET');
  const [destId, setDestId] = useState('');
  const [method, setMethod] = useState<'FIXED' | 'PERCENT'>('FIXED');

  const ruleForm = useForm({ defaultValues: { name: '', priority: '10', value: '' } });

  const filtered = rules?.filter((r) => filter === 'all' || r.status === filter) || [];

  const salaryKobo = dashboard?.salaryAccount?.availableBalanceKobo || dashboard?.latestSalary?.amountKobo || 0;

  /**
   * What this rule would take out of the salary shown above.
   *
   * A percentage rule carries no amount of its own, so reading `amountKobo`
   * reported it as ₦0 and left it out of the bar entirely.
   */
  const plannedKobo = (rule: { method: string; amountKobo?: number | null; percentage?: number | null }) =>
    rule.method === 'PERCENT'
      ? Math.round((salaryKobo * (rule.percentage || 0)) / 100)
      : rule.amountKobo || 0;

  const totalAllocated = rules
    ?.filter((r) => r.status === 'ACTIVE')
    .reduce((sum, r) => sum + plannedKobo(r), 0) || 0;
  const remaining = salaryKobo - totalAllocated;
  const percentAllocated = salaryKobo > 0 ? Math.round((totalAllocated / salaryKobo) * 100) : 0;

  const destinations = destType === 'WALLET'
    ? (wallets || []).map((w) => ({ value: w.id, label: `${w.name} (current bal: ${formatNaira(w.balanceKobo)})` }))
    : (beneficiaries || []).map((b) => ({ value: b.id, label: b.name }));

  const handleCreateRule = ruleForm.handleSubmit((data) => {
    const value = parseFloat(data.value);
    if (!value || !destId) return;
    if (method === 'PERCENT' && value > 100) {
      toast.error('A percentage cannot be more than 100');
      return;
    }
    createRule.mutate({
      name: data.name,
      priority: parseInt(data.priority),
      method,
      destinationType: destType,
      destinationId: destId,
      ...(method === 'FIXED'
        ? { amountKobo: Math.round(value * 100) }
        : { percentage: value }),
    }, {
      onSuccess: () => {
        setShowCreateModal(false);
        ruleForm.reset();
        setDestId('');
      },
    });
  });

  // Allocation bar segments
  const ruleSegments = (rules || [])
    .filter(r => r.status === 'ACTIVE' && plannedKobo(r) > 0)
    .map(r => ({
      name: (r.destination as any)?.name || r.name,
      pct: salaryKobo > 0 ? (plannedKobo(r) / salaryKobo) * 100 : 0,
    }));

  const segmentColors = ['bg-blue-500', 'bg-green-500', 'bg-amber-500', 'bg-purple-500', 'bg-red-400', 'bg-cyan-500'];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-850">Split Rules</h1>
          <p className="text-sm text-gray-400 mt-0.5">
            <Link href="/dashboard" className="text-primary-500 hover:text-primary-600">Dashboard</Link>
            {' / '}
            <span className="text-gray-500">Split Rules</span>
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="w-4 h-4 mr-1" /> Add New Rule
        </Button>
      </div>

      {/* Salary Overview Card */}
      <Card>
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-xs text-gray-400 mb-1">Monthly Salary Income</p>
            <p className="text-3xl font-bold text-gray-850 font-mono">{formatNaira(salaryKobo)}</p>
          </div>
          <div className="flex gap-8">
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-1">Total Allocated</p>
              <p className="text-lg font-semibold text-gray-850 font-mono">{formatNaira(totalAllocated)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 mb-1">Spend Account Remainder</p>
              <p className="text-lg font-semibold text-green-500 font-mono">{formatNaira(remaining)}</p>
            </div>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs text-gray-400 mb-2">
            <span>Allocation Progress</span>
            <span>{percentAllocated}% of Salary</span>
          </div>
          {/* Segmented bar */}
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden flex gap-0.5">
            {ruleSegments.map((seg, i) => (
              <div key={i} className={`h-full ${segmentColors[i % segmentColors.length]} rounded-full`} style={{ width: `${seg.pct}%` }} />
            ))}
          </div>
          {/* Legend */}
          {ruleSegments.length > 0 && (
            <div className="flex flex-wrap gap-4 mt-3">
              {ruleSegments.map((seg, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className={`w-2.5 h-2.5 rounded-full ${segmentColors[i % segmentColors.length]}`} />
                  <span className="text-xs text-gray-500">{seg.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Rules Table */}
      <Card padding={false}>
        <div className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-850">All Salary Rules</h2>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-200">
                <Search className="w-4 h-4 text-gray-400" />
                <input type="text" placeholder="Search" className="text-sm outline-none w-28 bg-transparent" />
              </div>
              <div className="flex items-center rounded-lg border border-gray-200 overflow-hidden text-sm">
                {(['all', 'ACTIVE', 'PAUSED'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-4 py-2 font-medium cursor-pointer transition-colors capitalize ${
                      filter === f ? 'bg-gray-100 text-gray-850' : 'text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {f}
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
                <th className="text-left text-xs font-medium text-gray-500 px-6 py-3 w-8">
                  <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                </th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Rule Name</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Destination</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Method</th>
                <th className="text-left text-xs font-medium text-gray-500 px-4 py-3">Date Created</th>
                <th className="text-right text-xs font-medium text-gray-500 px-4 py-3">Allocated This Month</th>
                <th className="text-center text-xs font-medium text-gray-500 px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center">
                  <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto" />
                </td></tr>
              ) : filtered.length ? (
                filtered.map((rule) => (
                  <tr key={rule.id} className="border-t border-gray-50 hover:bg-gray-50/50">
                    <td className="px-6 py-3.5">
                      <input type="checkbox" className="w-4 h-4 rounded border-gray-300" />
                    </td>
                    <td className="px-4 py-3.5 font-medium text-gray-850">{rule.name}</td>
                    <td className="px-4 py-3.5 text-gray-600">
                      {(rule.destination as any)?.name || '—'}
                    </td>
                    <td className="px-4 py-3.5 text-gray-600">
                      {rule.method === 'FIXED'
                        ? formatNaira(rule.amountKobo || 0)
                        : `${rule.percentage || 0}%`}
                    </td>
                    <td className="px-4 py-3.5 text-gray-500 text-xs">{formatDate(rule.createdAt)}</td>
                    <td className="px-4 py-3.5 text-right font-medium text-gray-850 font-mono">
                      {formatNaira(rule.allocatedThisMonthKobo || 0)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-center gap-1">
                        <Link href={`/rules/${rule.id}`} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                          <Edit2 className="w-3.5 h-3.5 text-gray-500" />
                        </Link>
                        {rule.status === 'ACTIVE' ? (
                          <button onClick={() => pauseRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                            <Pause className="w-3.5 h-3.5 text-gray-500" />
                          </button>
                        ) : (
                          <button onClick={() => activateRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                            <Play className="w-3.5 h-3.5 text-gray-500" />
                          </button>
                        )}
                        <button onClick={() => deleteRule.mutate(rule.id)} className="p-1.5 hover:bg-gray-100 rounded cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5 text-red-400" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No rules found. Create your first split rule to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={1}
          pageSize={filtered.length || 1}
          total={filtered.length}
          shown={filtered.length}
          noun="split rules"
        />
      </Card>

      {/* Create Split Rule Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowCreateModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-[520px] p-8 mx-4">
            <div className="flex items-center justify-between mb-2">
              <div />
              <button onClick={() => setShowCreateModal(false)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 cursor-pointer">
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold text-gray-850">Create Split Rule</h2>
              <p className="text-sm text-gray-500 mt-1">Configure automatic distribution of incoming funds according</p>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-5">
              {/* Rule Name + Priority */}
              <div className="grid grid-cols-5 gap-4">
                <div className="col-span-3">
                  <Input
                    label="Rule Name *"
                    placeholder="e.g Payment for gbese"
                    {...ruleForm.register('name')}
                  />
                </div>
                <div className="col-span-2">
                  <Select
                    label="Priority"
                    options={Array.from({ length: 10 }, (_, i) => ({
                      value: String(i + 1),
                      label: String(i + 1),
                    }))}
                    {...ruleForm.register('priority')}
                  />
                </div>
              </div>

              {/* Destination Type */}
              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-2">Destination Type *</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => { setDestType('WALLET'); setDestId(''); }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      destType === 'WALLET'
                        ? 'border-primary-500 bg-primary-50/30 ring-1 ring-primary-500/20'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${destType === 'WALLET' ? 'bg-gray-850' : 'bg-gray-100'}`}>
                      <Wallet className={`w-4 h-4 ${destType === 'WALLET' ? 'text-white' : 'text-gray-500'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-gray-850 block">Move to Wallet</span>
                      <span className="text-[11px] text-gray-400 truncate block">Internal budget, savings acc...</span>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      destType === 'WALLET' ? 'border-primary-500' : 'border-gray-300'
                    }`}>
                      {destType === 'WALLET' && <div className="w-2.5 h-2.5 rounded-full bg-primary-500" />}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setDestType('BENEFICIARY'); setDestId(''); }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                      destType === 'BENEFICIARY'
                        ? 'border-primary-500 bg-primary-50/30 ring-1 ring-primary-500/20'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${destType === 'BENEFICIARY' ? 'bg-gray-850' : 'bg-gray-100'}`}>
                      <Users className={`w-4 h-4 ${destType === 'BENEFICIARY' ? 'text-white' : 'text-gray-500'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium text-gray-850 block">Send to Beneficiary</span>
                      <span className="text-[11px] text-gray-400 truncate block">External bank payout</span>
                    </div>
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      destType === 'BENEFICIARY' ? 'border-primary-500' : 'border-gray-300'
                    }`}>
                      {destType === 'BENEFICIARY' && <div className="w-2.5 h-2.5 rounded-full bg-primary-500" />}
                    </div>
                  </button>
                </div>
              </div>

              {/* Destination select */}
              <Select
                label={destType === 'WALLET' ? 'Select Wallet *' : 'Select Beneficiary *'}
                options={destinations}
                placeholder="Choose destination"
                value={destId}
                onChange={(e) => setDestId(e.target.value)}
              />

              {/* Method toggle + value */}
              <div>
                <label className="block text-[13px] font-medium text-gray-700 mb-2">Allocation Method & Value *</label>
                <div className="flex gap-0 mb-3">
                  <button
                    type="button"
                    onClick={() => { setMethod('FIXED'); ruleForm.setValue('value', ''); }}
                    className={`px-4 py-2 text-sm font-medium cursor-pointer transition-colors rounded-l-lg border ${
                      method === 'FIXED'
                        ? 'bg-gray-850 text-white border-gray-850'
                        : 'bg-white text-gray-500 border-gray-200'
                    }`}
                  >
                    Fix Amount (₦)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMethod('PERCENT'); ruleForm.setValue('value', ''); }}
                    className={`px-4 py-2 text-sm font-medium cursor-pointer transition-colors rounded-r-lg border border-l-0 ${
                      method === 'PERCENT'
                        ? 'bg-gray-850 text-white border-gray-850'
                        : 'bg-white text-gray-500 border-gray-200'
                    }`}
                  >
                    Percentage (%)
                  </button>
                </div>
                <Controller
                  name="value"
                  control={ruleForm.control}
                  defaultValue=""
                  render={({ field }) => (
                    <AllocationValueInput
                      method={method}
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                    />
                  )}
                />
              </div>

              {/* Submit */}
              <Button type="submit" className="w-full" loading={createRule.isPending}>
                Activate Split Rule
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
