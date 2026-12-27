import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthBrandComponent } from '../../../../shared/components/auth-brand/auth-brand.component';
import { CameraCaptureComponent } from '../../../../shared/components/camera-capture/camera-capture.component';
import { AuthService } from '../../services/auth.service';

export type RegistrationStep = 'role' | 'details' | 'photo';

@Component({
  selector: 'app-register-page',
  imports: [FormsModule, RouterLink, AuthBrandComponent, CameraCaptureComponent],
  template: `
    <div class="auth-wrap">
      <div class="auth-card auth-split registration-card">
        <app-auth-brand />
        <main class="auth-panel">
          <div class="auth-head">
            <div class="auth-kicker">Borrower access</div>
            <h3 class="mb-1">Register</h3>
            <p class="mb-0">Create your Scan2Borrow account.</p>
          </div>
          <div class="auth-body">
            <div id="form-error" class="alert alert-danger" role="alert" [hidden]="!errorMessage()">
              {{ errorMessage() }}
            </div>
            <form (ngSubmit)="submit()" id="reg-form" autocomplete="off">
              <nav class="registration-progress" aria-label="Registration progress">
                <span
                  class="registration-progress-step"
                  [class.is-current]="step() === 'role'"
                  [class.is-complete]="step() !== 'role'"
                  [attr.aria-current]="step() === 'role' ? 'step' : null"
                ><b>01</b> Account type</span>
                <span class="registration-progress-line"></span>
                <span
                  class="registration-progress-step"
                  [class.is-current]="step() === 'details'"
                  [class.is-complete]="step() === 'photo'"
                  [attr.aria-current]="step() === 'details' ? 'step' : null"
                ><b>02</b> Your details</span>
                <span class="registration-progress-line"></span>
                <span
                  class="registration-progress-step"
                  [class.is-current]="step() === 'photo'"
                  [attr.aria-current]="step() === 'photo' ? 'step' : null"
                ><b>03</b> ID photo</span>
              </nav>

              @if (step() === 'role') {
                <section class="registration-role-picker" aria-labelledby="registration-role-title">
                  <div class="registration-role-kicker">Account type</div>
                  <h4 id="registration-role-title">Register as</h4>
                  <p class="registration-role-help">Choose the account type you want to create.</p>
                  <div class="registration-role-grid">
                    <button
                      type="button"
                      class="registration-role-choice"
                      [class.is-selected]="form.role === 'student'"
                      [attr.aria-pressed]="form.role === 'student'"
                      (click)="selectRole('student')"
                    >
                      <span class="registration-role-mark" aria-hidden="true"></span>
                      <span><strong>Student</strong><small>For currently enrolled students</small></span>
                    </button>
                    <button
                      type="button"
                      class="registration-role-choice"
                      [class.is-selected]="form.role === 'teacher'"
                      [attr.aria-pressed]="form.role === 'teacher'"
                      (click)="selectRole('teacher')"
                    >
                      <span class="registration-role-mark" aria-hidden="true"></span>
                      <span><strong>Teacher</strong><small>For teaching staff</small></span>
                    </button>
                    <button
                      type="button"
                      class="registration-role-choice"
                      (click)="goGuest()"
                    >
                      <span class="registration-role-mark" aria-hidden="true"></span>
                      <span><strong>Guest / Visitor</strong><small>Continue to guest registration</small></span>
                    </button>
                  </div>
                  <div class="registration-role-current">
                    <span>Selected role</span>
                    <strong id="selected-role-label">{{ selectedRoleLabel() }}</strong>
                  </div>
                  <button
                    type="button"
                    class="btn btn-accent registration-continue"
                    (click)="continueFromRole()"
                  >
                    Continue
                  </button>
                </section>
              }

              @if (step() === 'details') {
                <section class="registration-details-step" aria-labelledby="registration-details-title">
                  <div class="registration-step-heading">
                    <div>
                      <div class="registration-role-kicker">Step 2 of 3</div>
                      <h4 id="registration-details-title">Your details</h4>
                      <p>Enter the information used for your library account.</p>
                    </div>
                    <button
                      type="button"
                      class="btn btn-outline-secondary btn-sm"
                      (click)="step.set('role')"
                    >
                      Change account type
                    </button>
                  </div>
                  <div class="row g-2">
                    <div class="col-12">
                      <input type="text" name="barcode" class="form-control" placeholder="School ID Number" required [(ngModel)]="form.barcode" />
                    </div>
                    <div class="col-md-4">
                      <input type="text" name="firstname" class="form-control" placeholder="First Name" required [(ngModel)]="form.firstname" />
                    </div>
                    <div class="col-md-4">
                      <input type="text" name="middlename" class="form-control" placeholder="Middle Name" [(ngModel)]="form.middlename" />
                    </div>
                    <div class="col-md-4">
                      <input type="text" name="lastname" class="form-control" placeholder="Last Name" required [(ngModel)]="form.lastname" />
                    </div>
                    @if (form.role === 'student') {
                      <div class="col-md-6 student-only">
                        <select name="course" class="form-select" required [(ngModel)]="form.course" [disabled]="courses().length === 0">
                          <option value="">{{ courses().length ? 'Select Course' : 'Loading courses...' }}</option>
                          @for (course of courses(); track course) {
                            <option [value]="course">{{ course }}</option>
                          }
                        </select>
                      </div>
                      <div class="col-md-6 student-only">
                        <select name="year_level" class="form-select" [(ngModel)]="form.year_level">
                          <option value="">Select Year</option>
                          <option value="1">1</option>
                          <option value="2">2</option>
                          <option value="3">3</option>
                          <option value="4">4</option>
                        </select>
                      </div>
                    }
                    <fieldset class="col-12">
                      <legend class="form-label fw-semibold mb-1">Send verification code via</legend>
                      <div class="d-flex flex-wrap gap-3">
                        <label class="form-check">
                          <input class="form-check-input" type="radio" name="otp_channel" value="email" [(ngModel)]="form.otp_channel" />
                          <span class="form-check-label">Email</span>
                        </label>
                        <label class="form-check">
                          <input class="form-check-input" type="radio" name="otp_channel" value="phone" [(ngModel)]="form.otp_channel" />
                          <span class="form-check-label">Cellphone number</span>
                        </label>
                      </div>
                      <div class="form-text">Choose where we should send your one-time verification code.</div>
                    </fieldset>
                    <div class="col-md-6">
                      <input type="email" name="email" class="form-control" placeholder="Email Address" [required]="form.otp_channel === 'email'" [(ngModel)]="form.email" (input)="syncOtpChannel()" />
                    </div>
                    <div class="col-md-6">
                      <input type="text" name="contact_no" class="form-control" placeholder="Contact Number" [required]="form.otp_channel === 'phone'" [(ngModel)]="form.contact_no" (input)="syncOtpChannel()" />
                    </div>
                    @if (form.role === 'teacher') {
                      <div class="col-md-6 teacher-only">
                        <select name="department" class="form-select" [(ngModel)]="form.department">
                          <option value="">Select Department</option>
                          <option value="CABAIT">CABAIT</option>
                          <option value="EDUCATION">EDUCATION</option>
                        </select>
                      </div>
                      <div class="col-md-6 teacher-only">
                        <select name="position" class="form-select" [(ngModel)]="form.position">
                          <option value="">Select Position</option>
                          <option value="College Teacher">College Teacher</option>
                          <option value="Part-Time Teacher">Part-Time Teacher</option>
                          <option value="Academic Dean">Academic Dean</option>
                          <option value="College Dean">College Dean</option>
                          <option value="Elementary Teacher">Elementary Teacher</option>
                          <option value="Senior High Teacher">Senior High Teacher</option>
                        </select>
                      </div>
                    }
                  </div>
                  <div class="registration-step-actions">
                    <span></span>
                    <button type="button" class="btn btn-primary" (click)="step.set('photo')">
                      Continue to ID photo
                    </button>
                  </div>
                </section>
              }

              @if (step() === 'photo') {
                <section class="registration-photo-step" aria-labelledby="registration-photo-title">
                  <div class="registration-step-heading">
                    <div>
                      <div class="registration-role-kicker">Step 3 of 3</div>
                      <h4 id="registration-photo-title">Add your ID photo</h4>
                      <p>Use a clear photo so staff can verify your account.</p>
                    </div>
                    <button type="button" class="btn btn-outline-secondary btn-sm" (click)="step.set('details')">
                      Back to details
                    </button>
                  </div>
                  <div class="registration-camera-panel text-center">
                    <label class="form-label d-block fw-semibold">ID Photo</label>
                    <app-camera-capture (photoChange)="form.photo_data = $event" />
                  </div>
                  <button type="submit" name="register" class="btn btn-accent w-100 mt-3 py-2 fw-semibold" [disabled]="submitting()">
                    Register Account
                  </button>
                </section>
              }
            </form>
            <hr />
            <a routerLink="/login" class="text-decoration-none d-block text-center">Already registered? Go to Login</a>
          </div>
        </main>
      </div>
    </div>
  `,
})
export class RegisterComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly step = signal<RegistrationStep>('role');
  readonly selectedRole = signal('');
  readonly courses = signal<string[]>([]);
  readonly errorMessage = signal('');
  readonly submitting = signal(false);

  form = {
    role: '',
    barcode: '',
    firstname: '',
    middlename: '',
    lastname: '',
    course: '',
    year_level: '',
    otp_channel: '',
    email: '',
    contact_no: '',
    department: '',
    position: '',
    photo_data: '',
  };

  readonly selectedRoleLabel = computed(() =>
    this.selectedRole() === 'student'
      ? 'Student'
      : this.selectedRole() === 'teacher'
        ? 'Teacher'
        : 'Select a role',
  );

  ngOnInit(): void {
    const preselected = this.route.snapshot.queryParamMap.get('role');
    if (preselected === 'student' || preselected === 'teacher') {
      this.form.role = preselected;
      this.selectedRole.set(preselected);
      this.step.set('details');
    }
    void this.loadCourses();
  }

  async loadCourses(): Promise<void> {
    try {
      const response = await this.auth.courses();
      const data = response.data as { courses?: { name?: string }[] } | undefined;
      const list = Array.isArray(data?.courses)
        ? data.courses.map((c) => String(c.name || '')).filter(Boolean)
        : [];
      this.courses.set(list);
    } catch {
      this.errorMessage.set('Unable to load the course list. Please try again.');
    }
  }

  selectRole(role: 'student' | 'teacher'): void {
    this.form.role = role;
    this.selectedRole.set(role);
    this.errorMessage.set('');
  }

  continueFromRole(): void {
    if (!this.form.role) {
      this.errorMessage.set('Choose an account type to continue.');
      return;
    }
    this.errorMessage.set('');
    this.step.set('details');
  }

  goGuest(): void {
    void this.router.navigate(['/guest/registration']);
  }

  syncOtpChannel(): void {
    const hasEmail = this.form.email.trim() !== '';
    const hasPhone = this.form.contact_no.trim() !== '';
    if (!this.form.otp_channel && hasEmail !== hasPhone) {
      this.form.otp_channel = hasEmail ? 'email' : 'phone';
    }
  }

  async submit(): Promise<void> {
    this.errorMessage.set('');
    this.submitting.set(true);
    try {
      const response = await this.auth.register({ ...this.form });
      if (!response.ok) {
        throw new Error(response.errors?.[0] || 'Registration failed.');
      }
      const data = response.data as { channel?: string } | undefined;
      const channel = data?.channel === 'email' || data?.channel === 'phone' ? data.channel : undefined;
      await this.router.navigate(['/verify-otp'], channel ? { queryParams: { channel } } : undefined);
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Registration failed.');
    } finally {
      this.submitting.set(false);
    }
  }
}
