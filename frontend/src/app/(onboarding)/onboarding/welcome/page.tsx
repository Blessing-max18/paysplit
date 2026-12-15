'use client';

import { useAuthStore } from '@/stores/auth-store';
import { CheckCircle2, ChevronRight, User, Shield, Wallet, Calendar } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';

const steps = [
  {
    icon: User,
    title: 'KYC Verification',
    subtitle: 'Profile & Identity Verification',
    description: 'Verify your identity',
    href: '/onboarding/kyc',
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-500',
  },
  {
    icon: Wallet,
    title: 'Salary Account',
    subtitle: 'Setup your salary account',
    description: 'Provision account',
    href: '/onboarding/salary-account',
    iconBg: 'bg-green-50',
    iconColor: 'text-green-500',
  },
  {
    icon: Calendar,
    title: 'Salary Date',
    subtitle: 'Set your expected pay date',
    description: 'Configure pay day',
    href: '/onboarding/salary-date',
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-500',
  },
  {
    icon: Shield,
    title: 'Create Split Rules',
    subtitle: 'Configure your salary splits',
    description: 'Set up automation',
    href: '/rules/new',
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-500',
  },
];

export default function WelcomePage() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-gray-50">
      <div className="w-full max-w-[560px]">
        {/* Logo */}
        <div className="flex justify-center mb-8">
          <Image src="/images/logo-icon.svg" alt="PaySplit" width={48} height={48} />
        </div>

        <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
          {/* Success icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 rounded-full bg-green-50 flex items-center justify-center">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
          </div>

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="text-2xl font-semibold text-gray-850 font-display">
              Welcome to PaySplit{user?.firstName ? `, ${user.firstName}` : ''}!
            </h1>
            <p className="text-sm text-gray-500 mt-2 max-w-sm mx-auto">
              Your account has been created successfully. Complete the following steps to get started with automated salary splitting.
            </p>
          </div>

          {/* Setup Checklist */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-850">Setup Checklist</h2>
              <span className="text-xs text-gray-400">0 of {steps.length} completed</span>
            </div>

            <div className="space-y-2.5">
              {steps.map((step, i) => (
                <Link
                  key={i}
                  href={step.href}
                  className="flex items-center gap-4 p-4 rounded-xl border border-gray-100 hover:border-primary-200 hover:bg-primary-50/20 transition-all group"
                >
                  <div className={`w-10 h-10 rounded-xl ${step.iconBg} flex items-center justify-center shrink-0`}>
                    <step.icon className={`w-5 h-5 ${step.iconColor}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-850">{step.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{step.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="hidden sm:inline text-[11px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded">{step.description}</span>
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            <Link href="/dashboard" className="flex-1">
              <button className="w-full px-4 py-3 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer">
                Skip to Dashboard
              </button>
            </Link>
            <Link href="/onboarding/kyc" className="flex-1">
              <button className="w-full px-4 py-3 rounded-lg bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 transition-colors cursor-pointer">
                Start Setup
              </button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
