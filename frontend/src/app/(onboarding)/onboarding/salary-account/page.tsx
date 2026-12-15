'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { CheckCircle, Copy, ArrowLeft, Wallet } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function SalaryAccountPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState<{ accountNumber: string; bankName: string } | null>(null);
  const [copied, setCopied] = useState(false);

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
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gray-50">
      <div className="w-full max-w-[520px]">
        <div className="flex justify-center mb-8">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={48} height={48} />
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <Link href="/onboarding/welcome" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Checklist
          </Link>

          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-green-50 flex items-center justify-center mx-auto mb-4">
              <Wallet className="w-8 h-8 text-green-500" />
            </div>
            <h1 className="text-xl font-semibold text-gray-850">Salary Account</h1>
            <p className="text-sm text-gray-500 mt-1.5">
              {account ? 'Your salary account is ready!' : 'Set up your dedicated salary account to receive and split your salary.'}
            </p>
          </div>

          {account ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>

              <div className="border border-gray-200 rounded-xl p-6 mb-6">
                <p className="text-xs text-gray-400 mb-1">Account Number</p>
                <p className="text-3xl font-bold text-gray-850 font-mono mb-2">{account.accountNumber}</p>
                <p className="text-sm text-gray-500 mb-4">{account.bankName}</p>
                <button
                  onClick={copy}
                  className="inline-flex items-center gap-1.5 text-sm text-primary-500 hover:text-primary-600 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  {copied ? 'Copied!' : 'Copy Account Number'}
                </button>
              </div>

              <p className="text-xs text-gray-400 mb-5">
                Share this account number with your employer to receive salary directly into PaySplit.
              </p>

              <Button className="w-full" onClick={() => router.push('/onboarding/salary-date')}>
                Continue to Salary Date
              </Button>
            </div>
          ) : (
            <div className="text-center">
              <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 mb-6">
                <Wallet className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                <p className="text-sm text-gray-600 mb-1">No salary account yet</p>
                <p className="text-xs text-gray-400">Click below to provision your dedicated salary account.</p>
              </div>

              <Button className="w-full" onClick={provision} loading={loading}>
                Create Salary Account
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
