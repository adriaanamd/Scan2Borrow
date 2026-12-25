import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { GuestOtpComponent } from '../guest-otp/guest-otp.component';

@Component({
  selector: 'app-profile-otp-page',
  imports: [FormsModule, AuthBrandComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Profile security</div>
            <h2>Verify New Mobile Number</h2>
            <p class="text-muted">Enter the OTP sent to your new number before saving this change.</p>
          </div>
          <div class="auth-body">
            <div id="form-error" class="alert alert-danger" [hidden]="!errorMessage()">{{ errorMessage() }}</div>
            <div id="form-success" class="alert alert-success" [hidden]="!successMessage()">{{ successMessage() }}</div>
            <div class="otp-panel-intro text-center mb-4">
              <div class="otp-icon mb-3">&#128274;</div>
              <p class="text-muted small mb-0">Your mobile number change will be saved after the code is verified.</p>
              <p class="text-muted small mt-2 mb-0">Code expires in <span id="expires-in">{{ countdownLabel() }}</span>.</p>
            </div>
            <form (ngSubmit)="submit()" id="profile-otp-form">
              <label class="form-label fw-semibold" for="profile-otp">Enter OTP Code</label>
              <input
                id="profile-otp"
                class="form-control form-control-lg text-center mb-3"
                name="otp"
                maxlength="6"
                pattern="[0-9]{6}"
                inputmode="numeric"
                autocomplete="one-time-code"
                placeholder="000000"
                required
                [(ngModel)]="otp"
              />
              <button type="submit" class="btn btn-success w-100">Verify &amp; Save</button>
            </form>
            <hr />
            <div class="text-center">
              <button type="button" class="btn btn-outline-primary btn-sm" name="resend_otp" (click)="resend()">
                Resend OTP
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class ProfileOtpComponent extends GuestOtpComponent {
  protected override defaultRedirect = '/guest/profile';
}
