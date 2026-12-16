'use client';

import { useAuthStore, useAuthHydrated } from '@/stores/auth-store';
import { useCurrentUser } from '@/hooks/use-auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LandingPage } from '@/components/landing/landing-page';

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );
}

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const { isAuthenticated } = useAuthStore();
  const hydrated = useAuthHydrated();
  const { data: user } = useCurrentUser();

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    // Same reason as AuthGuard: a new tab is signed out until persist rehydrates.
    if (!mounted || !hydrated) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (user && !user.emailVerified) {
      router.replace(`/verify-email?email=${encodeURIComponent(user.email)}`);
    }
  }, [mounted, hydrated, isAuthenticated, user, router]);

  if (!mounted || !hydrated || !isAuthenticated) return <Loading />;

  return (
    <div className="min-h-screen relative">
      {/* Landing page as background */}
      <LandingPage />

      {/* Overlay */}
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center px-4 py-8 overflow-y-auto">
        <div className="w-full max-w-2xl my-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
