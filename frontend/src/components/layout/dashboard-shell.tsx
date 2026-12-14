'use client';

import { Navbar } from './navbar';

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface">
      <Navbar />
      <main className="max-w-[1440px] mx-auto px-6 lg:px-9 py-6">
        {children}
      </main>
    </div>
  );
}
