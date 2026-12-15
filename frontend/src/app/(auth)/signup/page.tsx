'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useSignup } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { toast } from 'sonner';
import { X } from 'lucide-react';

const schema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Confirm your password'),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

type FormData = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const signup = useSignup();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    signup.mutate(data, {
      onSuccess: () => {
        toast.success('Account created! Please check your email to verify.');
        router.push(`/verify-email?email=${encodeURIComponent(data.email)}`);
      },
    });
  };

  return (
    <div className="bg-white rounded-2xl p-8 shadow-2xl shadow-black/20 relative">
      {/* Close button */}
      <button
        onClick={() => router.push('/')}
        className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Logo + Heading */}
      <div className="text-center mb-7">
        <div className="w-14 h-14 bg-primary-500 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg shadow-primary-500/30">
          <svg width="22" height="22" viewBox="0 0 16 16" fill="none">
            <path d="M8 2L14 8L8 14L2 8L8 2Z" fill="white" />
          </svg>
        </div>
        <h1 className="text-xl font-semibold text-gray-850">Create an account</h1>
        <p className="text-sm text-muted mt-1.5">Enter your email to create account</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="First Name"
            placeholder="Enter first name"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
          <Input
            label="Last Name"
            placeholder="Enter last name"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </div>

        <Input
          label="Email or phone number"
          type="email"
          placeholder="Enter your email/phone number"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Input
          label="Confirm Password"
          type="password"
          placeholder="Confirm your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" className="w-full" size="lg" loading={signup.isPending}>
          Confirm
        </Button>
      </form>

      <p className="text-center text-sm text-muted mt-7">
        Already have an account?{' '}
        <Link href="/login" className="text-primary-500 hover:text-primary-600 font-semibold">
          Sign in
        </Link>
      </p>
    </div>
  );
}
