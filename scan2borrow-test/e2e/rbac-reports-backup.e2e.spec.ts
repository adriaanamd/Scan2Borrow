import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('RBAC, Reports & Backup/Restore (TC-08, TC-09, TC-10)', () => {
  test('TC-08: Role-based permissions — each role accesses only permitted routes and APIs', async ({ page }) => {
    if (!E2E_IS_LIVE) {
      await installMockBackend(page);
    }

    // 1. Unauthenticated user is redirected away from protected routes
    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/login/);

    // 2. Student cannot access staff or admin routes
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto('/admin/staff');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto('/teacher/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    // 3. Library Aide is routed to aide desk and blocked from system-admin pages
    await loginAsStaff(
      page,
      process.env.E2E_AIDE_BARCODE || 'LIBRARY001',
      process.env.E2E_AIDE_PASSWORD || 'library123',
    );
    await expect(page).toHaveURL(/\/staff\/aide\/dashboard/);

    await page.goto('/admin/staff');
    await expect(page).toHaveURL(/\/staff\/aide\/dashboard/);

    await page.goto('/admin/api-docs');
    await expect(page).toHaveURL(/\/staff\/aide\/dashboard/);

    // 4. System Admin can access admin-only routes
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page).toHaveURL(/\/staff\/dashboard/);

    await page.goto('/admin/staff');
    await expect(page).toHaveURL(/\/admin\/staff/);

    await page.goto('/admin/api-docs');
    await expect(page).toHaveURL(/\/admin\/api-docs/);
  });

  test('TC-09: Reports and export — authorized staff generate filtered reports and export CSV', async ({ page }) => {
    if (!E2E_IS_LIVE) {
      await installMockBackend(page);
    }

    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await page.goto('/staff/reports');

    await expect(page.locator('#staff-report-document')).toHaveAttribute('data-report-ready', 'true');
    await expect(page.locator('#staff-report-title')).toHaveText('Borrowed Books');
    await expect(page.locator('#staff-report-table')).toContainText('Discrete Mathematics');

    // Switch report type to Inventory Status
    await page.locator('#rpt-type').selectOption('inventory');
    await expect(page.locator('#staff-report-title')).toHaveText('Inventory Status');
    await expect(page.locator('#staff-report-table')).toContainText('Clean Architecture');

    // Filter by category
    await page.locator('#staff-report-category-filter').selectOption('Mathematics');
    await expect(page.locator('#staff-report-category')).toHaveText('Mathematics');
    await expect(page.locator('#staff-report-table')).toContainText('Discrete Mathematics');
    await expect(page.locator('#staff-report-table')).not.toContainText('Clean Architecture');

    // Verify CSV export endpoint & download
    const exportHref = await page.locator('#export-report-link').getAttribute('href');
    expect(exportHref).toContain('/scan2borrow/api/staff/reports/export');
    expect(exportHref).toContain('type=inventory');
    expect(exportHref).toContain('category=Mathematics');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export-report-link').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/i);
  });

  test('TC-10: Backup and restore — a valid backup can be created, downloaded, restored, and verified', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page.locator('#app-sidebar')).toContainText('Developer');
    await page.locator('#app-sidebar').getByRole('link', { name: 'Developer' }).click();
    await expect(page).toHaveURL(/\/admin\/api-docs/);

    // Verify separate API Docs and Backup & Restore tabs under Developer
    await expect(page.locator('#tab-api-docs')).toBeVisible();
    await page.locator('#tab-backup-restore').click();
    await expect(page.locator('#backup-restore-panel')).toBeVisible();
    await page.locator('#btn-create-backup').click();

    await expect(page.locator('#backups-table tbody tr').first()).toContainText(/backup-.*\.json/i);

    // Download the created backup file and confirm it's a valid archive
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#backups-table').getByRole('link', { name: 'Download' }).first().click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.json$/i);

    // Mutate data via Staff > College Settings after taking the backup
    await page.goto('/admin/staff');
    await page.getByRole('tab', { name: 'College Settings' }).click();
    await page.locator('#course-name').fill('TEMP-COURSE-TO-ROLLBACK');
    await page.locator('#course-form button[type="submit"]').click();
    await expect(page.locator('#courses-body')).toContainText('TEMP-COURSE-TO-ROLLBACK');

    // Return to Developer > Backup & Restore, restore, and verify integrity
    await page.goto('/admin/api-docs');
    await page.locator('#tab-backup-restore').click();
    await page.locator('#backups-table').getByRole('button', { name: 'Restore' }).first().click();

    await expect(page.locator('#backup-restore-verification')).toContainText('Restore verified');
    await expect(page.locator('#backup-verified-checksum')).toHaveText(/^[a-f0-9]{64}$/);

    // Verify mutated course was rolled back to the snapshot state
    await page.goto('/admin/staff');
    await page.getByRole('tab', { name: 'College Settings' }).click();
    await expect(page.locator('#courses-body')).not.toContainText('TEMP-COURSE-TO-ROLLBACK');

    if (state) {
      expect(state.courses).not.toContain('TEMP-COURSE-TO-ROLLBACK');
    }

    // Verify tampered backup payload is rejected cleanly
    await page.goto('/admin/api-docs');
    await page.locator('#tab-backup-restore').click();
    await page.locator('#backup-upload-input').setInputFiles({
      name: 'tampered.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'scan2borrow-backup',
          version: 1,
          checksum: '0'.repeat(64),
          tables: { courses: [{ id: 1, name: 'TAMPERED' }] },
        }),
      ),
    });
    await page.locator('#btn-restore-upload').click();
    await expect(page.getByRole('status').first()).toContainText(/checksum mismatch/i);
  });
});
