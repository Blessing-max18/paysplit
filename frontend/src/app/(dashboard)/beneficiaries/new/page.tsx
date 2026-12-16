'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useCreateBeneficiary, useBanks } from '@/hooks/use-beneficiaries';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { Beneficiary } from '@/types/api';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  category: z.string().min(1, 'Category is required'),
  bankCode: z.string().min(1, 'Bank is required'),
  accountNumber: z.string().min(10, 'Enter a valid account number').max(10),
  narration: z.string().optional(),
});

// Typed against the generated contract, so an option the API would reject is
// a compile error rather than a 400 the person only sees after filling the form.
const categories: { value: Beneficiary['category']; label: string }[] = [
  { value: 'FAMILY', label: 'Family Support' },
  { value: 'PERSONAL', label: 'Personal' },
  { value: 'RENT', label: 'Rent' },
  { value: 'UTILITIES', label: 'Utilities' },
  { value: 'EDUCATION', label: 'Education' },
  { value: 'BILLS', label: 'Bills' },
  { value: 'OTHER', label: 'Other' },
];

export default function NewBeneficiaryPage() {
  const router = useRouter();
  const createBeneficiary = useCreateBeneficiary();
  const { data: banks } = useBanks();

  const { register, handleSubmit, formState: { errors } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
  });

  const onSubmit = (data: z.infer<typeof schema>) => {
    createBeneficiary.mutate(data as any, {
      onSuccess: () => router.push('/wallets'),
    });
  };

  const bankOptions = (banks || []).map((b) => ({ value: b.code, label: b.name }));

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-850">Add Recipient/Beneficiary</h1>
      </div>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Enter Name *" placeholder="e.g. Funke's family" error={errors.name?.message} {...register('name')} />

          <div className="grid grid-cols-2 gap-4">
            <Input label="Account Number (10 Digits)" placeholder="e.g. 1234567890" error={errors.accountNumber?.message} {...register('accountNumber')} />
            <Select label="Select Category" options={categories} placeholder="Emergency" error={errors.category?.message} {...register('category')} />
          </div>

          <Select label="Select Bank" options={bankOptions} placeholder="Choose bank" error={errors.bankCode?.message} {...register('bankCode')} />

          <Input label="Narration (optional)" placeholder="e.g. payment for rent" {...register('narration')} />

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => router.back()}>Cancel</Button>
            <Button type="submit" className="flex-1" loading={createBeneficiary.isPending}>Save</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
