'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { CheckCircle, Copy } from 'lucide-react';

export default function SalaryAccountPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState<{ accountNumber: string; bankName: string } | null>(null);

  const provision = async () => {
    setLoading(true);
    try {
      const res = await api.post('/accounts/salary');
      setAccount(res.data);
      toast.success('Salary account created');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to provision account');
    } finally {
      setLoading(false);
    }
  };

  const copy = () => {
    if (account) {
      navigator.clipboard.writeText(account.accountNumber);
      toast.success('Copied');
    }
  };

  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold text-gray-850 mb-2">Salary Account</h1>
      <p className="text-sm text-gray-500 mb-8">
        {account ? 'Your salary account is ready!' : 'Set up your dedicated salary account to receive and split your salary.'}
      </p>

      <Card className="max-w-md mx-auto">
        {account ? (
          <div>
            <CheckCircle className="w-16 h-16 text-success mx-auto mb-4" />
            <p className="text-3xl font-bold text-gray-850 font-mono mb-2">{account.accountNumber}</p>
            <p className="text-sm text-gray-500 mb-4">{account.bankName}</p>
            <button onClick={copy} className="text-sm text-primary-500 flex items-center gap-1 mx-auto cursor-pointer">
              <Copy className="w-4 h-4" /> Copy Account Number
            </button>
            <Button className="w-full mt-6" onClick={() => router.push('/onboarding/salary-date')}>
              Continue
            </Button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-600 mb-4">Click below to provision your salary account.</p>
            <Button className="w-full" onClick={provision} loading={loading}>
              Create Salary Account
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
