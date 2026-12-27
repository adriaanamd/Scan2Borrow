import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('Reservations & Renewals (TC-06, TC-07)', () => {
  test('TC-06: Reservation / hold queue — prevents duplicate holds, supports cancel, and fulfils queue in order', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.goto('/student/search');
    await page.locator('#search').fill('Compilers');
    await page.locator('#searchForm button[type="submit"]').click();

    const allBooks = page.locator('#all-books-panel');
    await allBooks.getByRole('button', { name: 'Join Hold' }).first().click();

    const confirmDialog = page.getByRole('dialog', { name: 'Join hold queue' });
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Join hold', exact: true }).click();
    await expect(page.getByRole('status').first()).toContainText(/joined the hold queue/i);

    // Regression: duplicate hold for same title must be blocked server-side
    if (state) {
      const dupHoldStatus = await page.evaluate(async () => {
        const res = await fetch('/scan2borrow/api/student/holds', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ title_id: '3', csrf: 'e2e-csrf-token' }),
        });
        return res.status;
      });
      expect(dupHoldStatus).toBe(422);
    }

    // Borrower sees hold in queue on dashboard, cancels it, then re-joins for staff fulfilment
    await page.goto('/student/dashboard');
    await expect(page.locator('app-reservation-queue')).toContainText('Compilers: Principles');
    await expect(page.locator('app-reservation-queue')).toContainText(/Queue 01/i);
    await page.locator('app-reservation-queue').getByRole('button', { name: 'Cancel' }).first().click();
    await expect(page.locator('app-reservation-queue')).toContainText(/Cancelled/i);
    if (state) {
      expect(state.holds[0]?.status).toBe('cancelled');
    }

    // Re-join hold so staff fulfils the active queued entry
    await page.goto('/student/search');
    await page.locator('#search').fill('Compilers');
    await page.locator('#searchForm button[type="submit"]').click();
    await allBooks.getByRole('button', { name: 'Join Hold' }).first().click();
    await expect(confirmDialog).toBeVisible();
    await confirmDialog.getByRole('button', { name: 'Join hold', exact: true }).click();
    await expect(page.getByRole('status').first()).toContainText(/joined the hold queue/i);

    // Staff fulfils the queued hold
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/reservations');
    await expect(page.locator('table')).toContainText('Compilers: Principles');
    await expect(page.locator('table')).toContainText('Maria Santos');
    await page.getByRole('button', { name: 'Fulfil' }).last().click();
    await expect(page.getByRole('status').first()).toContainText(/fulfilled/i);

    if (state) {
      expect(state.holds.at(-1)?.status).toBe('fulfilled');
      expect(state.holds.at(-1)?.queue_position).toBe(1);
    }
  });

  test('TC-07: Renewal request — blocks overdue/duplicate/over-limit renewals and keeps due date on rejection', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);
    const originalDueDate = state?.loans.find((l) => l.transaction_code === 'TXN-SEED-100')?.due_date;

    // Negative: overdue loan (Juan / 2024002 has TXN-SEED-101 overdue) cannot be renewed
    if (state) {
      await loginAsBorrower(page, '2024002');
      const overdueStatus = await page.evaluate(async () => {
        const res = await fetch('/scan2borrow/api/student/renewals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ loan_id: '101', reason: 'Overdue check', csrf: 'e2e-csrf-token' }),
        });
        return res.status;
      });
      expect(overdueStatus).toBe(422);
    }

    // Eligible borrower submits renewal request
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.getByRole('button', { name: 'Renew' }).first().click();
    await page.locator('app-renewal-modal textarea[name="reason"]').fill('Need extra time for exam review');
    await page.getByRole('button', { name: 'Request +7 days' }).click();
    await expect(page.locator('app-renewal-modal textarea[name="reason"]')).toBeHidden();

    // Regression: duplicate pending renewal must be rejected
    if (state) {
      const dupRenewalStatus = await page.evaluate(async () => {
        const res = await fetch('/scan2borrow/api/student/renewals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ loan_id: '100', reason: 'Duplicate', csrf: 'e2e-csrf-token' }),
        });
        return res.status;
      });
      expect(dupRenewalStatus).toBe(422);
    }

    // Staff rejects first -> due date MUST remain unchanged
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/renewals');
    await expect(page.locator('table')).toContainText('Discrete Mathematics');
    await page.getByRole('button', { name: 'Reject' }).first().click();
    await expect(page.getByRole('status').first()).toContainText(/rejected/i);
    if (state && originalDueDate) {
      expect(state.loans.find((l) => l.transaction_code === 'TXN-SEED-100')?.due_date).toBe(originalDueDate);
    }

    // Resubmit and approve -> due date extends +7 days, then second renewal hits limit
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.getByRole('button', { name: 'Renew' }).first().click();
    await page.locator('app-renewal-modal textarea[name="reason"]').fill('Second attempt after rejection');
    await page.getByRole('button', { name: 'Request +7 days' }).click();

    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/renewals');
    await page.getByRole('button', { name: 'Approve' }).last().click();
    await expect(page.getByRole('status').first()).toContainText(/approved/i);

    if (state && originalDueDate) {
      const updated = state.loans.find((l) => l.transaction_code === 'TXN-SEED-100');
      expect(updated?.renewal_count).toBe(1);
      expect(updated?.due_date).not.toBe(originalDueDate);

      await loginAsBorrower(page, '2024001');
      await page.getByRole('button', { name: 'Renew' }).first().click();
      await page.locator('app-renewal-modal textarea[name="reason"]').fill('Exceeding limit');
      await page.getByRole('button', { name: 'Request +7 days' }).click();
      await expect(page.getByRole('status').first()).toContainText(/Maximum renewal limit/i);
    }
  });
});
