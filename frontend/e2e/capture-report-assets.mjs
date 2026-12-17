import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';
const ROOT_DIR = path.resolve(process.cwd(), '..');
const SCREENSHOT_DIR = path.join(ROOT_DIR, 'report', 'screenshots');
const LOGS_DIR = path.join(ROOT_DIR, 'report', 'logs');

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function login(page, email, password = 'Password123!') {
  await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
  await page.getByLabel('Work Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await page.waitForURL('**/dashboard');
  await page.waitForLoadState('networkidle');
}

async function renderTerminalImage(browser, logFile, title, outName) {
  const logPath = path.join(LOGS_DIR, logFile);
  const raw = fs.existsSync(logPath)
    ? fs.readFileSync(logPath, 'utf8').trim()
    : `[Log file ${logFile} not found]`;
  const escaped = raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const page = await browser.newPage({ viewport: { width: 1200, height: 820 } });
  await page.setContent(`
    <!doctype html>
    <html>
      <head>
        <style>
          body {
            margin: 0;
            padding: 24px;
            background: #0f172a;
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            color: #e2e8f0;
          }
          .window {
            border-radius: 12px;
            border: 1px solid #334155;
            background: #020617;
            overflow: hidden;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
          }
          .titlebar {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 16px;
            background: #1e293b;
            border-bottom: 1px solid #334155;
            font-size: 13px;
            font-weight: 600;
            color: #94a3b8;
          }
          .dot { width: 11px; height: 11px; border-radius: 50%; display: inline-block; }
          .red { background: #ef4444; }
          .yellow { background: #f59e0b; }
          .green { background: #10b981; }
          pre {
            margin: 0;
            padding: 18px 20px;
            font-size: 12.5px;
            line-height: 1.48;
            white-space: pre-wrap;
            word-break: break-word;
            color: #d1fae5;
          }
        </style>
      </head>
      <body>
        <div class="window">
          <div class="titlebar">
            <span class="dot red"></span>
            <span class="dot yellow"></span>
            <span class="dot green"></span>
            <span style="margin-left: 8px;">${title}</span>
          </div>
          <pre>${escaped}</pre>
        </div>
      </body>
    </html>
  `);

  const height = await page.evaluate(() =>
    Math.min(1800, Math.max(420, document.body.scrollHeight + 16))
  );
  await page.setViewportSize({ width: 1200, height });
  await page.screenshot({
    path: path.join(SCREENSHOT_DIR, outName),
    fullPage: true,
  });
  await page.close();
}

async function main() {
  const browser = await chromium.launch();

  try {
    // 1. Public pages (Light + Dark)
    const publicCtx = await browser.newContext({
      viewport: { width: 1366, height: 860 },
    });
    const publicPage = await publicCtx.newPage();

    await publicPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '01_landing_light.png'),
      fullPage: true,
    });

    await publicPage.getByRole('button', { name: /switch to dark mode/i }).click();
    await publicPage.waitForTimeout(200);
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '02_landing_dark.png'),
      fullPage: true,
    });
    await publicPage.getByRole('button', { name: /switch to light mode/i }).click();

    await publicPage.goto(`${BASE_URL}/pricing`, { waitUntil: 'networkidle' });
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '03_pricing_isr.png'),
      fullPage: true,
    });

    // Login Zod validation screenshot
    await publicPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await publicPage.getByLabel('Work Email').fill('invalid-email');
    await publicPage.getByRole('button', { name: /sign in/i }).click();
    await publicPage.waitForTimeout(150);
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '04_login_validation.png'),
    });

    // Login inline server error screenshot
    await publicPage.getByLabel('Work Email').fill('customer@acme.com');
    await publicPage.getByLabel('Password').fill('WrongPass123!');
    await publicPage.getByRole('button', { name: /sign in/i }).click();
    await publicPage
      .getByRole('alert')
      .filter({ hasText: /invalid email or password/i })
      .waitFor({ state: 'visible' });
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '04b_login_server_error.png'),
    });

    // Register page screenshot
    await publicPage.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await publicPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '05_register.png'),
    });
    await publicCtx.close();

    // 2. Admin role screenshots (/dashboard, /admin/users)
    const adminCtx = await browser.newContext({
      viewport: { width: 1366, height: 860 },
    });
    const adminPage = await adminCtx.newPage();
    await login(adminPage, 'admin@acme.com');
    await adminPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '06_dashboard_admin.png'),
      fullPage: true,
    });

    await adminPage.goto(`${BASE_URL}/admin/users`, { waitUntil: 'networkidle' });
    await adminPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '13_admin_users_admin.png'),
      fullPage: true,
    });
    await adminCtx.close();

    // 3. Two-browser Customer + Agent flow (Dashboard, Tickets, New Ticket, Live Sync, 409 Rollback, 403)
    const customerCtx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
    });
    const agentCtx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
    });
    const customerPage = await customerCtx.newPage();
    const agentPage = await agentCtx.newPage();

    await login(customerPage, 'customer@acme.com');
    await customerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '07_dashboard_customer.png'),
      fullPage: true,
    });

    await login(agentPage, 'agent@acme.com');
    await agentPage.goto(`${BASE_URL}/tickets`, { waitUntil: 'networkidle' });
    await agentPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '09_tickets_agent.png'),
      fullPage: true,
    });

    await customerPage.goto(`${BASE_URL}/tickets`, { waitUntil: 'networkidle' });
    await customerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '08_tickets_customer.png'),
      fullPage: true,
    });

    // Open New Ticket Form & capture
    const demoTitle = `SSE Live Sync Demo Ticket ${Math.floor(Math.random() * 900 + 100)}`;
    await customerPage.getByRole('button', { name: /new ticket/i }).click();
    await customerPage.getByLabel('Title').fill(demoTitle);
    await customerPage.getByLabel('Priority', { exact: true }).selectOption('urgent');
    await customerPage
      .getByLabel('Description')
      .fill('Live-update acceptance demo: customer submits ticket and agent receives it in real time without refresh.');
    await customerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '10_new_ticket_form.png'),
    });

    await customerPage.waitForTimeout(400);
    await customerPage.getByRole('button', { name: /submit ticket/i }).click();
    await customerPage.getByTestId('ticket-list').getByText(demoTitle).waitFor({
      state: 'visible',
    });
    await agentPage.getByTestId('ticket-list').getByText(demoTitle).waitFor({
      state: 'visible',
    });
    await agentPage.waitForTimeout(300);

    const custListImg = (await customerPage.screenshot()).toString('base64');
    const agentListImg = (await agentPage.screenshot()).toString('base64');

    // Open detail in both browsers
    await agentPage.getByRole('link', { name: new RegExp(demoTitle) }).click();
    await agentPage.waitForLoadState('networkidle');
    await customerPage.getByRole('link', { name: new RegExp(demoTitle) }).click();
    await customerPage.waitForLoadState('networkidle');
    await customerPage.waitForTimeout(400);

    await agentPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '11_ticket_detail_agent.png'),
      fullPage: true,
    });
    await customerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '12_ticket_detail_customer.png'),
      fullPage: true,
    });

    // Optimistic 409 rollback screenshot
    await agentPage.getByTestId('status-btn-closed').click();
    await agentPage.getByTestId('status-error').waitFor({ state: 'visible' });
    await agentPage.waitForTimeout(250);
    await agentPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '16_optimistic_rollback_409.png'),
      fullPage: true,
    });

    // Valid transition open -> in_progress & live update on Customer's detail page without refresh
    await agentPage.getByTestId('status-btn-in_progress').click();
    await customerPage
      .getByTestId('ticket-detail-status')
      .getByText('In Progress')
      .waitFor({ state: 'visible' });
    await customerPage.waitForTimeout(300);

    const agentDetailImg = (await agentPage.screenshot()).toString('base64');
    const custDetailImg = (await customerPage.screenshot()).toString('base64');

    // Build side-by-side live-update composite screenshot
    const compositePage = await browser.newPage({
      viewport: { width: 1440, height: 1120 },
    });
    await compositePage.setContent(`
      <!doctype html>
      <html>
        <body style="margin:0;padding:24px;background:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;">
          <h2 style="margin:0 0 14px;color:#0f172a;font-size:20px;">
            Two-Browser Live SSE Synchronization Demonstration (No Page Refresh)
          </h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px;">
              <div style="font-size:13px;font-weight:700;color:#4f46e5;margin-bottom:8px;">
                1A. Browser 1 (Acme Customer) — Created Ticket via Server Action
              </div>
              <img src="data:image/png;base64,${custListImg}" style="width:100%;border-radius:6px;border:1px solid #e2e8f0;" />
            </div>
            <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px;">
              <div style="font-size:13px;font-weight:700;color:#059669;margin-bottom:8px;">
                1B. Browser 2 (Acme Agent) — Received Ticket Live via SSE
              </div>
              <img src="data:image/png;base64,${agentListImg}" style="width:100%;border-radius:6px;border:1px solid #e2e8f0;" />
            </div>
            <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px;">
              <div style="font-size:13px;font-weight:700;color:#4f46e5;margin-bottom:8px;">
                2A. Browser 2 (Acme Agent) — Transitioned Status to In Progress
              </div>
              <img src="data:image/png;base64,${agentDetailImg}" style="width:100%;border-radius:6px;border:1px solid #e2e8f0;" />
            </div>
            <div style="background:#fff;border:1px solid #cbd5e1;border-radius:10px;padding:10px;">
              <div style="font-size:13px;font-weight:700;color:#059669;margin-bottom:8px;">
                2B. Browser 1 (Acme Customer) — Detail Page Updated Live Without Refresh
              </div>
              <img src="data:image/png;base64,${custDetailImg}" style="width:100%;border-radius:6px;border:1px solid #e2e8f0;" />
            </div>
          </div>
        </body>
      </html>
    `);
    await compositePage.screenshot({
      path: path.join(SCREENSHOT_DIR, '15_live_update_demo.png'),
      fullPage: true,
    });
    await compositePage.close();

    // Customer visiting /admin/users -> 403 Forbidden
    await customerPage.goto(`${BASE_URL}/admin/users`, {
      waitUntil: 'networkidle',
    });
    await customerPage.screenshot({
      path: path.join(SCREENSHOT_DIR, '14_admin_users_403_customer.png'),
    });

    await customerCtx.close();
    await agentCtx.close();

    // 4. Terminal output screenshots from real saved logs
    await renderTerminalImage(
      browser,
      'next-build.txt',
      'npm run build — Next.js 15 Route & Rendering Strategy Output',
      '17_next_build_output.png'
    );
    await renderTerminalImage(
      browser,
      'jest.txt',
      'npm test — Jest & React Testing Library Results',
      '18_jest_tests.png'
    );
    await renderTerminalImage(
      browser,
      'playwright.txt',
      'npx playwright test — End-to-End & Multi-Browser Acceptance Tests',
      '19_playwright_tests.png'
    );
    await renderTerminalImage(
      browser,
      'newman.txt',
      'npx newman run — Postman API Contract Suite (0 Failed Assertions)',
      '20_newman_run.png'
    );

    console.log('Captured all report screenshots in:', SCREENSHOT_DIR);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('Failed to capture screenshots:', err);
  process.exit(1);
});
