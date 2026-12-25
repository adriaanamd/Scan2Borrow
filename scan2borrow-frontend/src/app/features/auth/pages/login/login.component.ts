import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Borrower access</div>
            <h2 class="mb-1">Login</h2>
            <p class="mb-0">Scan your school ID to continue.</p>
          </div>
          <div class="auth-body">
            <div id="login-error" class="alert alert-danger" [hidden]="!errorMessage()">
              {{ errorMessage() }}
            </div>
            <form (ngSubmit)="submit()" autocomplete="off" id="borrower-login-form">
              <label class="form-label fw-semibold" for="barcode">Scan ID Barcode</label>
              <input
                type="text"
                name="barcode"
                id="barcode"
                class="form-control form-control-lg mb-2"
                placeholder="Scan your ID"
                autofocus
                required
                [(ngModel)]="barcode"
              />
              <p class="scan-hint mb-3">Hold your ID under the barcode scanner.</p>
              <button
                type="submit"
                name="login"
                class="btn btn-accent w-100 py-2 fw-semibold"
                [disabled]="submitting()"
              >
                Login
              </button>
            </form>

            <hr />
            <p class="text-center mb-2">First time using Scan2Borrow?</p>
            <a routerLink="/register" class="btn btn-primary w-100 mb-3">Register New Borrower</a>
            <div class="text-center">
              <a routerLink="/staff/login" class="text-muted small">&#128274; Staff / Librarian Login</a>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  barcode = '';
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.submitting.set(true);
    try {
      const response = await this.auth.loginBorrower({ barcode: this.barcode.trim() });
      const data = response.data as { registration_required?: boolean; role?: string; redirect?: string } | undefined;
      if (!response.ok) {
        if (data?.registration_required) {
          const selectedRole = data.role === 'teacher' ? 'teacher' : 'student';
          await this.router.navigate(['/register'], { queryParams: { role: selectedRole } });
          return;
        }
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
