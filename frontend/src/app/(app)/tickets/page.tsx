import { redirect } from 'next/navigation';
import { TicketsWorkspace } from '@/components/TicketsWorkspace';
import { getServerSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  const sp = await searchParams;
  return (
    <TicketsWorkspace
      user={session.user}
      initialShowNew={sp.new === '1'}
    />
  );
}
