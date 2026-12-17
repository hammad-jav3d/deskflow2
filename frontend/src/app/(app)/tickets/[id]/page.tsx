import { notFound, redirect } from 'next/navigation';
import { ForbiddenView } from '@/components/ForbiddenView';
import { TicketDetailClient } from '@/components/TicketDetailClient';
import { backendFetch, getServerSession } from '@/lib/auth';
import type { Ticket, TicketComment } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  const { id } = await params;
  const res = await backendFetch<{
    ticket: Ticket;
    comments: TicketComment[];
  }>(`/tickets/${id}`, {}, session.accessToken);

  if (res.status === 404) {
    notFound();
  }

  if (res.status === 403) {
    return (
      <div className="py-8">
        <ForbiddenView message="You can only view tickets belonging to your account." />
      </div>
    );
  }

  if (!res.ok || !res.data) {
    throw new Error(res.error?.message || 'Unable to load ticket details.');
  }

  return (
    <TicketDetailClient
      ticketId={id}
      initialData={res.data}
      user={session.user}
    />
  );
}
