import Link from 'next/link';
import {
  ArrowRight,
  Lock,
  Radio,
  ShieldCheck,
  Workflow,
} from 'lucide-react';

export default function LandingPage() {
  const features = [
    {
      title: 'Strict Tenant Isolation',
      description:
        'Every company workspace is scoped by tenant ID at the API and database query boundary so data never mixes.',
      icon: Lock,
    },
    {
      title: 'Live SSE Updates',
      description:
        'New tickets, status transitions, and comments stream across logged-in browsers without manual refresh.',
      icon: Radio,
    },
    {
      title: 'Enforced Status Workflow',
      description:
        'Tickets progress cleanly from Open → In Progress → Resolved → Closed with optimistic UI and 409 rollback.',
      icon: Workflow,
    },
    {
      title: 'Role-Based Access Control',
      description:
        'Dedicated views and server-enforced permissions for Admins, Agents, and Customers.',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="space-y-16 py-6">
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-8 shadow-sm sm:p-14 dark:border-slate-800 dark:from-slate-900 dark:via-slate-950 dark:to-indigo-950/40">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 dark:border-indigo-800 dark:bg-slate-900 dark:text-indigo-300">
            Multi-Tenant Support SaaS &middot; Next.js 15 + React 19
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">
            Resolve customer issues faster with{' '}
            <span className="text-indigo-600 dark:text-indigo-400">
              DeskFlow
            </span>
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-slate-600 dark:text-slate-300">
            A modern multi-tenant support-ticket platform featuring httpOnly
            cookie authentication, server-rendered dashboards, real-time SSE
            synchronization, and strict role-based access control.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Sign in to Workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              Create Company Account
            </Link>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:text-indigo-300 dark:hover:bg-indigo-950/60"
            >
              View Plans (ISR)
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="features-heading">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2
              id="features-heading"
              className="text-2xl font-bold text-slate-900 dark:text-white"
            >
              Built for production multi-tenancy
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Clean Server/Client boundaries with Next.js App Router and TanStack Query.
            </p>
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Seeded Demo Workspaces
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
          Use these pre-seeded accounts (password: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">Password123!</code>) to test multi-role and multi-tenant workflows:
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-bold text-indigo-600 uppercase dark:text-indigo-400">
              Acme Admin
            </p>
            <p className="mt-1 font-mono text-sm text-slate-900 dark:text-slate-100">
              admin@acme.com
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Full tenant access + /admin/users role management
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-bold text-amber-600 uppercase dark:text-amber-400">
              Acme Agent
            </p>
            <p className="mt-1 font-mono text-sm text-slate-900 dark:text-slate-100">
              agent@acme.com
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              View all Acme tickets & transition workflow statuses
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <p className="text-xs font-bold text-emerald-600 uppercase dark:text-emerald-400">
              Acme Customer
            </p>
            <p className="mt-1 font-mono text-sm text-slate-900 dark:text-slate-100">
              customer@acme.com
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create tickets & track only own submissions
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
