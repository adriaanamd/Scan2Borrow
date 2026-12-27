import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('Catalog Search, Borrowing & Return Transactions (TC-03, TC-04, TC-05)', () => {
  test('TC-03: Book search — returns matching details, availability, and empty state for unknown query', async ({ page }) => {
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

    // Unavailable book exposes Join Hold instead of Borrow
    await page.locator('#search').fill('Compilers');
    await page.locator('#searchForm button[type="submit"]').click();
    await expect(results).toContainText('Compilers: Principles');
    await expect(results).toContainText(/0\s*\/\s*1\s*(?:copies\s+)?available/i);
    await expect(results.getByRole('button', { name: 'Join Hold' }).first()).toBeVisible();

    // Negative path: unknown query shows empty-state without crashing
    await page.locator('#search').fill('NONEXISTENT-BOOK-XYZ-9999');
    await page.locator('#searchForm button[type="submit"]').click();
    await expect(results).toContainText(/No matching books found/i);
  });

  test('TC-04: Borrowing transaction — enforces pending approval, rejection leaves availability intact, approval decrements', async ({ page }) => {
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

    // Regression: duplicate pending borrow request for same title must be rejected
    if (state) {
      const dupStatus = await page.evaluate(async () => {
        const res = await fetch('/scan2borrow/api/student/borrow', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ action: 'borrow', book_barcode: 'BK-1001-01', csrf: 'e2e-csrf-token' }),
        });
        return res.status;
      });
      expect(dupStatus).toBe(422);

      const pendingLoan = state.loans.find((l) => l.title === 'Clean Architecture' && l.status === 'Pending');
      expect(pendingLoan).toBeTruthy();
      expect(state.books.find((b) => b.id === 1)?.available_quantity).toBe(2);
    }

    // Staff rejects first request -> status becomes Rejected, availability stays 2
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#pending-approvals-count')).toHaveText('1');
    await page.getByRole('button', { name: /Borrow Approvals/i }).click();
    await page.locator('#approvalList').getByRole('button', { name: 'Reject' }).first().click();
    await expect(page.locator('#pending-approvals-count')).toHaveText('0');
    if (state) {
      expect(state.loans.find((l) => l.title === 'Clean Architecture')?.status).toBe('Rejected');
      expect(state.books.find((b) => b.id === 1)?.available_quantity).toBe(2);
    }

    // Student re-requests and staff approves -> status becomes Borrowed, availability decrements to 1
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.goto('/student/search');
    await page.locator('#search').fill('Clean Architecture');
    await page.locator('#searchForm button[type="submit"]').click();
    await allBooks.getByRole('button', { name: 'Borrow' }).first().click();
    await expect(page.getByRole('status').first()).toContainText(/awaiting staff approval|submitted/i);

    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#pending-approvals-count')).toHaveText('1');
    await page.getByRole('button', { name: /Borrow Approvals/i }).click();
    await page.locator('#approvalList').getByRole('button', { name: 'Accept' }).first().click();
    await expect(page.locator('#pending-approvals-count')).toHaveText('0');
    if (state) {
      expect(state.loans.filter((l) => l.title === 'Clean Architecture' && l.status === 'Borrowed')).toHaveLength(1);
      expect(state.books.find((b) => b.id === 1)?.available_quantity).toBe(1);
    }
  });

  test('TC-05: Return transaction — rejects unknown code and reasonless rejection, updates copy status only after approval', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page.locator('#active-count')).toHaveText('1');

    // Negative path: unknown transaction code is rejected
    await page.getByRole('button', { name: 'Return a Book' }).click();
    await page.locator('#return-input').fill('TXN-DOES-NOT-EXIST');
    await page.getByRole('button', { name: 'Submit Return Request' }).click();
    await expect(page.getByRole('status').first()).toContainText(/not found/i);

    // Submit valid return request
    await page.locator('#return-input').fill('TXN-SEED-100');
    await page.getByRole('button', { name: 'Submit Return Request' }).click();
    await expect(page.getByRole('status').first()).toContainText(/Return request submitted/i);
    if (state) {
      expect(state.loans.find((l) => l.transaction_code === 'TXN-SEED-100')?.status).toBe('Borrowed');
      expect(state.books.find((b) => b.id === 2)?.available_quantity).toBe(1);
    }

    // Staff cannot reject without a reason; rejecting with a reason keeps loan Borrowed
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#return-approvals-count')).toHaveText('1');
    await page.getByRole('button', { name: /Return Approvals/i }).click();
    await page.locator('#returnApprovalList').getByRole('button', { name: 'Reject' }).first().click();
    await expect(page.getByRole('status').first()).toContainText(/Enter a reason/i);

    await page.locator('#returnApprovalList input[placeholder*="Reason"]').first().fill('Book not handed over yet');
    await page.locator('#returnApprovalList').getByRole('button', { name: 'Reject' }).first().click();
    await expect(page.locator('#return-approvals-count')).toHaveText('0');
    if (state) {
      expect(state.loans.find((l) => l.transaction_code === 'TXN-SEED-100')?.status).toBe('Borrowed');
      expect(state.books.find((b) => b.id === 2)?.available_quantity).toBe(1);
    }

    // Resubmit return and approve -> status becomes Returned, availability increments to 2
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.getByRole('button', { name: 'Return a Book' }).click();
    await page.locator('#return-input').fill('TXN-SEED-100');
    await page.getByRole('button', { name: 'Submit Return Request' }).click();

    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#return-approvals-count')).toHaveText('1');
    await page.getByRole('button', { name: /Return Approvals/i }).click();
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
