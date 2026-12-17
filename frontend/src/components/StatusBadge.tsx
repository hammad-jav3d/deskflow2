import type { TicketStatus } from '@/lib/types';

const STATUS_META: Record<
  TicketStatus,
  { label: string; className: string }
> = {
  open: {
    label: 'Open',
    className:
      'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800',
  },
  in_progress: {
    label: 'In Progress',
    className:
      'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800',
  },
  resolved: {
    label: 'Resolved',
    className:
      'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800',
  },
  closed: {
    label: 'Closed',
    className:
      'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export function StatusBadge({ status }: { status: TicketStatus }) {
  const meta = STATUS_META[status] || STATUS_META.open;
  return (
    <span
      data-testid="status-badge"
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
