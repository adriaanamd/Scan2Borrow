import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { StudentProfileChangeRequest, StudentUser } from '../../models/student.models';
import { StudentSettingsService } from '../../services/student.services';

@Component({
  selector: 'app-student-settings-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Settings" role="student">
      <div class="page-head">
        <div>
          <h2>Profile Settings</h2>
          <p>Request updates to your contact details, academic info, and photo. Changes require administrator approval.</p>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
          {{ feedback() }}
        </div>
      }

      <div class="row g-4">
        <div class="col-lg-7">
          <form class="soft-card" (ngSubmit)="submit()">
            <h3 class="h5 mb-3">Request Profile Change</h3>
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label" for="stu-first">First Name</label>
                <input id="stu-first" name="firstname" class="form-control" [(ngModel)]="form.firstname" />
              </div>
              <div class="col-md-4">
                <label class="form-label" for="stu-middle">Middle Name</label>
                <input id="stu-middle" name="middlename" class="form-control" [(ngModel)]="form.middlename" />
              </div>
              <div class="col-md-4">
                <label class="form-label" for="stu-last">Last Name</label>
                <input id="stu-last" name="lastname" class="form-control" [(ngModel)]="form.lastname" />
              </div>
              <div class="col-md-6">
                <label class="form-label" for="stu-email">Email</label>
                <input id="stu-email" type="email" name="email" class="form-control" [(ngModel)]="form.email" />
              </div>
              <div class="col-md-6">
                <label class="form-label" for="stu-phone">Contact Number</label>
                <input id="stu-phone" name="contact_no" class="form-control" [(ngModel)]="form.contact_no" />
              </div>
              <div class="col-md-6">
                <label class="form-label" for="stu-course">Course</label>
                <input id="stu-course" name="course" class="form-control" [(ngModel)]="form.course" />
              </div>
              <div class="col-md-6">
                <label class="form-label" for="stu-year">Year Level</label>
                <input id="stu-year" name="year_level" class="form-control" [(ngModel)]="form.year_level" />
              </div>
            </div>
            <button type="submit" class="btn btn-primary mt-4" [disabled]="submitting()">
              Submit Change Request
            </button>
          </form>
        </div>

        <div class="col-lg-5">
          <section class="soft-card">
            <h3 class="h5 mb-3">Change Requests</h3>
            @if (requests().length === 0) {
              <p class="text-muted mb-0">No profile change requests submitted yet.</p>
            } @else {
              <ul class="list-group list-group-flush">
                @for (req of requests(); track req.id) {
                  <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                    <span>Request #{{ req.id }}<br /><small class="text-muted">{{ req.submitted_at || '' }}</small></span>
                    <span class="badge bg-secondary text-uppercase">{{ req.status }}</span>
                  </li>
                }
              </ul>
            }
          </section>
        </div>
      </div>
    </app-shell>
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
