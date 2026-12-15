'use client';

import { useAuthStore } from '@/stores/auth-store';
import { useRouter } from 'next/navigation';
import { Check, Star } from 'lucide-react';

const steps = [
  {
    label: 'Step 1',
    title: 'Profile & Identity Verification',
    subtitle: 'Biometric liveness',
  },
  {
    label: 'Step 2',
    title: 'Setup Checklist',
    subtitle: 'Income, vaults & rules',
  },
];

export default function WelcomePage() {
  const router = useRouter();
  const { user } = useAuthStore();

  return (
    <div className="flex items-center justify-center px-4">
      <div className="w-full max-w-[640px] bg-white rounded-2xl p-8 sm:p-10 shadow-xl border border-gray-100">
        {/* Success badge with sunburst */}
        <div className="flex justify-center mb-6">
          <div className="relative w-28 h-28 flex items-center justify-center">
            {/* Sunburst rays */}
            <div
              className="absolute inset-0 rounded-full opacity-60"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg, rgba(148,163,184,0.18) 0deg 3deg, transparent 3deg 9deg)',
                WebkitMaskImage:
                  'radial-gradient(circle, transparent 42%, black 44%, black 72%, transparent 74%)',
                maskImage:
                  'radial-gradient(circle, transparent 42%, black 44%, black 72%, transparent 74%)',
              }}
            />
            {/* Gradient circle */}
            <div className="relative w-[72px] h-[72px] rounded-full bg-gradient-to-b from-[#1e3a5f] to-[#2f80ed] flex items-center justify-center shadow-lg">
              <Check className="w-9 h-9 text-white" strokeWidth={3} />
            </div>
          </div>
        </div>

        {/* Heading */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-850 font-display">
            Welcome to PaySplit{user?.firstName ? `, ${user.firstName}` : ''}
          </h1>
          <p className="text-sm text-gray-500 mt-2 max-w-md mx-auto">
            Your account and security credentials are confirmed. Let&apos;s personalise your
            profile and set up your salary partitions in under 3 minutes.
          </p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          {steps.map((step, i) => (
            <div key={i} className="rounded-xl border border-gray-150 p-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-500 mb-4">
                <Star className="w-3 h-3" />
                {step.label}
              </span>
              <p className="text-base font-semibold text-gray-850">{step.title}</p>
              <p className="text-sm text-gray-400 mt-1">{step.subtitle}</p>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-gray-100">
          <button
            onClick={() => router.push('/dashboard')}
            className="w-full px-4 py-3.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            Go to Dashboard
          </button>
          <button
            onClick={() => router.push('/onboarding/kyc')}
            className="w-full px-4 py-3.5 rounded-xl bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 transition-colors cursor-pointer"
          >
            Continue to KYC
          </button>
        </div>
      </div>
    </div>
  );
}
