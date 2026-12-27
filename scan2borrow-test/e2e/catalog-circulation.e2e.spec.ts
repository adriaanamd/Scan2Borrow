import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('Catalog Search, Borrowing & Return Transactions (TC-03, TC-04, TC-05)', () => {
  test('TC-03: Book search — returns matching book details and availability', async ({ page }) => {
    if (!E2E_IS_LIVE) {
      await installMockBackend(page);
    }

    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto('/student/search');
    await expect(page.locator('#searchForm')).toBeVisible();

    await page.locator('#search').fill('Clean Architecture');
    await page.locator('#searchForm button[type="submit"]').click();

    const results = page.locator('#all-books-panel');
    await expect(results).toContainText('Clean Architecture');
    await expect(results).toContainText('Robert C. Martin');
    await expect(results).toContainText(/2\s*\/\s*2\s*(?:copies\s+)?available/i);

    // Search an unavailable book
    await page.locator('#search').fill('Compilers');
    await page.locator('#searchForm button[type="submit"]').click();
    await expect(results).toContainText('Compilers: Principles');
    await expect(results).toContainText(/0\s*\/\s*1\s*(?:copies\s+)?available/i);
    await expect(results.getByRole('button', { name: 'Join Hold' }).first()).toBeVisible();
  });

  test('TC-04: Borrowing transaction — request is recorded as Pending and awaits authorized approval', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    // Student submits borrow request from catalog
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.goto('/student/search');
    await page.locator('#search').fill('Clean Architecture');
    await page.locator('#searchForm button[type="submit"]').click();

    const allBooks = page.locator('#all-books-panel');
    await expect(allBooks).toContainText('Clean Architecture');
    await allBooks.getByRole('button', { name: 'Borrow' }).first().click();

    await expect(page.getByRole('status').first()).toContainText(/awaiting staff approval|submitted/i);

    if (state) {
      const pendingLoan = state.loans.find((l) => l.title === 'Clean Architecture' && l.status === 'Pending');
      expect(pendingLoan).toBeTruthy();
      // Availability does not decrement until staff approves
      expect(state.books.find((b) => b.id === 1)?.available_quantity).toBe(2);
    }

    // Staff approves the pending borrow request
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page).toHaveURL(/\/staff\/dashboard/);
    await expect(page.locator('#pending-approvals-count')).toHaveText('1');

    await page.getByRole('button', { name: /Borrow Approvals/i }).click();
    await expect(page.locator('#approvalModal')).toBeVisible();
    await expect(page.locator('#approvalList')).toContainText('Clean Architecture');
    await page.locator('#approvalList').getByRole('button', { name: 'Accept' }).first().click();

    await expect(page.locator('#pending-approvals-count')).toHaveText('0');
    if (state) {
      expect(state.loans.find((l) => l.title === 'Clean Architecture')?.status).toBe('Borrowed');
      expect(state.books.find((b) => b.id === 1)?.available_quantity).toBe(1);
    }
  });

  test('TC-05: Return transaction — return request is recorded and copy status updates after approval', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    // Maria (2024001) has seeded active loan TXN-SEED-100 for Discrete Mathematics (book id 2, 1/2 available)
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.locator('#active-count')).toHaveText('1');

    await page.getByRole('button', { name: 'Return a Book' }).click();
    await page.locator('#return-input').fill('TXN-SEED-100');
    await page.getByRole('button', { name: 'Submit Return Request' }).click();
    await expect(page.getByRole('status').first()).toContainText(/Return request submitted/i);

    if (state) {
      const loan = state.loans.find((l) => l.transaction_code === 'TXN-SEED-100');
      // Still active until staff approves
      expect(loan?.status).toBe('Borrowed');
      expect(loan?.return_status).toBe('pending');
      expect(state.books.find((b) => b.id === 2)?.available_quantity).toBe(1);
    }

    // Staff approves return
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#return-approvals-count')).toHaveText('1');

    await page.getByRole('button', { name: /Return Approvals/i }).click();
    await expect(page.locator('#returnApprovalModal')).toBeVisible();
    await expect(page.locator('#returnApprovalList')).toContainText('Discrete Mathematics');
    await page.locator('#returnApprovalList').getByRole('button', { name: 'Approve return' }).first().click();

    await expect(page.locator('#return-approvals-count')).toHaveText('0');
    if (state) {
      const loan = state.loans.find((l) => l.transaction_code === 'TXN-SEED-100');
      expect(loan?.status).toBe('Returned');
      expect(loan?.return_date).toBeTruthy();
      expect(state.books.find((b) => b.id === 2)?.available_quantity).toBe(2);
    }
  });
});
