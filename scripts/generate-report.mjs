import fs from 'node:fs';
import path from 'node:path';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const ROOT_DIR = process.cwd();
const SCREENSHOT_DIR = path.join(ROOT_DIR, 'report', 'screenshots');
const OUTPUT_DOCX = path.join(ROOT_DIR, 'DeskFlow_Lab_Assignment_4_Report.docx');

function heading1(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 140 },
  });
}

function heading2(text) {
  return new Paragraph({
    text,
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
  });
}

function para(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120 },
    children: [
      new TextRun({
        text,
        size: 22,
        bold: Boolean(opts.bold),
        italics: Boolean(opts.italics),
        color: opts.color || '1E293B',
      }),
    ],
  });
}

function bullet(label, text) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { after: 80 },
    children: [
      new TextRun({ text: label, bold: true, size: 21, color: '0F172A' }),
      new TextRun({ text, size: 21, color: '334155' }),
    ],
  });
}

function makeTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { fill: '1E3A8A', type: ShadingType.CLEAR },
          margins: { top: 100, bottom: 100, left: 120, right: 120 },
          children: [
            new Paragraph({
              children: [
                new TextRun({
                  text: h,
                  bold: true,
                  size: 20,
                  color: 'FFFFFF',
                }),
              ],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (cells, rowIdx) =>
      new TableRow({
        children: cells.map(
          (val) =>
            new TableCell({
              shading: {
                fill: rowIdx % 2 === 1 ? 'F8FAFC' : 'FFFFFF',
                type: ShadingType.CLEAR,
              },
              margins: { top: 90, bottom: 90, left: 120, right: 120 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: String(val),
                      size: 19,
                      color: '1E293B',
                    }),
                  ],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows],
  });
}

function readPngDimensions(buffer) {
  // PNG width/height sit at bytes 16..24 in IHDR chunk
  if (buffer.length > 24 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }
  return { width: 1280, height: 720 };
}

function screenshotBlock(filename, caption, maxWidthPx = 580) {
  const fullPath = path.join(SCREENSHOT_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    return [
      new Paragraph({
        spacing: { before: 120, after: 160 },
        border: {
          top: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
          bottom: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
          left: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
          right: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
        },
        children: [
          new TextRun({
            text: `[Pending Screenshot: ${filename}] — ${caption}`,
            italics: true,
            size: 20,
            color: '64748B',
          }),
        ],
      }),
    ];
  }

  const data = fs.readFileSync(fullPath);
  const dims = readPngDimensions(data);
  const targetWidth = Math.min(maxWidthPx, dims.width);
  const targetHeight = Math.round((dims.height / dims.width) * targetWidth);

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 140, after: 60 },
      children: [
        new ImageRun({
          data,
          transformation: {
            width: targetWidth,
            height: targetHeight,
          },
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: caption,
          italics: true,
          size: 19,
          color: '475569',
        }),
      ],
    }),
  ];
}

