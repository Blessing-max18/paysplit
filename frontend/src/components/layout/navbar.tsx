'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Bell, LogOut } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';
import { useState } from 'react';

const navLinks = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/wallets', label: 'Destination' },
  { href: '/rules', label: 'Split Rules' },
];

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuthStore();
  const [showProfile, setShowProfile] = useState(false);

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase()
    : 'U';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-100">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between h-16 px-6 lg:px-9">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-primary-500 rounded-full flex items-center justify-center">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 0L14 7L7 14L0 7L7 0Z" fill="white" />
            </svg>
          </div>
          <span className="text-lg font-semibold text-gray-850">Paysplit</span>
        </div>

        <nav className="hidden md:flex items-center">
          {navLinks.map((link) => {
            const isActive =
              pathname === link.href || pathname.startsWith(link.href + '/');
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`px-3 py-2 text-sm font-medium transition-colors relative
                  ${isActive
                    ? 'text-primary-500'
                    : 'text-gray-600 hover:text-gray-850'
                  }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-primary-500 rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-50 cursor-pointer">
            <Search className="w-5 h-5 text-gray-600" />
          </button>
          <button className="w-10 h-10 flex items-center justify-center rounded-lg hover:bg-gray-50 relative cursor-pointer">
            <Bell className="w-5 h-5 text-gray-600" />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowProfile(!showProfile)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="w-6 h-6 bg-primary-800 rounded-full flex items-center justify-center">
                <span className="text-[10px] font-medium text-white">{initials}</span>
              </div>
              <span className="text-sm text-gray-700 hidden sm:block">
                {user?.firstName || 'User'}
              </span>
            </button>
            {showProfile && (
              <div className="absolute right-0 top-12 w-48 bg-white rounded-lg shadow-lg border border-gray-100 py-1 z-50">
                <Link
                  href="/settings"
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => setShowProfile(false)}
                >
                  Settings
                </Link>
                <button
                  onClick={() => { logout(); setShowProfile(false); }}
                  className="w-full text-left px-4 py-2 text-sm text-danger hover:bg-gray-50 flex items-center gap-2 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
