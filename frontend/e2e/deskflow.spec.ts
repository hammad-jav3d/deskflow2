import { test, expect, type Page } from '@playwright/test';

async function loginAs(page: Page, email: string, password = 'Password123!') {
  await page.goto('/login');
  await page.getByLabel('Work Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: /sign in/i }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test.describe('DeskFlow Full-Stack E2E Journeys', () => {
  test('1. Customer journey: log in -> create a ticket -> see it in the list', async ({
    page,
  }) => {
    const ticketTitle = `Playwright Ticket ${Date.now()}`;

    await loginAs(page, 'customer@acme.com');
    await page.getByRole('link', { name: 'Tickets', exact: true }).click();
    await expect(page).toHaveURL(/\/tickets$/);

    await page.getByRole('button', { name: /new ticket/i }).click();
    await page.getByLabel('Title').fill(ticketTitle);
    await page.getByLabel('Priority', { exact: true }).selectOption('high');
    await page
      .getByLabel('Description')
      .fill('End-to-end Playwright verification of ticket creation via Server Action.');
    await page.getByRole('button', { name: /submit ticket/i }).click();

    await expect(page.getByTestId('ticket-list')).toContainText(ticketTitle);
  });

  test('2. Wrong password shows inline server error and stays on /login', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Work Email').fill('customer@acme.com');
    await page.getByLabel('Password').fill('DefinitelyWrongPassword!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(
      page.getByRole('alert').filter({ hasText: /invalid email or password/i })
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('3. Two-browser acceptance demo: live updates, optimistic 409 rollback, and 403 /admin/users', async ({
    browser,
  }) => {
    const liveTitle = `Live Sync Ticket ${Date.now()}`;

    const customerContext = await browser.newContext();
    const agentContext = await browser.newContext();
    const customerPage = await customerContext.newPage();
    const agentPage = await agentContext.newPage();

    try {
      await loginAs(customerPage, 'customer@acme.com');
      await loginAs(agentPage, 'agent@acme.com');

      // Agent stays on /tickets list (no reload will happen)
      await agentPage.goto('/tickets');
      await expect(agentPage.getByTestId('ticket-list')).toBeVisible();
      // Give EventSource a moment to connect
      await agentPage.waitForTimeout(500);

      // (1) Customer creates ticket -> appears in Agent's list without refresh
      await customerPage.goto('/tickets');
      await customerPage.getByRole('button', { name: /new ticket/i }).click();
      await customerPage.getByLabel('Title').fill(liveTitle);
      await customerPage.getByLabel('Priority', { exact: true }).selectOption('urgent');
      await customerPage
        .getByLabel('Description')
        .fill('Verifying real-time SSE broadcast across two browser sessions.');
      await customerPage.getByRole('button', { name: /submit ticket/i }).click();

      await expect(customerPage.getByTestId('ticket-list')).toContainText(
        liveTitle
      );
      await expect(agentPage.getByTestId('ticket-list')).toContainText(
        liveTitle
      );

      // Both open the newly created ticket detail page
      await agentPage.getByRole('link', { name: new RegExp(liveTitle) }).click();
      await customerPage
        .getByRole('link', { name: new RegExp(liveTitle) })
        .click();

      await expect(
        agentPage.getByTestId('ticket-detail-status')
      ).toContainText('Open');
      await expect(
        customerPage.getByTestId('ticket-detail-status')
      ).toContainText('Open');
      await customerPage.waitForTimeout(500);

      // (3) Invalid status transition (open -> closed) shows inline error & rolls back to Open
      await agentPage.getByTestId('status-btn-closed').click();
      await expect(agentPage.getByTestId('status-error')).toContainText(
        /invalid status transition/i
      );
      await expect(
        agentPage.getByTestId('ticket-detail-status')
      ).toContainText('Open');

      // (2) Agent transitions open -> in_progress -> Customer detail page updates live without refresh
      await agentPage.getByTestId('status-btn-in_progress').click();
      await expect(
        agentPage.getByTestId('ticket-detail-status')
      ).toContainText('In Progress');
      await expect(
        customerPage.getByTestId('ticket-detail-status')
      ).toContainText('In Progress');

      // (4) Customer visiting /admin/users gets 403 page
      const adminResp = await customerPage.goto('/admin/users');
      expect(adminResp?.status()).toBe(403);
      await expect(customerPage.getByText('403 Forbidden')).toBeVisible();
      await expect(
        customerPage.getByRole('heading', { name: /access restricted/i })
      ).toBeVisible();
    } finally {
      await customerContext.close();
      await agentContext.close();
    }
  });
});
