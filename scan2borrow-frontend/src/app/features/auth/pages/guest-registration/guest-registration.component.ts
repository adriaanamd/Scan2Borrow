import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { CameraCaptureComponent } from '../../../../shared/components/camera-capture/camera-capture.component';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-guest-registration-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent, CameraCaptureComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split guest-registration-card">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Visitor access</div>
            <h3 class="mb-1">Guest Registration</h3>
            <p class="mb-0">Visitor information, ID verification, and SMS confirmation</p>
          </div>
          <div class="auth-body">
            <div id="form-error" class="alert alert-danger" [hidden]="!errorMessage()">{{ errorMessage() }}</div>
            <form (ngSubmit)="submit()" id="guest-reg-form" autocomplete="off">
              <nav class="registration-progress guest-registration-progress" aria-label="Guest registration progress">
                <span
                  class="registration-progress-step"
                  [class.is-current]="step() === 'details'"
                  [class.is-complete]="step() === 'photo'"
                  [attr.aria-current]="step() === 'details' ? 'step' : null"
                ><b>01</b> Your details</span>
                <span class="registration-progress-line"></span>
                <span
                  class="registration-progress-step"
                  [class.is-current]="step() === 'photo'"
                  [attr.aria-current]="step() === 'photo' ? 'step' : null"
                ><b>02</b> Visitor photo</span>
              </nav>

              @if (step() === 'details') {
                <section aria-labelledby="guest-details-title">
                  <div class="registration-step-heading">
                    <div>
                      <div class="registration-role-kicker">Step 01</div>
                      <h4 id="guest-details-title">Your details</h4>
                      <p>Tell us who you are and why you are visiting the library.</p>
                    </div>
                  </div>
                  <h6 class="border-bottom pb-2 mb-3">Personal Information</h6>
                  <div class="row g-2 mb-3">
                    <div class="col-md-4"><input name="firstname" class="form-control" placeholder="First Name *" required [(ngModel)]="form.firstname" /></div>
                    <div class="col-md-4"><input name="middlename" class="form-control" placeholder="Middle Name" [(ngModel)]="form.middlename" /></div>
                    <div class="col-md-4"><input name="lastname" class="form-control" placeholder="Last Name *" required [(ngModel)]="form.lastname" /></div>
                    <div class="col-md-3"><input name="suffix" class="form-control" placeholder="Suffix" [(ngModel)]="form.suffix" /></div>
                    <div class="col-md-3">
                      <select name="gender" class="form-select" required [(ngModel)]="form.gender">
                        <option value="">Gender *</option>
                        <option>Male</option>
                        <option>Female</option>
                        <option>Prefer not to say</option>
                      </select>
                    </div>
                    <div class="col-md-3"><input type="date" name="birthdate" class="form-control" required [(ngModel)]="form.birthdate" /></div>
                    <div class="col-md-3"><input name="contact_no" class="form-control" placeholder="Mobile Number *" required [(ngModel)]="form.contact_no" /></div>
                    <div class="col-12"><input type="email" name="email" class="form-control" placeholder="Email Address (optional)" [(ngModel)]="form.email" /></div>
                  </div>
                  <h6 class="border-bottom pb-2 mb-3">Address</h6>
                  <div class="row g-2 mb-3">
                    <div class="col-md-3"><input name="house_no" class="form-control" placeholder="House No. *" required [(ngModel)]="form.house_no" /></div>
                    <div class="col-md-3"><input name="street" class="form-control" placeholder="Street *" required [(ngModel)]="form.street" /></div>
                    <div class="col-md-3"><input name="barangay" class="form-control" placeholder="Barangay *" required [(ngModel)]="form.barangay" /></div>
                    <div class="col-md-3"><input name="municipality" class="form-control" placeholder="Municipality/City *" required [(ngModel)]="form.municipality" /></div>
                    <div class="col-12"><input name="province" class="form-control" placeholder="Province *" required [(ngModel)]="form.province" /></div>
                  </div>
                  <h6 class="border-bottom pb-2 mb-3">Purpose of Visit</h6>
                  <div class="row g-2 mb-3">
                    <div class="col-md-6">
                      <select name="purpose" id="purpose" class="form-select" required [ngModel]="form.purpose" (ngModelChange)="setPurpose($event)">
                        <option value="">Select purpose *</option>
                        <option>Research</option>
                        <option>Reading</option>
                        <option>Thesis</option>
                        <option>Review</option>
                        <option>Others</option>
                      </select>
                    </div>
                    <div class="col-md-6" id="otherPurposeWrap" [class.d-none]="selectedPurpose() !== 'Others'">
                      <input name="purpose_other" class="form-control" placeholder="Specify other purpose" [(ngModel)]="form.purpose_other" />
                    </div>
                  </div>
                  <h6 class="border-bottom pb-2 mb-3">Government-Issued ID Verification</h6>
                  <p class="small text-muted">Present a valid ID. Its barcode can be scanned or entered manually.</p>
                  <div class="row g-2">
                    <div class="col-md-6">
                      <select name="id_type" class="form-select" required [(ngModel)]="form.id_type">
                        <option value="">ID Type *</option>
                        <option>National ID</option>
                        <option>Driver's License</option>
                        <option>Passport</option>
                        <option>UMID</option>
                        <option>PRC ID</option>
                        <option>Postal ID</option>
                        <option>PhilHealth ID</option>
                        <option>Voter's ID</option>
                        <option>Senior Citizen ID</option>
                        <option>Other Government-Issued ID</option>
                      </select>
                    </div>
                    <div class="col-md-6"><input name="id_barcode" class="form-control" placeholder="ID Barcode Number *" required [(ngModel)]="form.id_barcode" /></div>
                  </div>
                  <div class="registration-step-actions">
                    <span></span>
                    <button type="button" id="guest-details-continue" class="btn btn-primary" (click)="step.set('photo')">Continue to photo</button>
                  </div>
                </section>
              }

              @if (step() === 'photo') {
                <section aria-labelledby="guest-photo-title">
                  <div class="registration-step-heading">
                    <div>
                      <div class="registration-role-kicker">Step 02</div>
                      <h4 id="guest-photo-title">Visitor photo</h4>
                      <p>Capture a clear photo before sending your registration for SMS confirmation.</p>
                    </div>
                  </div>
                  <div class="registration-camera-panel guest-registration-camera">
                    <label class="form-label d-block text-center fw-semibold">Visitor Photo *</label>
                    <app-camera-capture previewAlt="Captured visitor photo" (photoChange)="form.photo_data = $event" />
                  </div>
                  <div class="registration-step-actions">
                    <button type="button" id="guest-photo-back" class="btn btn-outline-secondary" (click)="step.set('details')">Back to details</button>
                    <button type="submit" class="btn btn-success py-2 fw-semibold" [disabled]="submitting()">Send SMS OTP</button>
                  </div>
                </section>
              }
            </form>
            <hr />
            <a routerLink="/register" class="text-decoration-none d-block text-center">&larr; Back to registration options</a>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class GuestRegistrationComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly step = signal<'details' | 'photo'>('details');
  readonly selectedPurpose = signal('');
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  setPurpose(value: string): void {
    this.form.purpose = value;
    this.selectedPurpose.set(value);
  }

  form = {
    firstname: '',
    middlename: '',
    lastname: '',
    suffix: '',
    gender: '',
    birthdate: '',
    contact_no: '',
    email: '',
    house_no: '',
    street: '',
    barangay: '',
    municipality: '',
    province: '',
    purpose: '',
    purpose_other: '',
    id_type: '',
    id_barcode: '',
    photo_data: '',
  };

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.submitting.set(true);
    try {
      const response = await this.auth.registerGuest({ ...this.form });
      if (!response.ok) throw new Error(response.errors?.[0] || 'Registration failed.');
      await this.router.navigate(['/guest/verify-otp']);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Registration failed.');
    } finally {
      this.submitting.set(false);
    }
  }
}
