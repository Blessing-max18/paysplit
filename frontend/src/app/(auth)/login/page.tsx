'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLogin } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { X } from 'lucide-react';

const schema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    login.mutate(data, {
      onSuccess: () => router.push('/dashboard'),
    });
  };

  const loginError = login.error as any;
  const loginErrorMessage = login.isError
    ? loginError?.code === 'ERR_NETWORK'
      ? 'Network error — please check your internet connection and try again.'
      : loginError?.response?.data?.message ||
        'Incorrect email or password. Please try again.'
    : null;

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
        <h1 className="text-xl font-semibold text-gray-850">Welcome back!</h1>
        <p className="text-sm text-muted mt-1.5">Please enter your details, to log in to your account</p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          if (login.isError) login.reset();
        }}
        className="space-y-4"
      >
        <Input
          label="Email"
          type="email"
          placeholder="Enter your email"
          error={errors.email?.message || loginErrorMessage || undefined}
          autoComplete="email"
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••"
          error={errors.password?.message}
          autoComplete="current-password"
          {...register('password')}
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-[13px] text-gray-600 cursor-pointer select-none">
            <input type="checkbox" className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500/20" />
            Remember for 30 days
          </label>
          <Link href="/forgot-password" className="text-[13px] text-primary-500 hover:text-primary-600 font-medium">
            Forgot password
          </Link>
        </div>

        <Button type="submit" className="w-full" size="lg" loading={login.isPending}>
          Confirm
        </Button>
      </form>

      <p className="text-center text-sm text-muted mt-7">
        Don&apos;t have an account?{' '}
        <Link href="/signup" className="text-primary-500 hover:text-primary-600 font-semibold">
          Create One
        </Link>
      </p>

      {/* The admin area had no way in but typing the URL. */}
      <p className="text-center text-xs text-gray-400 mt-5 pt-5 border-t border-gray-100">
        <Link href="/admin/login" className="hover:text-gray-600 transition-colors">
          Administrator sign-in
        </Link>
      </p>
    </div>
  );
}
