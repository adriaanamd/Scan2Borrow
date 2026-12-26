import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { ThemeToggleCardComponent } from '../../../../shared/components/theme-toggle-card/theme-toggle-card.component';
import { TeacherProfileChangeRequest, TeacherUser } from '../../models/teacher.models';
import { TeacherSettingsService } from '../../services/teacher.services';

@Component({
  selector: 'app-teacher-settings-page',
  imports: [FormsModule, AppShellComponent, ThemeToggleCardComponent],
  template: `
    <app-shell title="Settings" role="teacher">
      <div class="page-head">
        <div>
          <h2>Faculty Settings</h2>
          <p>Request profile updates. Changes require administrator approval before taking effect.</p>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
          {{ feedback() }}
        </div>
      }

      <app-theme-toggle-card />

      <div class="row g-4">
        <div class="col-lg-7">
          <form class="soft-card" (ngSubmit)="submit()">
            <h3 class="h5 mb-3">Request Profile Change</h3>
            <div class="row g-3">
              <div class="col-md-4"><label class="form-label" for="t-first">First Name</label><input id="t-first" name="firstname" class="form-control" [(ngModel)]="form.firstname" /></div>
              <div class="col-md-4"><label class="form-label" for="t-middle">Middle Name</label><input id="t-middle" name="middlename" class="form-control" [(ngModel)]="form.middlename" /></div>
              <div class="col-md-4"><label class="form-label" for="t-last">Last Name</label><input id="t-last" name="lastname" class="form-control" [(ngModel)]="form.lastname" /></div>
              <div class="col-md-6"><label class="form-label" for="t-email">Email</label><input id="t-email" type="email" name="email" class="form-control" [(ngModel)]="form.email" /></div>
              <div class="col-md-6"><label class="form-label" for="t-phone">Contact Number</label><input id="t-phone" name="contact_no" class="form-control" [(ngModel)]="form.contact_no" /></div>
              <div class="col-md-6"><label class="form-label" for="t-dept">Department</label><input id="t-dept" name="department" class="form-control" [(ngModel)]="form.department" /></div>
              <div class="col-md-6"><label class="form-label" for="t-pos">Position</label><input id="t-pos" name="position" class="form-control" [(ngModel)]="form.position" /></div>
            </div>
            <button type="submit" class="btn btn-primary mt-4">Submit Change Request</button>
          </form>
        </div>

        <div class="col-lg-5">
          <section class="soft-card">
            <h3 class="h5 mb-3">Change Requests</h3>
            @if (requests().length === 0) {
              <p class="text-muted mb-0">No profile change requests yet.</p>
            } @else {
              <ul class="list-group list-group-flush">
                @for (req of requests(); track req.id) {
                  <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                    <span>Request #{{ req.id }}</span>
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
export class TeacherSettingsComponent implements OnInit {
  private readonly service = inject(TeacherSettingsService);

  readonly requests = signal<TeacherProfileChangeRequest[]>([]);
  readonly feedback = signal('');
  readonly errorState = signal(false);

  form = {
    firstname: '',
    middlename: '',
    lastname: '',
    email: '',
    contact_no: '',
    department: '',
    position: '',
  };

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.profile();
      const data = (response.data || {}) as {
        user?: TeacherUser;
        pending_requests?: TeacherProfileChangeRequest[];
        requests?: TeacherProfileChangeRequest[];
      };
      if (data.user) {
        this.form.firstname = data.user.firstname || '';
        this.form.middlename = data.user.middlename || '';
        this.form.lastname = data.user.lastname || '';
        this.form.email = data.user.email || '';
        this.form.contact_no = data.user.contact_no || '';
        this.form.department = data.user.department || '';
        this.form.position = data.user.position || '';
      }
      this.requests.set(data.pending_requests || data.requests || []);
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to load settings.');
    }
  }

  async submit(): Promise<void> {
    try {
      const response = await this.service.submitProfile({ ...this.form });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Submitted for approval.');
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to submit changes.');
    }
  }
}
