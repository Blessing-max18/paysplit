'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Bell, X, Copy } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useSalaryAccount } from '@/hooks/use-salary-account';
import { useUnreadCount } from '@/hooks/use-notifications';
import { useState } from 'react';
import { toast } from 'sonner';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/wallets', label: 'Destination' },
  { href: '/rules', label: 'Split Rules' },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const { data: salaryAccount } = useSalaryAccount();
  const { data: unreadCount = 0 } = useUnreadCount();
  const [showProfile, setShowProfile] = useState(false);
  const [showSignOut, setShowSignOut] = useState(false);

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Your account';
  const accountNumber = salaryAccount?.accountNumber;

  const handleCopyAccount = () => {
    if (!accountNumber) return;
    navigator.clipboard.writeText(accountNumber);
    toast.success('Account number copied');
  };

  const handleSignOut = () => {
    logout();
    setShowSignOut(false);
    setShowProfile(false);
    router.push('/login');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between h-[60px] px-6 lg:px-9">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <Image src="/images/logo-icon.svg" alt="PaySplit" width={28} height={28} />
            <span className="text-base font-semibold text-gray-850">Paysplit</span>
          </Link>

          {/* Primary nav — centered */}
          <nav className="hidden md:flex items-center h-full">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== '/dashboard' && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-4 h-full inline-flex items-center text-sm font-medium transition-colors
                    ${isActive
                      ? 'text-gray-850'
                      : 'text-gray-500 hover:text-gray-800'
                    }`}
                >
                  {link.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-4 right-4 h-[2.5px] bg-primary-500 rounded-t-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right utilities */}
          <div className="flex items-center gap-2">
            <button className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer">
              <Search className="w-[18px] h-[18px] text-gray-600" />
            </button>
            <Link href="/settings" className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-200 hover:bg-gray-50 transition-colors relative cursor-pointer">
              <Bell className="w-[18px] h-[18px] text-gray-600" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-danger rounded-full border-2 border-white" />
              )}
            </Link>

            {/* Profile trigger */}
            <button
              onClick={() => setShowProfile(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer ml-1"
            >
              <div className="w-7 h-7 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-[11px] font-bold text-white leading-none">
                  {user?.firstName?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
              <span className="text-sm font-medium text-gray-700 hidden sm:block">
                {user?.firstName || 'Account'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Profile Modal — top-right positioned */}
      {showProfile && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={() => setShowProfile(false)} />
          <div className="absolute top-[70px] right-6 lg:right-9 bg-white rounded-2xl shadow-2xl w-[340px] p-6 z-10">
            {/* Close */}
            <button
              onClick={() => setShowProfile(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>

            {/* User info */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center">
                <span className="text-base font-bold text-white">
                  {user?.firstName?.[0]?.toUpperCase() || 'U'}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-850">
                  {fullName}
                </p>
                <p className="text-xs text-gray-400">{user?.email}</p>
              </div>
            </div>

            {/* Account details */}
            <div className="space-y-3.5 mb-6">
              <div>
                <p className="text-[11px] text-gray-400 mb-0.5">Account Number:</p>
                <div className="flex items-center gap-2">
                  <p className="text-lg font-bold text-gray-850 font-mono">{accountNumber || 'Not provisioned'}</p>
                  {accountNumber && (
                    <button
                      onClick={handleCopyAccount}
                      className="text-green-500 hover:text-green-600 cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[11px] text-gray-400 mb-0.5">Account Name:</p>
                <p className="text-sm font-medium text-gray-850">
                  {fullName}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-400 mb-0.5">Bank Name:</p>
                <p className="text-sm font-medium text-gray-850">{salaryAccount?.bankName || 'Not provisioned'}</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowProfile(false);
                  setShowSignOut(true);
                }}
                className="flex-1 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Log Out
              </button>
              <Link
                href="/settings"
                onClick={() => setShowProfile(false)}
                className="flex-1 px-4 py-2.5 rounded-full bg-primary-500 text-sm font-medium text-white text-center hover:bg-primary-600 transition-colors"
              >
                View Profile
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out Confirmation — top-right positioned */}
      {showSignOut && (
        <div className="fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={() => setShowSignOut(false)} />
          <div className="absolute top-[70px] right-6 lg:right-9 bg-white rounded-2xl shadow-2xl w-[340px] p-6 z-10">
            <p className="text-base font-semibold text-gray-850 mb-1">Sign out of Paysplit?</p>
            <p className="text-sm text-gray-500 mb-5">
              If you sign out, You&apos;ll need to sign in again to access your account.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowSignOut(false)}
                className="flex-1 px-4 py-2.5 rounded-full border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSignOut}
                className="flex-1 px-4 py-2.5 rounded-full bg-primary-500 text-sm font-medium text-white hover:bg-primary-600 transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
