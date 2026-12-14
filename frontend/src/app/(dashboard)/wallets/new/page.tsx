'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateWallet } from '@/hooks/use-wallets';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const schema = z.object({
  name: z.string().min(1, 'Wallet name is required'),
  category: z.string().min(1, 'Category is required'),
  targetKobo: z.number().optional(),
  description: z.string().optional(),
});

const categories = [
  { value: 'Savings', label: 'Savings' },
  { value: 'Emergency', label: 'Emergency' },
  { value: 'Investment', label: 'Investment' },
  { value: 'Food & Drinks', label: 'Food & Drinks' },
  { value: 'Transport', label: 'Transport' },
  { value: 'Entertainment', label: 'Entertainment' },
  { value: 'Family Support', label: 'Family Support' },
  { value: 'Other', label: 'Other' },
];

export default function NewWalletPage() {
  const router = useRouter();
  const createWallet = useCreateWallet();

  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    createWallet.mutate(data, {
      onSuccess: () => router.push('/wallets'),
    });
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

          <Input
            label="Budget Target Amount (₦)"
            type="number"
            placeholder="e.g. ₦1,000,000"
            {...register('targetKobo', { valueAsNumber: true })}
          />

          <Input
            label="Description"
            placeholder="Optional description"
            {...register('description')}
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