async function main() {
  const children = [
    // Cover / Formal Header
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 80 },
      children: [
        new TextRun({
          text: 'COMSATS UNIVERSITY ISLAMABAD',
          bold: true,
          size: 32,
          color: '1E3A8A',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: 'Department of Computer Science',
          bold: true,
          size: 24,
          color: '334155',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: 'Lab Assignment 4 — Advanced Web Technologies (CSC337)',
          size: 22,
          color: '475569',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 260 },
      children: [
        new TextRun({
          text: 'DeskFlow: Full-Stack Multi-Tenant Support-Ticket SaaS with Next.js 15',
          bold: true,
          size: 28,
          color: '0F172A',
        }),
      ],
    }),

    makeTable(
      ['Submission Field', 'Details'],
      [
        ['Course / CLO', 'AWT (CSC337) — CLO-6: Develop full-stack web applications using appropriate development practices'],
        ['Frontend Stack', 'Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS 4, TanStack Query 5, Zod, jose'],
        ['Backend Stack', 'Express + TypeScript + SQLite (sql.js) + JWT (httpOnly cookies) + Server-Sent Events (SSE)'],
        ['Testing & CI/CD', 'Jest + React Testing Library, Playwright (E2E), Postman + Newman, GitHub Actions, Docker Compose'],
        ['Git Repository Link', 'https://github.com/<your-username>/deskflow-lab4 (update with pushed repo URL)'],
        ['Vercel Frontend URL', 'https://<your-project>.vercel.app (update after Vercel deploy)'],
        ['Backend Deployment', 'Docker Compose (`docker compose up --build`) or Render/Railway URL'],
      ]
    ),

    // Section 1: Viva Architecture & Security Explanation
    heading1('1. Architecture, Security & Design Decisions (Viva Summary)'),
    para(
      'Backend Choice, Token Protection, and Multi-Tenant Isolation: DeskFlow uses a dedicated Express + TypeScript REST API backed by a relational SQLite database (sql.js) with foreign-key constraints, parameterized queries, and atomic disk persistence. Express provides explicit middleware control over authentication, role-based authorization, strict workflow state-machine validation (returning HTTP 409 on invalid transitions), and native Server-Sent Events (SSE) without extra WebSocket infrastructure overhead. Authentication tokens are never stored in localStorage: the Next.js Route Handlers (/api/auth/login, /api/auth/register, /api/auth/refresh) act as a Backend-for-Frontend (BFF) that stores both the short-lived JWT access token (15m) and rotating refresh token (7d) strictly inside httpOnly, SameSite=Lax cookies, while the backend stores only SHA-256 hashes of refresh tokens in SQLite so logged-out or rotated tokens cannot be replayed. Tenants are separated at every layer: every table (users, tickets, comments) carries a tenant_id foreign key derived strictly from the verified JWT payload (never from client request bodies), every SQL query filters by WHERE tenant_id = ?, cross-tenant ticket lookups return HTTP 404, customer accounts are further restricted to created_by = user.id, and the SSE broker broadcasts ticket/comment events exclusively to connected sockets sharing the same tenantId (and matching owner ID for customer sessions).'
    ),

    heading2('1.1 Client Boundary ("use client") Justification'),
    para(
      'All Next.js App Router pages (page.tsx) and layouts remain Server Components by default. Only interactive leaf components are marked "use client":'
    ),
    bullet('Providers.tsx & ThemeToggle.tsx: ', 'Manage React QueryClientProvider, dark-mode DOM class toggling, and accessible toast notifications.'),
    bullet('Navbar.tsx: ', 'Handles mobile menu toggle, logout POST request, and client-side /api/auth/me check on static public pages without making / or /pricing dynamic.'),
    bullet('LoginForm.tsx & RegisterForm.tsx: ', 'Run instant client-side Zod validation, display field-level errors, and submit credentials to /api/auth/*.'),
    bullet('TicketsWorkspace.tsx: ', 'Drives interactive filter/search/pagination via TanStack Query useTickets, subscribes to live SSE via useLiveUpdates, and invokes the createTicketAction Server Action.'),
    bullet('TicketDetailClient.tsx: ', 'Renders optimistic status transition buttons with HTTP 409 rollback, comment submission, and live SSE updates.'),
    bullet('UsersTable.tsx: ', 'Provides interactive role-change dropdowns backed by TanStack Query mutations for administrators.'),

    // Section 2: Rendering Strategies & Build Output
    heading1('2. Pages & Rendering Strategies (Verified with npm run build)'),
    para(
      'Every page in the application maps directly to its required Next.js rendering strategy, as confirmed by the production `npm run build` output below.'
    ),
    makeTable(
      ['Page / Route', 'Build Symbol', 'Rendering Strategy', 'One-Sentence Justification'],
      [
        ['/', '○ (Static)', 'Static Generation (SSG)', 'The public marketing landing page has no user-specific state and is pre-rendered once at build time for instant delivery.'],
        ['/pricing', '○ (2m / 1y)', 'ISR (120 seconds)', 'Fetches public subscription tiers from GET /api/v1/plans and caches the page with a 120-second revalidation window.'],
        ['/login', '○ (Static)', 'SSG + Client Form', 'Statically pre-renders the login shell while delegating Zod validation and credential submission to the client LoginForm.'],
        ['/register', '○ (Static)', 'SSG + Client Form', 'Statically pre-renders the registration shell while handling Zod validation and company creation in RegisterForm.'],
        ['/dashboard', 'ƒ (Dynamic)', 'Server-Side Rendered (SSR)', 'Verifies the httpOnly session cookie per request and fetches tenant-scoped stats and the five most recent tickets on the server.'],
        ['/tickets', 'ƒ (Dynamic)', 'SSR + TanStack Query + Server Action', 'Authenticates on the server before mounting client-side TanStack Query filtering/pagination and Server Action ticket creation.'],
        ['/tickets/[id]', 'ƒ (Dynamic)', 'SSR + Optimistic UI + SSE', 'Fetches ticket details on the server (with notFound(), loading.tsx, and error.tsx) and runs optimistic updates with 409 rollback and live SSE sync.'],
        ['/admin/users', 'ƒ (Dynamic)', 'SSR (Admin Only)', 'Enforces admin role checks in both Next.js middleware (403 rewrite) and the Server Component before rendering tenant user role controls.'],
        ['/forbidden', 'ƒ (Dynamic)', 'SSR (403 Page)', 'Renders the 403 Access Restricted page dynamically so unauthorized users retain accurate navigation state.'],
      ]
    ),
    ...screenshotBlock('17_next_build_output.png', 'Figure 1: Actual `npm run build` output showing route symbols matching the Rendering Strategy table.'),

    // Section 3: Application Page Screenshots (Both Roles & Themes)
    heading1('3. Page-by-Page Walkthrough & Role-Based Screenshots'),
    heading2('3.1 Landing Page (/ — SSG) in Light & Dark Modes'),
    ...screenshotBlock('01_landing_light.png', 'Figure 2: Landing page (/) in Light Mode (SSG).'),
    ...screenshotBlock('02_landing_dark.png', 'Figure 3: Landing page (/) in Dark Mode verifying readable contrast in both themes.'),

    heading2('3.2 Pricing Page (/pricing — ISR 120s)'),
    ...screenshotBlock('03_pricing_isr.png', 'Figure 4: Pricing page (/pricing) rendered via ISR (120s) from GET /api/v1/plans.'),

    heading2('3.3 Authentication Pages (/login & /register — Zod + Inline Errors)'),
    ...screenshotBlock('04_login_validation.png', 'Figure 5: Login page (/login) showing client-side Zod field-level validation errors.'),
    ...screenshotBlock('04b_login_server_error.png', 'Figure 6: Login page (/login) displaying an inline server error on invalid credentials.'),
    ...screenshotBlock('05_register.png', 'Figure 7: Company registration page (/register) for creating a new tenant and admin account.'),

    heading2('3.4 Protected Dashboard (/dashboard — SSR, Admin vs Customer)'),
    ...screenshotBlock('06_dashboard_admin.png', 'Figure 8: Dashboard (/dashboard) logged in as Acme Admin showing tenant-wide status cards, 5 recent tickets, and Admin Users nav link.'),
    ...screenshotBlock('07_dashboard_customer.png', 'Figure 9: Dashboard (/dashboard) logged in as Acme Customer showing only the customer’s own tickets and role-filtered navigation.'),

    heading2('3.5 Tickets Workspace (/tickets — TanStack Query + Server Action)'),
    ...screenshotBlock('08_tickets_customer.png', 'Figure 10: Tickets list (/tickets) as Acme Customer with filters, search, pagination, and live SSE badge.'),
    ...screenshotBlock('09_tickets_agent.png', 'Figure 11: Tickets list (/tickets) as Acme Agent showing all tenant tickets.'),
    ...screenshotBlock('10_new_ticket_form.png', 'Figure 12: New Ticket creation form submitted via a Next.js Server Action.'),

    heading2('3.6 Ticket Detail (/tickets/[id] — Agent Controls vs Customer View)'),
    ...screenshotBlock('11_ticket_detail_agent.png', 'Figure 13: Ticket detail (/tickets/[id]) for Acme Agent displaying workflow transition buttons and comment thread.'),
    ...screenshotBlock('12_ticket_detail_customer.png', 'Figure 14: Ticket detail (/tickets/[id]) for Acme Customer hiding agent workflow buttons while keeping live updates and comments.'),

    heading2('3.7 Admin Users Console (/admin/users — Admin vs 403 Forbidden)'),
    ...screenshotBlock('13_admin_users_admin.png', 'Figure 15: Admin Users page (/admin/users) visible to Acme Admin with inline role management.'),
    ...screenshotBlock('14_admin_users_403_customer.png', 'Figure 16: Acme Customer accessing /admin/users receives HTTP 403 and renders the 403 Forbidden page.'),

    // Section 4: Acceptance Demonstrations
    heading1('4. Acceptance Demonstration: Live Updates & Optimistic Rollback'),
    heading2('4.1 Two-Browser Live SSE Synchronization (No Page Refresh)'),
    para(
      'With Browser 1 logged in as Acme Customer and Browser 2 logged in as Acme Agent: (1) Customer creates a ticket and it appears immediately in Agent’s /tickets list via SSE; (2) Agent transitions the ticket from Open to In Progress and Customer’s open /tickets/[id] page updates automatically without refreshing.'
    ),
    ...screenshotBlock('15_live_update_demo.png', 'Figure 17: Side-by-side two-browser demonstration of live ticket creation and live status synchronization via SSE.', 610),

    heading2('4.2 Optimistic Update & Rollback on Invalid Status Transition (HTTP 409)'),
    para(
      'When an agent clicks Closed on a ticket currently in Open state, the UI optimistically transitions and immediately receives HTTP 409 Conflict (INVALID_STATUS_TRANSITION) from PATCH /api/v1/tickets/:id, rolling back the badge to Open and displaying the inline error alert and toast.'
    ),
    ...screenshotBlock('16_optimistic_rollback_409.png', 'Figure 18: Optimistic update rolled back to Open with inline HTTP 409 error alert and toast notification.'),

    // Section 5: Automated Testing
    heading1('5. Automated Testing Evidence (Jest, Playwright, Postman/Newman)'),
    heading2('5.1 Jest & React Testing Library (6 Suites, 9 Passing Tests)'),
    para(
      'Includes two component tests (StatusBadge, StatCard), two Zod form-validation tests (LoginForm, RegisterForm), one mocked data-hook test (useTickets), and one role-based rendering test (Navbar + TicketDetailClient).'
    ),
    ...screenshotBlock('18_jest_tests.png', 'Figure 19: `npm test` (Jest + React Testing Library) passing all 6 suites and 9 tests.'),

    heading2('5.2 Playwright End-to-End & Acceptance Suite'),
    para(
      'Covers the full customer journey (login → create ticket → see in list), wrong-password inline error check, and the complete two-browser live-update + 409 rollback + 403 /admin/users acceptance workflow.'
    ),
    ...screenshotBlock('19_playwright_tests.png', 'Figure 20: `npx playwright test` passing all end-to-end and multi-browser tests.'),

    heading2('5.3 Postman Collection & Newman CLI Run (0 Failed Assertions)'),
    para(
      'Covers all endpoints in the minimum API contract (plans, register, login, refresh rotation & replay rejection, ticket CRUD, tenant isolation 404, workflow 409 & valid transitions, comments, stats, admin users, and logout).'
    ),
    ...screenshotBlock('20_newman_run.png', 'Figure 21: `npx newman run` passing 24 requests and 37 assertions with 0 failures.'),

    // Section 6: GitHub Actions CI & Vercel / Docker Deployment
    heading1('6. CI/CD (GitHub Actions), Docker Compose & Vercel Deployment'),
    para(
      'A GitHub Actions workflow (.github/workflows/ci.yml) runs backend typecheck/build and frontend lint, typecheck, Jest tests, and Next.js production build on every push to main. A multi-service docker-compose.yml starts both backend and frontend with one command (`docker compose up --build`).'
    ),
    ...screenshotBlock(
      '21_github_actions.png',
      'Figure 22: GitHub Actions CI workflow run (push the repo to GitHub, save screenshot as report/screenshots/21_github_actions.png, and run `npm run report:generate` to embed automatically).'
    ),
    ...screenshotBlock(
      '22_vercel_deploy.png',
      'Figure 23: Live Vercel deployment screenshot (deploy frontend/ on Vercel with BACKEND_URL & JWT_ACCESS_SECRET, save screenshot as report/screenshots/22_vercel_deploy.png, and re-run `npm run report:generate`).'
    ),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUTPUT_DOCX, buffer);
  console.log(`Generated Word report at: ${OUTPUT_DOCX} (${buffer.length} bytes)`);
}

main().catch((err) => {
  console.error('Failed to generate Word report:', err);
  process.exit(1);
});
