import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('Reservations & Renewals (TC-06, TC-07)', () => {
  test('TC-06: Reservation / hold queue — unavailable book can be reserved and borrower enters the queue', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.goto('/student/search');
    await page.locator('#search').fill('Compilers');
    await page.locator('#searchForm button[type="submit"]').click();

    const allBooks = page.locator('#all-books-panel');
    await expect(allBooks).toContainText('Compilers: Principles');
    await allBooks.getByRole('button', { name: 'Join Hold' }).first().click();

    // Confirm modal
    const confirmDialog = page.getByRole('dialog', { name: 'Join hold queue' });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Join hold', exact: true }).click();

    await expect(page.getByRole('status').first()).toContainText(/joined the hold queue/i);

    // Borrower sees hold in queue on dashboard
    await page.goto('/student/dashboard');
    await expect(page.locator('app-reservation-queue')).toContainText('Compilers: Principles');
    await expect(page.locator('app-reservation-queue')).toContainText(/Queue 01/i);

    // Staff sees borrower in reservation queue and can fulfil it
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/reservations');
    await expect(page.locator('table')).toContainText('Compilers: Principles');
    await expect(page.locator('table')).toContainText('Maria Santos');
    await page.getByRole('button', { name: 'Fulfil' }).first().click();
    await expect(page.getByRole('status').first()).toContainText(/fulfilled/i);

    if (state) {
      expect(state.holds[0]?.status).toBe('fulfilled');
      expect(state.holds[0]?.queue_position).toBe(1);
    }
  });

  test('TC-07: Renewal request — eligible renewal follows configured rules and extends due date after approval', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);
    const originalDueDate = state?.loans.find((l) => l.transaction_code === 'TXN-SEED-100')?.due_date;

    // Borrower submits renewal request for active eligible loan
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await page.getByRole('button', { name: 'Renew' }).first().click();

    await expect(page.locator('app-renewal-modal')).toContainText('Discrete Mathematics');
    await page.locator('app-renewal-modal textarea[name="reason"]').fill('Need extra time for exam review');
    await page.getByRole('button', { name: 'Request +7 days' }).click();

    await expect(page.locator('app-renewal-modal textarea[name="reason"]')).toBeHidden();

    // Staff approves renewal
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/renewals');
    await expect(page.locator('table')).toContainText('Discrete Mathematics');
    await expect(page.locator('table')).toContainText('Need extra time for exam review');
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await expect(page.getByRole('status').first()).toContainText(/approved/i);

    if (state && originalDueDate) {
      const updated = state.loans.find((l) => l.transaction_code === 'TXN-SEED-100');
      expect(updated?.renewal_count).toBe(1);
      expect(updated?.due_date).not.toBe(originalDueDate);

      // Enforces rule: second renewal on same loan is rejected
      await loginAsBorrower(page, '2024001');
      await page.getByRole('button', { name: 'Renew' }).first().click();
      await page.locator('app-renewal-modal textarea[name="reason"]').fill('Requesting a second extension');
      await page.getByRole('button', { name: 'Request +7 days' }).click();
      await expect(page.getByRole('status').first()).toContainText(/Maximum renewal limit/i);
    }
  });
});
