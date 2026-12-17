import { Skeleton } from '@/components/Skeleton';

export default function TicketDetailLoading() {
  return (
    <div className="space-y-6" aria-label="Loading ticket details">
      <Skeleton className="h-5 w-32" />
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="mt-3 h-8 w-2/3" />
        <Skeleton className="mt-5 h-20 w-full" />
        <div className="mt-6 flex gap-3">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-4 h-16 w-full" />
        <Skeleton className="mt-3 h-16 w-full" />
      </div>
    </div>
  );
}
