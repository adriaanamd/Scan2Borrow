import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { ThemeToggleCardComponent } from '../../../../shared/components/theme-toggle-card/theme-toggle-card.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { StudentProfileChangeRequest, StudentUser } from '../../models/student.models';
import { StudentSettingsService } from '../../services/student.services';

@Component({
  selector: 'app-student-settings-page',
  imports: [FormsModule, AppShellComponent, EmptyStateComponent, StatusBadgeComponent, ThemeToggleCardComponent, UiIconComponent],
  template: `
    <div class="student-settings-page">
      <app-shell title="Settings" role="student">
        <div class="student-library-page" data-page="student-settings">
          <div class="student-library-masthead">
            <div>
              <div class="student-library-eyebrow">Student account</div>
              <h2 class="mb-1">Profile Settings</h2>
              <p class="text-muted mb-0">
                Request updates to your contact details, academic info, and photo. Changes require administrator approval.
              </p>
            </div>
            <div class="student-settings-masthead__mark" aria-hidden="true">
              <app-ui-icon name="settings" size="lg" />
            </div>
          </div>

          @if (feedback()) {
            <div
              class="alert profile-request-alert"
              [class.alert-success]="!errorState()"
              [class.alert-danger]="errorState()"
              role="status"
            >
              {{ feedback() }}
            </div>
          }

          <app-theme-toggle-card />

          <div class="profile-request-shell">
            <form class="profile-request-card" (ngSubmit)="submit()">
              <div class="profile-request-card__head">
                <div>
                  <span class="profile-request-kicker">Editable profile</span>
                  <h3>Request Profile Change</h3>
                </div>
                <span class="profile-request-lock">
                  <app-ui-icon name="info" size="sm" />
                  <span>Admin approval required</span>
                </span>
              </div>

              <div class="profile-request-grid profile-request-grid--names">
                <div>
                  <label class="form-label" for="stu-first">First Name</label>
                  <input id="stu-first" name="firstname" class="form-control" [(ngModel)]="form.firstname" />
                </div>
                <div>
                  <label class="form-label" for="stu-middle">Middle Name</label>
                  <input id="stu-middle" name="middlename" class="form-control" [(ngModel)]="form.middlename" />
                </div>
                <div>
                  <label class="form-label" for="stu-last">Last Name</label>
                  <input id="stu-last" name="lastname" class="form-control" [(ngModel)]="form.lastname" />
                </div>
              </div>

              <div class="profile-request-grid">
                <div>
                  <label class="form-label" for="stu-email">Email</label>
                  <input id="stu-email" type="email" name="email" class="form-control" [(ngModel)]="form.email" />
                </div>
                <div>
                  <label class="form-label" for="stu-phone">Contact Number</label>
                  <input id="stu-phone" name="contact_no" class="form-control" [(ngModel)]="form.contact_no" />
                </div>
                <div>
                  <label class="form-label" for="stu-course">Course</label>
                  <input id="stu-course" name="course" class="form-control" [(ngModel)]="form.course" />
                </div>
                <div>
                  <label class="form-label" for="stu-year">Year Level</label>
                  <input id="stu-year" name="year_level" class="form-control" [(ngModel)]="form.year_level" />
                </div>
              </div>

              <div class="profile-request-form__foot">
                <p class="profile-request-note">Changes remain pending until an administrator approves them.</p>
                <button type="submit" class="btn" [disabled]="submitting()">
                  Submit Change Request
                </button>
              </div>
            </form>

            <aside class="profile-request-status" aria-live="polite">
              <div class="profile-request-status__head">
                <span class="profile-request-kicker">Request status</span>
                <h3>Change Requests</h3>
              </div>

              @if (requests().length === 0) {
                <app-empty-state
                  icon="inbox"
                  title="No pending requests"
                  message="No profile change requests submitted yet."
                />
              } @else {
                <ul class="profile-request-list">
                  @for (req of requests(); track req.id) {
                    <li class="profile-request-item">
                      <div class="min-w-0">
                        <span class="profile-request-item__title">Request #{{ req.id }}</span>
                        @if (req.submitted_at) {
                          <span class="profile-request-item__meta">
                            <app-ui-icon name="clock" size="sm" />
                            <span>{{ req.submitted_at }}</span>
                          </span>
                        }
                      </div>
                      <app-status-badge [status]="req.status" />
                    </li>
                  }
                </ul>
              }
            </aside>
          </div>
        </div>
      </app-shell>
    </div>
  `,
})
export class StudentSettingsComponent implements OnInit {
  private readonly service = inject(StudentSettingsService);

  readonly requests = signal<StudentProfileChangeRequest[]>([]);
  readonly feedback = signal('');
  readonly errorState = signal(false);
  readonly submitting = signal(false);

  form = {
    firstname: '',
    middlename: '',
    lastname: '',
    email: '',
    contact_no: '',
    course: '',
    year_level: '',
  };

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.profile();
      const data = (response.data || {}) as {
        user?: StudentUser;
        pending_requests?: StudentProfileChangeRequest[];
        requests?: StudentProfileChangeRequest[];
      };
      if (data.user) {
        this.form.firstname = data.user.firstname || '';
        this.form.middlename = data.user.middlename || '';
        this.form.lastname = data.user.lastname || '';
        this.form.email = data.user.email || '';
        this.form.contact_no = data.user.contact_no || '';
        this.form.course = data.user.course || '';
        this.form.year_level = String(data.user.year_level || '');
      }
      this.requests.set(data.pending_requests || data.requests || []);
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to load settings.');
    }
  }

  async submit(): Promise<void> {
    this.submitting.set(true);
    try {
      const response = await this.service.submitProfile({ ...this.form });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Change request submitted for approval.');
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to submit changes.');
    } finally {
      this.submitting.set(false);
    }
  }
}
