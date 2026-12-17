import Link from 'next/link';
import { Check } from 'lucide-react';
import { BACKEND_URL } from '@/lib/auth';
import type { Plan } from '@/lib/types';

export const revalidate = 120;

const FALLBACK_PLANS: Plan[] = [
  {
    id: 'plan_free',
    name: 'Free',
    slug: 'free',
    priceMonthly: 0,
    tagline: 'Essential ticketing for small teams getting started.',
    features: [
      'Up to 3 support agents',
      '100 active tickets per month',
      'Multi-tenant workspace isolation',
      'Email & web portal support',
    ],
    isPopular: false,
  },
  {
    id: 'plan_pro',
    name: 'Pro',
    slug: 'pro',
    priceMonthly: 29,
    tagline: 'Real-time collaboration and SLA workflows for growing SaaS.',
    features: [
      'Up to 25 support agents',
      'Unlimited tickets & comment threads',
      'Live SSE updates across browsers',
      'Role-based access control & priority queues',
    ],
    isPopular: true,
  },
  {
    id: 'plan_enterprise',
    name: 'Enterprise',
    slug: 'enterprise',
    priceMonthly: 99,
    tagline: 'Dedicated throughput, audit controls, and custom SLAs.',
    features: [
      'Unlimited agents & customer seats',
      'Custom workflow policies & audit logs',
      '99.99% uptime SLA & priority onboarding',
      'Dedicated tenant isolation guarantees',
    ],
    isPopular: false,
  },
];

async function getPlans(): Promise<{ plans: Plan[]; source: string }> {
  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/plans`, {
      next: { revalidate: 120 },
    });
    if (!res.ok) {
      return { plans: FALLBACK_PLANS, source: 'fallback' };
    }
    const json = (await res.json()) as { data?: { plans?: Plan[] } };
    if (json.data?.plans && json.data.plans.length > 0) {
      return { plans: json.data.plans, source: 'api' };
    }
    return { plans: FALLBACK_PLANS, source: 'fallback' };
  } catch {
    return { plans: FALLBACK_PLANS, source: 'fallback' };
  }
}

export default async function PricingPage() {
  const { plans } = await getPlans();

  return (
    <div className="space-y-10 py-4">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
          Incremental Static Regeneration (ISR &middot; 120s)
        </span>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
          Simple, transparent tenant pricing
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
          Fetched from <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs dark:bg-slate-800">GET /api/v1/plans</code> and cached with a 120-second revalidation window.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative flex flex-col rounded-2xl border p-7 shadow-sm ${
              plan.isPopular
                ? 'border-indigo-500 bg-white ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-slate-900'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            {plan.isPopular && (
              <span className="absolute -top-3 right-6 rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-bold text-white">
                Most Popular
              </span>
            )}
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {plan.name}
            </h2>
            <p className="mt-2 min-h-[2.5rem] text-sm text-slate-600 dark:text-slate-300">
              {plan.tagline}
            </p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                ${plan.priceMonthly}
              </span>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                / month
              </span>
            </div>

            <ul className="mt-6 flex-1 space-y-3">
              {plan.features.map((feature) => (
                <li
                  key={feature}
                  className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/register"
              className={`mt-8 block rounded-xl px-4 py-2.5 text-center text-sm font-semibold transition ${
                plan.isPopular
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                  : 'border border-slate-300 text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Get started with {plan.name}
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
