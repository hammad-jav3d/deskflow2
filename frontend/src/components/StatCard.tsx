import React from 'react';

interface StatCardProps {
  label: string;
  value: number;
  accent?: 'sky' | 'amber' | 'emerald' | 'slate';
  hint?: string;
}

const ACCENTS = {
  sky: 'border-l-sky-500 text-sky-700 dark:text-sky-300',
  amber: 'border-l-amber-500 text-amber-700 dark:text-amber-300',
  emerald: 'border-l-emerald-500 text-emerald-700 dark:text-emerald-300',
  slate: 'border-l-slate-500 text-slate-700 dark:text-slate-300',
};

export function StatCard({
  label,
  value,
  accent = 'sky',
  hint,
}: StatCardProps) {
  return (
    <div
      className={`rounded-xl border border-slate-200 border-l-4 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 ${ACCENTS[accent]}`}
    >
      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
        {value}
      </p>
      {hint && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
    </div>
  );
}
