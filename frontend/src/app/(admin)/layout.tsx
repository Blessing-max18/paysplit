'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore, useAuthHydrated } from '@/stores/auth-store';
import { useCurrentUser } from '@/hooks/use-auth';

// These live inside this group but must be reachable before there is a session
// — the signup page exists precisely because no administrator exists yet.
const PUBLIC_ADMIN_PATHS = ['/admin/login', '/admin/signup'];

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );
}

function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const hydrated = useAuthHydrated();
  const { isAuthenticated } = useAuthStore();
  const { data: user, isLoading } = useCurrentUser();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    // Wait for the stored session, or a fresh tab is bounced before it knows it is signed in.
    if (!mounted || !hydrated) return;

    if (!isAuthenticated) {
      router.replace('/admin/login');
      return;
    }
    // Every /admin API route is behind requireAdmin, so a non-admin would only
    // ever see empty panels. Send them somewhere that works instead.
    if (user && user.role !== 'ADMIN') {
      router.replace('/dashboard');
    }
  }, [mounted, hydrated, isAuthenticated, user, router]);

  if (!mounted || !hydrated || !isAuthenticated || isLoading || !user) return <Loading />;
  if (user.role !== 'ADMIN') return <Loading />;

  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (PUBLIC_ADMIN_PATHS.includes(pathname)) return <>{children}</>;

  return <AdminGuard>{children}</AdminGuard>;
}
