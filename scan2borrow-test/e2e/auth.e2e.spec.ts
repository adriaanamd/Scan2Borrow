import { expect, test } from '@playwright/test';
import {
  E2E_IS_LIVE,
  installMockBackend,
  loginAsBorrower,
  loginAsStaff,
  TEST_OTP,
} from './fixtures/mock-backend';

test.describe('Authentication, Registration & Login (TC-01, TC-02)', () => {
  test('TC-01: Registration and OTP — rejects invalid OTP and duplicate barcode before creating valid account', async ({ page }) => {
    const state = E2E_IS_LIVE ? null : await installMockBackend(page);

    // Regression: duplicate barcode registration must be rejected
    await page.goto('/register');
    await page.getByRole('button', { name: /Student/i }).click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.locator('input[name="barcode"]').fill(process.env.E2E_STUDENT_BARCODE || '2024001');
    await page.locator('input[name="firstname"]').fill('Dup');
    await page.locator('input[name="lastname"]').fill('User');
    await page.locator('select[name="course"]').selectOption('BSIT');
    await page.locator('select[name="year_level"]').selectOption('1');
    await page.locator('input[name="otp_channel"][value="email"]').check();
    await page.locator('input[name="email"]').fill('dup@bcc.edu.ph');
    await page.getByRole('button', { name: 'Continue to ID photo' }).click();
    await page.locator('button[name="register"]').click();
    await expect(page.locator('#form-error')).toContainText(/already registered/i);
    await expect(page).toHaveURL(/\/register/);

    // Valid registration proceeds to OTP step
    await page.goto('/register');
    await expect(page.locator('#registration-role-title')).toBeVisible();
    await page.getByRole('button', { name: /Student/i }).click();
    await expect(page.locator('#selected-role-label')).toHaveText('Student');
    await page.getByRole('button', { name: 'Continue', exact: true }).click();

    await expect(page.locator('#registration-details-title')).toBeVisible();
    await page.locator('input[name="barcode"]').fill('2026999');
    await page.locator('input[name="firstname"]').fill('Ana');
    await page.locator('input[name="lastname"]').fill('Lopez');
    await page.locator('select[name="course"]').selectOption('BSIT');
    await page.locator('select[name="year_level"]').selectOption('1');
    await page.locator('input[name="otp_channel"][value="email"]').check();
    await page.locator('input[name="email"]').fill('ana.lopez@bcc.edu.ph');
    await page.getByRole('button', { name: 'Continue to ID photo' }).click();

    await expect(page.locator('#registration-photo-title')).toBeVisible();
    await page.locator('button[name="register"]').click();

    await expect(page).toHaveURL(/\/verify-otp\?channel=email/);
    await expect(page.locator('#otp-channel-copy')).toHaveText('email address');

    // Negative path: invalid OTP must fail and NOT create the account
    await page.locator('#otp-input').fill('000000');
    await page.locator('button[name="verify_otp"]').click();
    await expect(page.locator('#form-error')).toContainText(/Invalid or expired OTP/i);
    await expect(page).toHaveURL(/\/verify-otp/);
    if (state) {
      expect(state.users.some((u) => u.barcode === '2026999')).toBe(false);
    }

    // Happy path: valid OTP completes account creation and signs in
    const otpCode = process.env.E2E_TEST_OTP || TEST_OTP;
    await page.locator('#otp-input').fill(otpCode);
    await page.locator('button[name="verify_otp"]').click();

    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.locator('#borrower-name')).toContainText('Ana Lopez');
    if (state) {
      expect(state.users.some((u) => u.barcode === '2026999' && u.role === 'student')).toBe(true);
    }
  });

  test('TC-02: Barcode login — rejects invalid credentials and cross-portal logins, allows valid users', async ({ page }) => {
    if (!E2E_IS_LIVE) {
      await installMockBackend(page);
    }

    // Negative: invalid borrower barcode
    await loginAsBorrower(page, 'INVALID-ID', { expectSuccess: false });
    await expect(page.locator('#login-error')).toBeVisible();
    await expect(page.locator('#login-error')).toContainText(/Invalid/i);
    await expect(page).toHaveURL(/\/login/);

    // Negative: invalid staff password
    await loginAsStaff(page, 'ADMIN001', 'wrong-password', { expectSuccess: false });
    await expect(page.locator('#login-error')).toBeVisible();
    await expect(page).toHaveURL(/\/staff\/login/);

    // Regression: borrower barcode cannot authenticate on staff portal
    await loginAsStaff(page, '2024001', 'admin123', { expectSuccess: false });
    await expect(page.locator('#login-error')).toBeVisible();
    await expect(page).toHaveURL(/\/staff\/login/);

    // Valid student barcode opens student dashboard
    await loginAsBorrower(page, process.env.E2E_STUDENT_BARCODE || '2024001');
    await expect(page).toHaveURL(/\/student\/dashboard/);
    await expect(page.locator('#borrower-barcode')).toContainText(process.env.E2E_STUDENT_BARCODE || '2024001');

    // Valid staff login opens staff dashboard
    await loginAsStaff(
      page,
      process.env.E2E_ADMIN_BARCODE || 'ADMIN001',
      process.env.E2E_ADMIN_PASSWORD || 'admin123',
    );
    await expect(page).toHaveURL(/\/staff\/dashboard/);
    await expect(page.locator('[data-page="staff-dashboard"]')).toBeVisible();
  });
});
