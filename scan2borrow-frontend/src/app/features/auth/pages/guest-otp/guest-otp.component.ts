import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-guest-otp-page',
  imports: [FormsModule, AuthBrandComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Visitor access</div>
            <h3>Guest SMS Verification</h3>
            <p class="mb-0">Enter the OTP sent to your mobile number.</p>
          </div>
          <div class="auth-body">
            <div id="form-error" class="alert alert-danger" [hidden]="!errorMessage()">{{ errorMessage() }}</div>
            <div id="form-success" class="alert alert-success" [hidden]="!successMessage()">{{ successMessage() }}</div>
            <form (ngSubmit)="submit()" id="guest-otp-form">
              <input
                name="otp"
                class="form-control form-control-lg text-center mb-3"
                maxlength="6"
                pattern="[0-9]{6}"
                inputmode="numeric"
                autocomplete="one-time-code"
                placeholder="000000"
                required
                [(ngModel)]="otp"
              />
              <button type="submit" class="btn btn-success w-100">Verify OTP &amp; Register</button>
            </form>
            <hr />
            <div class="text-center">
              <button type="button" name="resend_otp" class="btn btn-outline-primary btn-sm" (click)="resend()">
                Resend OTP
              </button>
            </div>
            <p class="text-center small mt-3">OTP expires in <span id="expires-in">{{ countdownLabel() }}</span>.</p>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class GuestOtpComponent implements OnInit, OnDestroy {
  protected readonly auth = inject(AuthService);
  protected defaultRedirect = '/guest/dashboard';

  otp = '';
  readonly expiresIn = signal(60);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly countdownLabel = computed(() => {
    const remaining = this.expiresIn();
    return `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
  });

  ngOnInit(): void {
    this.timer = globalThis.setInterval(() => {
      if (this.expiresIn() > 0) this.expiresIn.update((v) => v - 1);
    }, 1000);
  }

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    try {
      const response = await this.auth.verifyGuestOtp({ otp: this.otp });
      if (!response.ok) throw new Error(response.errors?.[0] || 'Invalid or expired OTP code.');
      const data = response.data as { redirect?: string } | undefined;
      globalThis.location.href = data?.redirect || this.defaultRedirect;
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Invalid or expired OTP code.');
    }
  }

  async resend(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    const response = await this.auth.resendGuestOtp({});
    if (response.ok) {
      this.expiresIn.set(60);
      this.successMessage.set(response.message || 'OTP resent.');
    } else {
      this.errorMessage.set(response.errors?.[0] || 'Please wait before requesting another code.');
    }
  }

  ngOnDestroy(): void {
    if (this.timer !== null) {
      globalThis.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
