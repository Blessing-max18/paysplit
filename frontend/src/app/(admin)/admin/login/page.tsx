'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, Globe } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useLogin } from '@/hooks/use-auth';
import { useAuthStore } from '@/stores/auth-store';
import { api } from '@/lib/api-client';
import type { User } from '@/types/api';

export default function AdminLoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { setUser, logout } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login.mutateAsync({ email, password });

      // Login returns tokens only, so the role has to be read back separately.
      const me = await api.get<User>('/auth/me');
      if (me.data.role !== 'ADMIN') {
        // Drop the session rather than leave them holding a token on a page
        // whose every request the server will refuse.
        logout();
        setError('This account does not have admin access.');
        return;
      }

      setUser(me.data);
      router.replace('/admin/overview');
    } catch (err: any) {
      setError(
        err?.code === 'ERR_NETWORK'
          ? 'Network error — please check your internet connection and try again.'
          : err?.response?.data?.message || 'Incorrect email or password. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Top bar */}
      <div className="border-b border-gray-100 px-8 py-4">
        <div className="flex items-center gap-2.5">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={28} height={28} />
          <span className="text-base font-semibold text-gray-850">Paysplit</span>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-[420px]">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-850">Welcome back!</h1>
            <p className="text-sm text-gray-500 mt-1.5">Please enter your details, to log in to your account</p>
            <p className="text-sm text-gray-500 mt-3">
              No administrator yet?{' '}
              <Link href="/admin/signup" className="text-primary-500 hover:text-primary-600 font-medium">
                Set one up
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Email"
              type="email"
              placeholder="Enter your email"
              value={email}
              error={error || undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(null);
              }}
            />

            <div>
              <label htmlFor="admin-password" className="block text-[13px] font-medium text-gray-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full h-11 px-3.5 pr-10 rounded-lg border border-gray-200 text-sm bg-white hover:border-gray-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-600">Remember for 30 days</span>
              </label>
              <Link href="/forgot-password" className="text-sm text-primary-500 hover:text-primary-600">
                Forgot password
              </Link>
            </div>

            <div className="border-t border-gray-100 pt-5">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-lg bg-primary-400 hover:bg-primary-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-gray-100 px-8 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">Paysplit 2026</span>
          <Link href="#" className="text-gray-400 hover:text-gray-600">Terms of Use</Link>
          <Link href="#" className="text-gray-400 hover:text-gray-600">Privacy Policy</Link>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <Globe className="w-4 h-4" />
          <span className="text-gray-600">English</span>
          <span>United States</span>
        </div>
      </div>
    </div>
  );
}
