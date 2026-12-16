'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { api } from '@/lib/api-client';

/**
 * Creates the first administrator.
 *
 * The server allows this only while no admin exists and only with the setup
 * key, so the page is safe to leave reachable; every later administrator is
 * granted access from Settings by someone who is already in.
 */
export default function AdminSignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirmPassword: '', setupKey: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (form.password.length < 8) {
      setError('Use at least 8 characters for the password');
      return;
    }

    setLoading(true);
    try {
      await api.post('/auth/admin-signup', form);
      setDone(true);
      setTimeout(() => router.replace('/admin/login'), 2500);
    } catch (err: any) {
      setError(
        err?.code === 'ERR_NETWORK'
          ? 'Network error — please check your internet connection and try again.'
          : err?.response?.data?.message || 'Could not create the administrator account.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <div className="border-b border-gray-100 px-8 py-4">
        <div className="flex items-center gap-2.5">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={28} height={28} />
          <span className="text-base font-semibold text-gray-850">Paysplit</span>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[420px]">
          {done ? (
            <div className="text-center">
              <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center mx-auto mb-4">
                <ShieldCheck className="w-6 h-6 text-green-600" />
              </div>
              <h1 className="text-2xl font-bold text-gray-850">Administrator created</h1>
              <p className="text-sm text-gray-500 mt-1.5">
                Taking you to the sign-in page…
              </p>
              <Link href="/admin/login" className="text-sm text-primary-500 hover:text-primary-600 mt-4 inline-block">
                Sign in now
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl font-bold text-gray-850">Create the administrator</h1>
                <p className="text-sm text-gray-500 mt-1.5">
                  This is a one-time setup. Once an administrator exists, further ones are
                  added from Settings.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-2 gap-3">
                  <Input label="First name" placeholder="First name" value={form.firstName} onChange={set('firstName')} required />
                  <Input label="Last name" placeholder="Last name" value={form.lastName} onChange={set('lastName')} required />
                </div>

                <Input
                  label="Email"
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={set('email')}
                  required
                />

                <div>
                  <label htmlFor="admin-new-password" className="block text-[13px] font-medium text-gray-700 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="admin-new-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="At least 8 characters"
                      value={form.password}
                      onChange={set('password')}
                      required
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

                <Input
                  label="Confirm password"
                  type="password"
                  placeholder="Repeat the password"
                  value={form.confirmPassword}
                  onChange={set('confirmPassword')}
                  required
                />

                <Input
                  label="Setup key"
                  placeholder="ADMIN_SETUP_KEY from the server"
                  value={form.setupKey}
                  onChange={set('setupKey')}
                  error={error || undefined}
                  hint="Set by whoever deployed the API. Without it this page cannot create an account."
                  required
                />

                <div className="border-t border-gray-100 pt-5">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-12 rounded-lg bg-primary-400 hover:bg-primary-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {loading ? 'Creating…' : 'Create administrator'}
                  </button>
                </div>
              </form>

              <p className="text-center text-sm text-gray-500 mt-7">
                Already set up?{' '}
                <Link href="/admin/login" className="text-primary-500 hover:text-primary-600 font-semibold">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
