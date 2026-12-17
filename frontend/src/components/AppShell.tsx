import React from 'react';
import type { AuthUser } from '@/lib/types';
import { Navbar } from './Navbar';

export function AppShell({
  initialUser,
  children,
}: {
  initialUser: AuthUser | null;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={initialUser} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
      <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
        DeskFlow Multi-Tenant Support SaaS &middot; Next.js 15 App Router &middot; COMSATS AWT Lab Assignment 4
      </footer>
    </div>
  );
}
