'use client';

import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateWallet } from '@/hooks/use-wallets';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { MoneyInput } from '@/components/ui/money-input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Wallet } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Wallet name is required'),
  category: z.string().min(1, 'Category is required'),
  targetAmount: z.number().optional(),
});

// Typed against the generated contract, so the list cannot drift from the enum.
const categories: { value: Wallet['category']; label: string }[] = [
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'RENT', label: 'Rent' },
  { value: 'BILLS', label: 'Bills' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'TRAVEL', label: 'Travel' },
  { value: 'INVESTMENT', label: 'Investment' },
  { value: 'OTHER', label: 'Other' },
];

export default function NewWalletPage() {
  const router = useRouter();
  const createWallet = useCreateWallet();

  const { register, handleSubmit, control, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    createWallet.mutate(
      {
        name: data.name,
        category: data.category,
        // The field is labelled in naira; the API stores kobo.
        targetKobo: data.targetAmount ? Math.round(data.targetAmount * 100) : undefined,
      } as never,
      { onSuccess: () => router.push('/wallets') },
    );
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Create New Wallet</h1>
        <p className="text-sm text-gray-500">Set up a new wallet to organize your funds.</p>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Wallet Name *"
            placeholder="e.g. Effortless wallets"
            error={errors.name?.message}
            {...register('name')}
          />

          <Select
            label="Select Category"
            options={categories}
            placeholder="Emergency"
            error={errors.category?.message}
            {...register('category')}
          />

          <Controller
            name="targetAmount"
            control={control}
            render={({ field }) => (
              <MoneyInput
                label="Budget Target Amount (₦)"
                placeholder="e.g. 1,000,000"
                value={field.value === undefined || Number.isNaN(field.value) ? '' : String(field.value)}
                onValueChange={(raw) => field.onChange(raw === '' ? undefined : Number(raw))}
              />
            )}
          />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" loading={createWallet.isPending}>
              Create Wallet
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
