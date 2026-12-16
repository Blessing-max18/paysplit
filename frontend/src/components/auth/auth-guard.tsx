'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore, useAuthHydrated } from '@/stores/auth-store';
import { useCurrentUser } from '@/hooks/use-auth';

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const { isAuthenticated } = useAuthStore();
  const hydrated = useAuthHydrated();
  const { data: user, isLoading } = useCurrentUser();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    // Wait for the stored session to be read back, or a new tab gets redirected
    // to the login page before it has had a chance to learn it is signed in.
    if (!mounted || !hydrated) return;

    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }

    if (!user) return;

    if (!user.emailVerified) {
      router.replace(`/verify-email?email=${encodeURIComponent(user.email)}`);
      return;
    }
  }, [mounted, hydrated, isAuthenticated, user, pathname, router]);

  // Not ready, or redirecting away — keep showing the loader.
  if (!mounted || !hydrated || !isAuthenticated || isLoading || !user) return <Loading />;
  if (!user.emailVerified) return <Loading />;

  return <>{children}</>;
}
