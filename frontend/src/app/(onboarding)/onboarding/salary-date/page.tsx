'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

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
    <div className="text-center">
      <h1 className="text-2xl font-semibold text-gray-850 mb-2">When do you get paid?</h1>
      <p className="text-sm text-gray-500 mb-8">
        Tell us your expected salary day so we know when to run your splits.
      </p>

      <Card className="max-w-md mx-auto text-left">
        <Input
          label="Salary Day (1-31)"
          type="number"
          min={1}
          max={31}
          value={day}
          onChange={(e) => setDay(e.target.value)}
        />
        <Button className="w-full mt-4" onClick={handleSubmit} loading={loading}>
          Continue to Dashboard
        </Button>
      </Card>
    </div>
  );
}
