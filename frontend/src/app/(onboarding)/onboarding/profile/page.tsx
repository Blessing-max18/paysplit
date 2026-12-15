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
import { ArrowLeft, User } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';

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
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gray-50">
      <div className="w-full max-w-[520px]">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={48} height={48} />
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          <Link href="/onboarding/welcome" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mb-6">
            <ArrowLeft className="w-4 h-4" />
            Back to Checklist
          </Link>

          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
              <User className="w-8 h-8 text-primary-500" />
            </div>
            <h1 className="text-xl font-semibold text-gray-850">Complete Your Profile</h1>
            <p className="text-sm text-gray-500 mt-1.5">We need a few more details to get you started.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Country"
              options={[
                { value: 'NG', label: 'Nigeria' },
                { value: 'GH', label: 'Ghana' },
                { value: 'KE', label: 'Kenya' },
              ]}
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
              Continue to KYC
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
