'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';
import { ArrowLeft, Calendar } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

export default function SalaryDatePage() {
  const router = useRouter();
  const [day, setDay] = useState('25');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const salaryDay = parseInt(day);
    if (salaryDay < 1 || salaryDay > 31) {
      toast.error('Please enter a day between 1 and 31');
      return;
    }
    setLoading(true);
    try {
      await api.put('/users/me/salary-day', { salaryDay });
      toast.success('Salary day set');
      router.push('/dashboard');
    } catch {
      toast.error('Failed to set salary day');
    } finally {
      setLoading(false);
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
            <div className="w-16 h-16 rounded-2xl bg-purple-50 flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-purple-500" />
            </div>
            <h1 className="text-xl font-semibold text-gray-850">When do you get paid?</h1>
            <p className="text-sm text-gray-500 mt-1.5">
              Tell us your expected salary day so we know when to run your splits.
            </p>
          </div>

          {/* Day selector grid */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">Select your salary day</label>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <button
                  key={d}
                  onClick={() => setDay(String(d))}
                  className={`w-full aspect-square rounded-lg text-sm font-medium cursor-pointer transition-all ${
                    String(d) === day
                      ? 'bg-primary-500 text-white shadow-sm'
                      : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="border border-gray-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <Calendar className="w-5 h-5 text-primary-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-gray-850">
                Salary day: {day}{day === '1' ? 'st' : day === '2' ? 'nd' : day === '3' ? 'rd' : 'th'} of every month
              </p>
              <p className="text-xs text-gray-400 mt-0.5">
                Your salary splits will automatically run on this day.
              </p>
            </div>
          </div>

          <Button className="w-full" onClick={handleSubmit} loading={loading}>
            Complete Setup
          </Button>
        </div>
      </div>
    </div>
  );
}
