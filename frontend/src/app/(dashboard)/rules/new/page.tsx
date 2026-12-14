'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateRule } from '@/hooks/use-rules';
import { useWallets } from '@/hooks/use-wallets';
import { useBeneficiaries } from '@/hooks/use-beneficiaries';
import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useState, Suspense } from 'react';

const schema = z.object({
  name: z.string().min(1, 'Rule name is required'),
  priority: z.number().min(1).max(10),
  method: z.enum(['fixed', 'percentage']),
  value: z.number().positive('Enter a valid amount'),
});

function NewRuleContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedWalletId = searchParams.get('walletId');
  const createRule = useCreateRule();
  const { data: wallets } = useWallets();
  const { data: beneficiaries } = useBeneficiaries();

  const [destType, setDestType] = useState<'wallet' | 'beneficiary'>('wallet');
  const [destId, setDestId] = useState(preselectedWalletId || '');

  const { register, handleSubmit, watch, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { priority: 10, method: 'fixed' },
  });

  const method = watch('method');

  const onSubmit = (data: z.infer<typeof schema>) => {
    createRule.mutate({
      name: data.name,
      priority: data.priority,
      method: data.method,
      ...(destType === 'wallet' ? { walletId: destId } : { beneficiaryId: destId }),
      ...(data.method === 'fixed'
        ? { amountKobo: Math.round(data.value * 100) }
        : { percentBps: Math.round(data.value * 100) }),
    }, {
      onSuccess: () => router.push('/rules'),
    });
  };

  const destinations = destType === 'wallet'
    ? (wallets || []).map((w) => ({ value: w.id, label: w.name }))
    : (beneficiaries || []).map((b) => ({ value: b.id, label: b.name }));

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Create Split Rule</h1>
        <p className="text-sm text-gray-500">Configure automatic distribution of incoming funds according.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Rule Name *"
              placeholder="e.g. Payment for gluten"
              error={errors.name?.message}
              {...register('name')}
            />
            <Select
              label="Priority"
              options={Array.from({ length: 10 }, (_, i) => ({
                value: String(i + 1),
                label: String(i + 1),
              }))}
              {...register('priority', { valueAsNumber: true })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Destination Type *</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDestType('wallet')}
                className={`p-3 rounded-lg border text-left text-sm cursor-pointer ${
                  destType === 'wallet'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200'
                }`}
              >
                <span className="font-medium">Move to Wallet</span>
                <br />
                <span className="text-xs text-gray-500">Choose budget, savings etc.</span>
              </button>
              <button
                type="button"
                onClick={() => setDestType('beneficiary')}
                className={`p-3 rounded-lg border text-left text-sm cursor-pointer ${
                  destType === 'beneficiary'
                    ? 'border-primary-500 bg-primary-50'
                    : 'border-gray-200'
                }`}
              >
                <span className="font-medium">Send to Beneficiary</span>
                <br />
                <span className="text-xs text-gray-500">External bank account</span>
              </button>
            </div>
          </div>

          <Select
            label={destType === 'wallet' ? 'Select Wallet *' : 'Select Beneficiary *'}
            options={destinations}
            placeholder="Choose destination"
            value={destId}
            onChange={(e) => setDestId(e.target.value)}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Allocation Method & Value *</label>
            <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit mb-3">
              <button
                type="button"
                onClick={() => { /* handled by register */ }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  method === 'fixed' ? 'bg-white shadow-sm' : ''
                }`}
              >
                Fix Amount (₦)
              </button>
              <button
                type="button"
                onClick={() => { /* handled by register */ }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  method === 'percentage' ? 'bg-white shadow-sm' : ''
                }`}
              >
                Percentage (%)
              </button>
            </div>
            <select className="hidden" {...register('method')}>
              <option value="fixed">fixed</option>
              <option value="percentage">percentage</option>
            </select>
            <Input
              placeholder={method === 'fixed' ? 'e.g. ₦50,000' : 'e.g. 10'}
              type="number"
              error={errors.value?.message}
              {...register('value', { valueAsNumber: true })}
            />
          </div>

          <Button type="submit" className="w-full" loading={createRule.isPending}>
            Activate Split Rule
          </Button>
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
