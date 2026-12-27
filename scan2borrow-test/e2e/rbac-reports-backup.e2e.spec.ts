import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
} from './fixtures/mock-backend';

test.describe('RBAC, Reports & Backup/Restore (TC-08, TC-09, TC-10)', () => {
  test('TC-08: Role-based permissions — enforces route guards and server-side API authorization for every role', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    // 1. Unauthenticated user is redirected away from protected routes
    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/login/);

    // 2. Student cannot access staff, admin, or teacher routes OR APIs
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    await page.goto('/staff/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await page.goto('/admin/staff');
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await page.goto('/teacher/dashboard');
    await expect(page).toHaveURL(/\/student\/dashboard/);

    if (state) {
      const statuses = await page.evaluate(async () => ({
        staffDashboard: (await fetch('/scan2borrow/api/staff/dashboard')).status,
        reports: (await fetch('/scan2borrow/api/staff/reports')).status,
        backups: (await fetch('/scan2borrow/api/admin/backups')).status,
      }));
      expect(statuses.staffDashboard).toBe(403);
      expect(statuses.reports).toBe(403);
      expect(statuses.backups).toBe(403);
    }

    // 3. Library Aide is routed to aide desk and blocked from system-admin routes AND APIs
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

    if (state) {
      const aideStatuses = await page.evaluate(async () => ({
        adminStaff: (await fetch('/scan2borrow/api/admin/staff')).status,
        apiDocs: (await fetch('/scan2borrow/api/admin/api-docs')).status,
        backups: (await fetch('/scan2borrow/api/admin/backups')).status,
      }));
      expect(aideStatuses.adminStaff).toBe(403);
      expect(aideStatuses.apiDocs).toBe(403);
      expect(aideStatuses.backups).toBe(403);
    }

    // 4. System Admin can access admin-only routes including Developer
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

  test('TC-09: Reports and export — generates filtered reports, verifies CSV content, and handles empty filter results', async ({ page }) => {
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

    // Switch report type to Inventory Status and filter by category
    await page.locator('#rpt-type').selectOption('inventory');
    await expect(page.locator('#staff-report-title')).toHaveText('Inventory Status');
    await expect(page.locator('#staff-report-table')).toContainText('Clean Architecture');

    await page.locator('#staff-report-category-filter').selectOption('Mathematics');
    await expect(page.locator('#staff-report-category')).toHaveText('Mathematics');
    await expect(page.locator('#staff-report-table')).toContainText('Discrete Mathematics');
    await expect(page.locator('#staff-report-table')).not.toContainText('Clean Architecture');

    // Verify downloaded CSV content matches the active filter
    const exportHref = await page.locator('#export-report-link').getAttribute('href');
    expect(exportHref).toContain('/scan2borrow/api/staff/reports/export');
    expect(exportHref).toContain('type=inventory');
    expect(exportHref).toContain('category=Mathematics');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export-report-link').click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    const csvPath = await download.path();
    if (csvPath) {
      const csvText = await readFile(csvPath, 'utf8');
      expect(csvText).toContain('Discrete Mathematics');
      expect(csvText).not.toContain('Clean Architecture');
    }

    // Regression: empty report type (returned has 0 seeded rows) shows clean empty state
    await page.locator('#rpt-type').selectOption('returned');
    await expect(page.locator('#staff-report-table')).toContainText(/No records/i);
  });

  test('TC-10: Backup and restore — verifies round-trip restore and rejects invalid, disallowed, and tampered files without mutating state', async ({ page }) => {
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

    // Download the created backup file and verify valid JSON payload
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

    const snapshotCourseCount = state ? state.courses.length : null;

    // Negative 1: tampered SHA-256 checksum rejected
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

    // Negative 2: malformed JSON rejected
    await page.locator('#backup-upload-input').setInputFiles({
      name: 'corrupt.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{ not valid json'),
    });
    await page.locator('#btn-restore-upload').click();
    await expect(page.getByRole('status').first()).toContainText(/not valid JSON/i);

    // Negative 3: disallowed table name rejected
    await page.locator('#backup-upload-input').setInputFiles({
      name: 'evil-table.json',
      mimeType: 'application/json',
      buffer: Buffer.from(
        JSON.stringify({
          format: 'scan2borrow-backup',
          version: 1,
          checksum: 'a'.repeat(64),
          tables: { evil_table: [{ id: 1 }] },
        }),
      ),
    });
    await page.locator('#btn-restore-upload').click();
    await expect(page.getByRole('status').first()).toContainText(/disallowed table/i);

    // Regression: failed restores must NOT mutate existing database state
    if (state && snapshotCourseCount !== null) {
      expect(state.courses).toHaveLength(snapshotCourseCount);
      expect(state.courses).not.toContain('TAMPERED');
    }
  });
});
