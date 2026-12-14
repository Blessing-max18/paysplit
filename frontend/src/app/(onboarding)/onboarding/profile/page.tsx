'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api-client';
import { toast } from 'sonner';

const schema = z.object({
  country: z.string().min(1, 'Select a country'),
  phone: z.string().min(10, 'Enter a valid phone number'),
});

export default function ProfileOnboardingPage() {
  const router = useRouter();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { country: 'NG' },
  });

  const onSubmit = async (data: z.infer<typeof schema>) => {
    try {
      await api.patch('/users/me', data);
      toast.success('Profile updated');
      router.push('/onboarding/kyc');
    } catch {
      toast.error('Failed to update profile');
    }
  };

  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold text-gray-850 mb-2">Complete Your Profile</h1>
      <p className="text-sm text-gray-500 mb-8">We need a few more details to get you started.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="max-w-md mx-auto space-y-4 text-left">
        <Select
          label="Country"
          options={[{ value: 'NG', label: 'Nigeria' }]}
          error={errors.country?.message}
          {...register('country')}
        />

        <Input
          label="Phone Number"
          type="tel"
          placeholder="+234 800 000 0000"
          error={errors.phone?.message}
          {...register('phone')}
        />

        <Button type="submit" className="w-full" loading={isSubmitting}>
          Continue
        </Button>
      </form>
    </div>
  );
}
