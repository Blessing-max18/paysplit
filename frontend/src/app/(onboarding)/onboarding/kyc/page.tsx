'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function OnboardingKycRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/kyc');
  }, [router]);
  return (
    <div className="min-h-[40vh] flex items-center justify-center">
      <div className="animate-spin w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full" />
    </div>
  );
}
