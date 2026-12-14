'use client';

import { useParams, useRouter } from 'next/navigation';
import { useBeneficiary, useDeleteBeneficiary } from '@/hooks/use-beneficiaries';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatNaira, maskAccountNumber } from '@/lib/format';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function BeneficiaryDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: beneficiary, isLoading } = useBeneficiary(id);
  const deleteBeneficiary = useDeleteBeneficiary();

  if (isLoading) return <div className="h-64 bg-gray-100 rounded-xl animate-pulse" />;
  if (!beneficiary) return <div className="text-center py-12 text-gray-500">Beneficiary not found</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg cursor-pointer">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-2xl font-semibold text-gray-850">{beneficiary.name}</h1>
      </div>

      <Card>
        <dl className="space-y-4">
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Account Number</dt>
            <dd className="text-2xl font-bold text-gray-850 font-mono">{beneficiary.accountNumber}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Account Name</dt>
            <dd className="text-sm font-medium text-gray-850">{beneficiary.accountName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Bank</dt>
            <dd className="text-sm font-medium text-gray-850">{beneficiary.bankName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-sm text-gray-500">Category</dt>
            <dd className="text-sm text-gray-600">{beneficiary.category}</dd>
          </div>
          {beneficiary.narration && (
            <div className="flex justify-between">
              <dt className="text-sm text-gray-500">Narration</dt>
              <dd className="text-sm text-gray-600">{beneficiary.narration}</dd>
            </div>
          )}
        </dl>
      </Card>

      <div className="flex gap-3">
        <Link href={`/rules/new?beneficiaryId=${id}`}>
          <Button variant="outline">Create/Edit Rule</Button>
        </Link>
        <Button
          variant="danger"
          onClick={() => {
            if (confirm('Remove this beneficiary?'))
              deleteBeneficiary.mutate(id, { onSuccess: () => router.push('/wallets') });
          }}
        >
          Remove
        </Button>
      </div>
    </div>
  );
}
