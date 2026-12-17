import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export function ForbiddenView({
  message = 'You do not have permission to access this area. Only tenant administrators can manage team roles.',
}: {
  message?: string;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white p-10 text-center shadow-sm dark:border-rose-900/60 dark:bg-slate-900">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <p className="mt-4 text-xs font-bold tracking-widest text-rose-600 uppercase dark:text-rose-400">
        403 Forbidden
      </p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
        Access Restricted
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        {message}
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Back to Dashboard
        </Link>
        <Link
          href="/tickets"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          View Tickets
        </Link>
      </div>
    </div>
  );
}
