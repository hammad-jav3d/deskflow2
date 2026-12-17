import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Plus } from 'lucide-react';
import { PriorityBadge } from '@/components/PriorityBadge';
import { StatCard } from '@/components/StatCard';
import { StatusBadge } from '@/components/StatusBadge';
import { backendFetch, getServerSession } from '@/lib/auth';
import type { Ticket, TicketStats } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect('/login');
  }

  const [statsRes, ticketsRes] = await Promise.all([
    backendFetch<{ stats: TicketStats }>('/stats', {}, session.accessToken),
    backendFetch<{ tickets: Ticket[] }>(
      '/tickets?limit=5&page=1',
      {},
      session.accessToken
    ),
  ]);

  const stats: TicketStats = statsRes.data?.stats || {
    open: 0,
    in_progress: 0,
    resolved: 0,
    closed: 0,
    total: 0,
  };
  const recentTickets = ticketsRes.data?.tickets || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase dark:text-indigo-400">
            {session.user.companyName} &middot; {session.user.role} view
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
            Welcome back, {session.user.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Server-side rendered overview of {session.user.role === 'customer' ? 'your' : 'your tenant’s'} support queue.
          </p>
        </div>

        <Link
          href="/tickets?new=1"
          className="inline-flex items-center gap-2 self-start rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          New Ticket
        </Link>
      </div>

      <section aria-label="Ticket statistics" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open"
          value={stats.open}
          accent="sky"
          hint="Awaiting triage or response"
        />
        <StatCard
          label="In Progress"
          value={stats.in_progress}
          accent="amber"
          hint="Actively investigated by agents"
        />
        <StatCard
          label="Resolved"
          value={stats.resolved}
          accent="emerald"
          hint="Fix verified, pending closure"
        />
        <StatCard
          label="Closed"
          value={stats.closed}
          accent="slate"
          hint={`${stats.total} total tickets tracked`}
        />
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Five Most Recent Tickets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Latest activity scoped strictly to {session.user.companyName}.
            </p>
          </div>
          <Link
            href="/tickets"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            All tickets
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentTickets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No tickets found yet. Create your first ticket to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3">Title</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Priority</th>
                  <th className="px-6 py-3">Requester</th>
                  <th className="px-6 py-3">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/tickets/${ticket.id}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {ticket.title}
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td className="px-6 py-4">
                      <PriorityBadge priority={ticket.priority} />
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-300">
                      {ticket.creatorName}
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                      {new Date(ticket.updatedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
