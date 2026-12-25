import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-otp-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Account setup</div>
            <h3 class="mb-1">OTP Verification</h3>
            <p class="text-muted mb-0">Enter the 6-digit code sent to your {{ channelCopy() }}</p>
          </div>
          <div class="auth-body">
            <div id="form-error" class="alert alert-danger" [hidden]="!errorMessage()">{{ errorMessage() }}</div>
            <div id="form-success" class="alert alert-success" [hidden]="!successMessage()">{{ successMessage() }}</div>
            <form (ngSubmit)="submit()" id="otpForm">
              <div class="text-center mb-4">
                <div class="otp-icon mb-3">&#128274;</div>
                <p class="text-muted small">
                  Enter the 6-digit code sent to your <span id="otp-channel-copy">{{ channelCopy() }}</span>.<br />
                  Please enter it below to complete your registration.
                </p>
              </div>
              <div class="mb-3">
                <label class="form-label fw-semibold" for="otp-input">Enter OTP Code</label>
                <input
                  id="otp-input"
                  type="text"
                  name="otp"
                  class="form-control form-control-lg text-center"
                  placeholder="000000"
                  maxlength="6"
                  pattern="[0-9]{6}"
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  required
                  style="letter-spacing: 8px; font-size: 24px; font-weight: bold"
                  [ngModel]="otp"
                  (ngModelChange)="updateOtp($event)"
                />
              </div>
              <div class="alert alert-info">
                <small>&#128336; Code expires in: <span id="countdown">{{ countdownLabel() }}</span></small>
              </div>
              <button type="submit" name="verify_otp" class="btn btn-accent w-100 py-2 fw-semibold">
                Verify OTP
              </button>
            </form>
            <hr class="my-4" />
            <div class="text-center">
              <p class="text-muted small mb-2">Didn't receive the code?</p>
              <button type="button" class="btn btn-outline-primary btn-sm" id="resendBtn" (click)="resend()">
                &#128266; Resend OTP
              </button>
            </div>
            <div class="text-center mt-3">
              <a routerLink="/register" class="text-decoration-none small">&#8592; Back to Registration</a>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class OtpComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  otp = '';
  readonly channel = signal('');
  readonly expiresIn = signal(60);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly channelCopy = computed(() => {
    if (this.channel() === 'email') return 'email address';
    if (this.channel() === 'phone') return 'cellphone number';
    return 'selected contact method';
  });

  readonly countdownLabel = computed(() => {
    const remaining = this.expiresIn();
    const mins = Math.floor(remaining / 60);
    const secs = String(remaining % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  });

  ngOnInit(): void {
    const ch = this.route.snapshot.queryParamMap.get('channel') || '';
    if (ch === 'email' || ch === 'phone') {
      this.channel.set(ch);
    }
    this.timer = globalThis.setInterval(() => {
      if (this.expiresIn() > 0) this.expiresIn.update((v) => v - 1);
    }, 1000);
  }

  updateOtp(value: string): void {
    this.otp = String(value ?? '').replace(/[^0-9]/g, '').slice(0, 6);
  }

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    try {
      const response = await this.auth.verifyOtp({ otp: this.otp });
      if (!response.ok) throw new Error(response.errors?.[0] || 'Invalid or expired OTP code.');
      const data = response.data as { redirect?: string } | undefined;
      if (data?.redirect) {
        globalThis.location.href = data.redirect;
      }
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Invalid or expired OTP code.');
    }
  }

  async resend(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    const response = await this.auth.resendOtp({ resend_otp: 1 });
    if (response.ok) {
      this.expiresIn.set(60);
      this.successMessage.set(response.message || 'OTP resent.');
    } else {
      this.errorMessage.set(response.errors?.[0] || 'Unable to resend OTP.');
    }
  }

  ngOnDestroy(): void {
    if (this.timer !== null) {
      globalThis.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
