'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, Bell } from 'lucide-react';
import { useAuthStore } from '@/stores/auth-store';

const navItems = [
  { label: 'Overview', href: '/admin/overview' },
  { label: 'Manage Users', href: '/admin/users' },
  { label: 'Settings', href: '/admin/settings' },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuthStore();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navbar */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-[1280px] mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-2.5">
            <Image src="/images/logo-icon.svg" alt="PaySplit" width={28} height={28} />
            <span className="text-base font-semibold text-gray-850">Paysplit</span>
          </div>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-4 py-2 text-sm font-medium transition-colors relative ${
                    isActive ? 'text-gray-850' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary-500 rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <button className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 cursor-pointer">
              <Search className="w-4 h-4 text-gray-500" />
            </button>
            <button className="w-10 h-10 rounded-full border border-gray-200 flex items-center justify-center hover:bg-gray-50 cursor-pointer relative">
              <Bell className="w-4 h-4 text-gray-500" />
            </button>
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-100 to-orange-100">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-300 to-orange-400 flex items-center justify-center text-xs font-bold text-white">
                {(user?.firstName?.[0] || 'A').toUpperCase()}
              </div>
              <span className="text-sm font-medium text-gray-850">{user?.firstName || 'Admin'}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-[1280px] mx-auto px-6 py-6">
        {children}
      </main>
    </div>
  );
}
