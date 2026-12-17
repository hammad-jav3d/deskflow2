import React from 'react';
import { redirect } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  return <AppShell initialUser={session.user}>{children}</AppShell>;
}
