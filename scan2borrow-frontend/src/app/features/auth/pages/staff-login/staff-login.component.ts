import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { INSTITUTIONAL_TOKENS } from '../../../../core/theme/institutional-tokens';
import { appRoutePath } from '../../../../core/utils/security';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-staff-login-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent, UiIconComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Staff access</div>
            <h2 class="mb-1">Staff Portal</h2>
            <p class="mb-0">Librarian / Administrator Login</p>
          </div>
          <div class="auth-body">
            <div id="login-error" class="alert alert-danger" role="alert" [hidden]="!errorMessage()">
              {{ errorMessage() }}
            </div>
            <form (ngSubmit)="submit()" id="staff-login-form" autocomplete="off">
              <label class="form-label fw-semibold" for="staff-barcode">Staff ID Barcode</label>
              <input
                id="staff-barcode"
                type="text"
                name="barcode"
                class="form-control mb-3"
                placeholder="Scan or enter staff ID"
                autofocus
                required
                [(ngModel)]="barcode"
              />
              <label class="form-label fw-semibold" for="staff-password">Password</label>
              <div class="input-group mb-3">
                <input
                  id="staff-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  name="password"
                  class="form-control"
                  placeholder="Enter your password"
                  required
                  [(ngModel)]="password"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  data-toggle-password="true"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
                  [attr.aria-pressed]="showPassword()"
                  (click)="showPassword.set(!showPassword())"
                >
                  <app-ui-icon [name]="showPassword() ? 'eye-off' : 'eye'" size="sm" />
                </button>
              </div>
              <button
                type="submit"
                name="login"
                class="btn btn-gradient w-100 py-2 fw-semibold d-inline-flex align-items-center justify-content-center gap-2"
                [disabled]="submitting()"
              >
                @if (submitting()) {
                  <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                  <span>Authenticating...</span>
                } @else {
                  <app-ui-icon name="login" size="sm" />
                  <span>Login</span>
                }
              </button>
            </form>
            <hr />
            <div class="text-center">
              <a routerLink="/login" class="text-muted small">&#8592; Back to Student Login</a>
            </div>
            <p class="auth-institution-note mb-0">
              Authorized staff only &middot; {{ institutionName }}
            </p>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class StaffLoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly institutionName = INSTITUTIONAL_TOKENS.institutionName;

  barcode = '';
  password = '';
  readonly showPassword = signal(false);
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.submitting.set(true);
    try {
      const response = await this.auth.loginStaff({
        barcode: this.barcode.trim(),
        password: this.password,
      });
      const data = response.data as { redirect?: string } | undefined;
      if (!response.ok) {
        throw new Error(response.errors?.[0] || 'Login failed.');
      }
      if (data?.redirect) {
        await this.router.navigateByUrl(appRoutePath(data.redirect, '/staff/dashboard'));
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Login failed.');
    } finally {
      this.submitting.set(false);
    }
  }
}
