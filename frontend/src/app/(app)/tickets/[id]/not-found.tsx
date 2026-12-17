import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function TicketNotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <FileQuestion className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
        Ticket not found
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        The ticket does not exist or belongs to a different tenant workspace.
      </p>
      <Link
        href="/tickets"
        className="mt-6 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
      >
        Return to Tickets
      </Link>
    </div>
  );
}
