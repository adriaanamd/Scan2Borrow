import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-staff-login-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent],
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
            <div id="login-error" class="alert alert-danger" [hidden]="!errorMessage()">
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
              <input
                id="staff-password"
                type="password"
                name="password"
                class="form-control mb-3"
                placeholder="Enter your password"
                required
                [(ngModel)]="password"
              />
              <button
                type="submit"
                name="login"
                class="btn btn-gradient w-100 py-2 fw-semibold"
                [disabled]="submitting()"
              >
                Login
              </button>
            </form>
            <hr />
            <div class="text-center">
              <a routerLink="/login" class="text-muted small">&#8592; Back to Student Login</a>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class StaffLoginComponent {
  private readonly auth = inject(AuthService);

  barcode = '';
  password = '';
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
        globalThis.location.href = data.redirect;
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Login failed.');
    } finally {
      this.submitting.set(false);
    }
  }
}
