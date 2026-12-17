import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { execute, queryOne, saveDatabase } from './database';

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

/**
 * Seeds default pricing plans and demo multi-tenant accounts/tickets if the database is empty.
 */
export async function seedDatabase(): Promise<void> {
  const existingPlans = queryOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM plans'
  );

  if (!existingPlans || existingPlans.count === 0) {
    const plans = [
      {
        id: 'plan_free',
        name: 'Free',
        slug: 'free',
        price_monthly: 0,
        tagline: 'Essential ticketing for small teams getting started.',
        features: [
          'Up to 3 support agents',
          '100 active tickets per month',
          'Multi-tenant workspace isolation',
          'Email & web portal support',
        ],
        is_popular: 0,
        sort_order: 1,
      },
      {
        id: 'plan_pro',
        name: 'Pro',
        slug: 'pro',
        price_monthly: 29,
        tagline: 'Real-time collaboration and SLA workflows for growing SaaS.',
        features: [
          'Up to 25 support agents',
          'Unlimited tickets & comment threads',
          'Live SSE updates across browsers',
          'Role-based access control & priority queues',
        ],
        is_popular: 1,
        sort_order: 2,
      },
      {
        id: 'plan_enterprise',
        name: 'Enterprise',
        slug: 'enterprise',
        price_monthly: 99,
        tagline: 'Dedicated throughput, audit controls, and custom SLAs.',
        features: [
          'Unlimited agents & customer seats',
          'Custom workflow policies & audit logs',
          '99.99% uptime SLA & priority onboarding',
          'Dedicated tenant isolation guarantees',
        ],
        is_popular: 0,
        sort_order: 3,
      },
    ];

    for (const plan of plans) {
      execute(
        `INSERT INTO plans (id, name, slug, price_monthly, tagline, features_json, is_popular, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          plan.id,
          plan.name,
          plan.slug,
          plan.price_monthly,
          plan.tagline,
          JSON.stringify(plan.features),
          plan.is_popular,
          plan.sort_order,
        ],
        false
      );
    }
  }

  const existingTenants = queryOne<{ count: number }>(
    'SELECT COUNT(*) as count FROM tenants'
  );
  if (existingTenants && existingTenants.count > 0) {
    saveDatabase();
    return;
  }

  const now = new Date();
  const minutesAgo = (mins: number) =>
    new Date(now.getTime() - mins * 60_000).toISOString();

  const passwordHash = await bcrypt.hash('Password123!', 10);

  // Tenant 1: Acme Corp
  const acmeTenantId = 'ten_acme00000001';
  execute(
    `INSERT INTO tenants (id, name, slug, plan, created_at) VALUES (?, ?, ?, ?, ?)`,
    [acmeTenantId, 'Acme Corp', 'acme', 'pro', minutesAgo(1000)],
    false
  );

  const acmeAdminId = 'usr_acme_admin01';
  const acmeAgentId = 'usr_acme_agent01';
  const acmeCustomerId = 'usr_acme_cust001';

  execute(
    `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [acmeAdminId, acmeTenantId, 'Alice Admin', 'admin@acme.com', passwordHash, 'admin', minutesAgo(990)],
    false
  );
  execute(
    `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [acmeAgentId, acmeTenantId, 'Bob Agent', 'agent@acme.com', passwordHash, 'agent', minutesAgo(980)],
    false
  );
  execute(
    `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [acmeCustomerId, acmeTenantId, 'Charlie Customer', 'customer@acme.com', passwordHash, 'customer', minutesAgo(970)],
    false
  );

  const acmeTickets = [
    {
      id: 'tkt_acme00000001',
      created_by: acmeCustomerId,
      assigned_to: acmeAgentId,
      title: 'SSO login redirects to blank callback page',
      description:
        'When signing in via Okta SAML on Chrome, the callback URL displays a blank screen after exchanging the assertion.',
      status: 'open',
      priority: 'urgent',
      mins: 240,
    },
    {
      id: 'tkt_acme00000002',
      created_by: acmeCustomerId,
      assigned_to: acmeAgentId,
      title: 'Invoice PDF export missing VAT registration number',
      description:
        'Our finance team needs the company VAT registration number printed in the header of monthly PDF invoices.',
      status: 'in_progress',
      priority: 'high',
      mins: 190,
    },
    {
      id: 'tkt_acme00000003',
      created_by: acmeCustomerId,
      assigned_to: acmeAgentId,
      title: 'Webhook delivery retries stop after 2 attempts',
      description:
        'Configured exponential backoff for ticket.updated webhooks, but logs show only 2 retries before marking the endpoint inactive.',
      status: 'resolved',
      priority: 'medium',
      mins: 150,
    },
    {
      id: 'tkt_acme00000004',
      created_by: acmeCustomerId,
      assigned_to: acmeAgentId,
      title: 'Update billing contact email to finance@acme.com',
      description:
        'Please switch automated monthly invoice notifications from billing-old@acme.com to finance@acme.com.',
      status: 'closed',
      priority: 'low',
      mins: 120,
    },
    {
      id: 'tkt_acme00000005',
      created_by: acmeCustomerId,
      assigned_to: null,
      title: 'Dark mode contrast on exported CSV preview table',
      description:
        'Column headers in the CSV import preview look slightly muted when dark theme is enabled on Safari.',
      status: 'open',
      priority: 'medium',
      mins: 75,
    },
    {
      id: 'tkt_acme00000006',
      created_by: acmeAdminId,
      assigned_to: acmeAgentId,
      title: 'Provision EU-West read replica for compliance audit',
      description:
        'Internal compliance team requested a snapshot schedule for EU tenant reporting.',
      status: 'in_progress',
      priority: 'high',
      mins: 45,
    },
  ];

  for (const t of acmeTickets) {
    const ts = minutesAgo(t.mins);
    execute(
      `INSERT INTO tickets (id, tenant_id, created_by, assigned_to, title, description, status, priority, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        t.id,
        acmeTenantId,
        t.created_by,
        t.assigned_to,
        t.title,
        t.description,
        t.status,
        t.priority,
        ts,
        ts,
      ],
      false
    );
  }

  execute(
    `INSERT INTO comments (id, ticket_id, tenant_id, user_id, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      uid('cmt'),
      'tkt_acme00000001',
      acmeTenantId,
      acmeAgentId,
      'Thanks Charlie — we are inspecting the SAML ACS callback logs now and will update you shortly.',
      minutesAgo(200),
    ],
    false
  );
  execute(
    `INSERT INTO comments (id, ticket_id, tenant_id, user_id, body, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      uid('cmt'),
      'tkt_acme00000002',
      acmeTenantId,
      acmeAgentId,
      'Template patch is in review; VAT field will appear on regenerated invoices.',
      minutesAgo(160),
    ],
    false
  );

  // Tenant 2: Globex Inc (for multi-tenant isolation verification)
  const globexTenantId = 'ten_globex000002';
  execute(
    `INSERT INTO tenants (id, name, slug, plan, created_at) VALUES (?, ?, ?, ?, ?)`,
    [globexTenantId, 'Globex Inc', 'globex', 'enterprise', minutesAgo(900)],
    false
  );

  const globexAdminId = 'usr_globex_adm01';
  const globexCustomerId = 'usr_globex_cst01';

  execute(
    `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [globexAdminId, globexTenantId, 'Grace Globex', 'admin@globex.com', passwordHash, 'admin', minutesAgo(890)],
    false
  );
  execute(
    `INSERT INTO users (id, tenant_id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [globexCustomerId, globexTenantId, 'Gary Globex', 'customer@globex.com', passwordHash, 'customer', minutesAgo(880)],
    false
  );

  execute(
    `INSERT INTO tickets (id, tenant_id, created_by, assigned_to, title, description, status, priority, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'tkt_globex000001',
      globexTenantId,
      globexCustomerId,
      globexAdminId,
      'Globex confidential API key rotation request',
      'Tenant-isolated ticket belonging strictly to Globex Inc.',
      'open',
      'high',
      minutesAgo(60),
      minutesAgo(60),
    ],
    false
  );

  saveDatabase();
}
