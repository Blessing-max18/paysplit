'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateRule } from '@/hooks/use-rules';
import { useWallets } from '@/hooks/use-wallets';
import { useBeneficiaries } from '@/hooks/use-beneficiaries';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { AllocationValueInput } from '@/components/rules/allocation-value-input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useState, Suspense } from 'react';
import { ArrowLeft, Wallet, Users } from 'lucide-react';
import Link from 'next/link';

const schema = z.object({
  name: z.string().min(1, 'Rule name is required'),
  priority: z.number().min(1).max(100),
  method: z.enum(['FIXED', 'PERCENT']),
  value: z.number().positive('Enter a valid amount'),
}).refine((d) => d.method !== 'PERCENT' || d.value <= 100, {
  message: 'A percentage cannot be more than 100',
  path: ['value'],
});

function NewRuleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedWalletId = searchParams.get('walletId');
  const preselectedBeneficiaryId = searchParams.get('beneficiaryId');
  const createRule = useCreateRule();
  const { data: wallets } = useWallets();
  const { data: beneficiaries } = useBeneficiaries();

  const [destType, setDestType] = useState<'WALLET' | 'BENEFICIARY'>(
    preselectedBeneficiaryId ? 'BENEFICIARY' : 'WALLET'
  );
  const [destId, setDestId] = useState(preselectedWalletId || preselectedBeneficiaryId || '');

  const { register, handleSubmit, watch, setValue, control, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 10, method: 'FIXED' },
  });

  const method = watch('method');

  /**
   * ₦250,000 is not 250,000%. Carrying the old number across the toggle is how
   * a fixed amount silently became a nonsense percentage.
   */
  const switchMethod = (next: 'FIXED' | 'PERCENT') => {
    setValue('method', next);
    setValue('value', undefined as unknown as number);
  };

  const onSubmit = (data: z.infer<typeof schema>) => {
    createRule.mutate({
      name: data.name,
      priority: data.priority,
      method: data.method,
      destinationType: destType,
      destinationId: destId,
      ...(data.method === 'FIXED'
        ? { amountKobo: Math.round(data.value * 100) }
        : { percentage: data.value }),
    }, {
      onSuccess: () => router.push('/rules'),
    });
  };

  const destinations = destType === 'WALLET'
    ? (wallets || []).map((w) => ({ value: w.id, label: w.name }))
    : (beneficiaries || []).map((b) => ({ value: b.id, label: b.name }));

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
          <span className="text-gray-500">Create New Rule</span>
        </p>
      </div>

      <Card>
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.back()} className="p-1 hover:bg-gray-100 rounded-lg cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-gray-850">Create Split Rule</h2>
            <p className="text-sm text-gray-500">Configure automatic distribution of incoming salary.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Rule name + Priority */}
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Rule Name *"
              placeholder="e.g. Rent Payment"
              error={errors.name?.message}
              {...register('name')}
            />
            <Select
              label="Priority"
              options={Array.from({ length: 10 }, (_, i) => ({
                value: String(i + 1),
                label: `${i + 1}${i === 0 ? ' (Highest)' : i === 9 ? ' (Lowest)' : ''}`,
              }))}
              {...register('priority', { valueAsNumber: true })}
            />
          </div>

          {/* Destination Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Destination Type *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => { setDestType('WALLET'); setDestId(''); }}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  destType === 'WALLET'
                    ? 'border-primary-500 bg-primary-50/50 ring-1 ring-primary-500/20'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${destType === 'WALLET' ? 'bg-primary-100' : 'bg-gray-100'}`}>
                    <Wallet className={`w-5 h-5 ${destType === 'WALLET' ? 'text-primary-600' : 'text-gray-500'}`} />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-850 block">Move to Wallet</span>
                    <span className="text-xs text-gray-500">Budget, savings, emergency</span>
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => { setDestType('BENEFICIARY'); setDestId(''); }}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                  destType === 'BENEFICIARY'
                    ? 'border-primary-500 bg-primary-50/50 ring-1 ring-primary-500/20'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${destType === 'BENEFICIARY' ? 'bg-primary-100' : 'bg-gray-100'}`}>
                    <Users className={`w-5 h-5 ${destType === 'BENEFICIARY' ? 'text-primary-600' : 'text-gray-500'}`} />
                  </div>
                  <div>
                    <span className="text-sm font-medium text-gray-850 block">Send to Beneficiary</span>
                    <span className="text-xs text-gray-500">External bank account</span>
                  </div>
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

          {/* Method toggle + amount */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Allocation Method & Value *</label>
            <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit mb-4">
              <button
                type="button"
                onClick={() => switchMethod('FIXED')}
                className={`px-4 py-2 text-sm font-medium rounded-md cursor-pointer transition-colors ${
                  method === 'FIXED' ? 'bg-white shadow-sm text-gray-850' : 'text-gray-500'
                }`}
              >
                Fixed Amount (₦)
              </button>
              <button
                type="button"
                onClick={() => switchMethod('PERCENT')}
                className={`px-4 py-2 text-sm font-medium rounded-md cursor-pointer transition-colors ${
                  method === 'PERCENT' ? 'bg-white shadow-sm text-gray-850' : 'text-gray-500'
                }`}
              >
                Percentage (%)
              </button>
            </div>
            <Controller
              name="value"
              control={control}
              render={({ field }) => (
                <AllocationValueInput
                  method={method}
                  error={errors.value?.message}
                  value={field.value === undefined || Number.isNaN(field.value) ? '' : String(field.value)}
                  onValueChange={(raw) => field.onChange(raw === '' ? undefined : Number(raw))}
                />
              )}
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 px-4 py-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <Button type="submit" className="flex-1" loading={createRule.isPending}>
              Activate Split Rule
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

export default function NewRulePage() {
  return (
    <Suspense fallback={<div className="h-96 bg-gray-100 rounded-xl animate-pulse" />}>
      <NewRuleContent />
    </Suspense>
  );
}
