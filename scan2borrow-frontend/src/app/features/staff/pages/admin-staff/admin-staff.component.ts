import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { AdminStaffService, ProfileChangeRequestService } from '../../services/staff-admin.services';

interface StaffAccount {
  id: number;
  full_name?: string;
  role?: string;
  access_profile?: string;
}

interface CourseItem {
  id?: number;
  name: string;
}

interface ChangeRequestRow {
  id: number;
  borrower_name?: string;
  status?: string;
}

@Component({
  selector: 'app-admin-staff-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Staff Management" role="admin" accessProfile="system_admin">
      <div class="staff-management-page">
        <div class="page-head">
          <div><h2>Staff &amp; Administration</h2><p>Manage staff accounts, academic courses, and borrower profile change requests.</p></div>
        </div>

        @if (feedback()) {
          <div class="alert alert-info" role="status">{{ feedback() }}</div>
        }

        <div class="row g-4">
          <div class="col-lg-7">
            <section class="table-card mb-4">
              <h3 class="h5 mb-3">Staff Accounts</h3>
              @if (staff().length === 0) {
                <p class="text-muted mb-0">No staff accounts found.</p>
              } @else {
                <ul class="list-group list-group-flush">
                  @for (member of staff(); track member.id) {
                    <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                      <span><strong>{{ member.full_name }}</strong> <small class="text-muted">({{ member.role }})</small></span>
                      <span class="badge bg-light text-dark border">{{ member.access_profile || 'staff' }}</span>
                    </li>
                  }
                </ul>
              }
            </section>

            <section class="table-card">
              <h3 class="h5 mb-3">Profile Change Requests</h3>
              @if (requests().length === 0) {
                <p class="text-muted mb-0">No pending profile change requests.</p>
              } @else {
                <ul class="list-group list-group-flush">
                  @for (req of requests(); track req.id) {
                    <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                      <span><strong>{{ req.borrower_name || 'Borrower' }}</strong> <span class="badge bg-warning text-dark ms-1">{{ req.status }}</span></span>
                      <div class="d-flex gap-1">
                        <button type="button" class="btn btn-sm btn-success" (click)="decideChange(req.id, 'approve')">Approve</button>
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="decideChange(req.id, 'reject')">Reject</button>
                      </div>
                    </li>
                  }
                </ul>
              }
            </section>
          </div>

          <div class="col-lg-5">
            <section class="soft-card">
              <h3 class="h5 mb-3">Courses</h3>
              <form class="d-flex gap-2 mb-3" (ngSubmit)="addCourse()">
                <input name="course_name" class="form-control" placeholder="Add course (e.g., BSIT)" required [(ngModel)]="newCourse" />
                <button type="submit" class="btn btn-primary">Add</button>
              </form>
              <ul class="list-group list-group-flush">
                @for (course of courses(); track course.name) {
                  <li class="list-group-item px-0">{{ course.name }}</li>
                }
              </ul>
            </section>
          </div>
        </div>
      </div>
    </app-shell>
  `,
})
export class AdminStaffComponent implements OnInit {
  private readonly adminService = inject(AdminStaffService);
  private readonly changeService = inject(ProfileChangeRequestService);

  readonly staff = signal<StaffAccount[]>([]);
  readonly courses = signal<CourseItem[]>([]);
  readonly requests = signal<ChangeRequestRow[]>([]);
  readonly feedback = signal('');
  newCourse = '';

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const [staffRes, courseRes, reqRes] = await Promise.all([
        this.adminService.list(),
        this.adminService.courses(),
        this.changeService.list(),
      ]);
      const staffData = (staffRes.data || {}) as { staff?: StaffAccount[] };
      const courseData = (courseRes.data || {}) as { courses?: CourseItem[] };
      const reqData = (reqRes.data || {}) as { requests?: ChangeRequestRow[] };
      this.staff.set(Array.isArray(staffData.staff) ? staffData.staff : []);
      this.courses.set(Array.isArray(courseData.courses) ? courseData.courses : []);
      this.requests.set(Array.isArray(reqData.requests) ? reqData.requests : []);
    } catch {
      // handled gracefully
    }
  }

  async addCourse(): Promise<void> {
    if (!this.newCourse.trim()) return;
    const response = await this.adminService.addCourse(this.newCourse.trim());
    this.feedback.set(response.message || 'Course added.');
    this.newCourse = '';
    await this.load();
  }

  async decideChange(id: number, action: string): Promise<void> {
    const response = await this.changeService.action(action, id);
    this.feedback.set(response.message || `Request ${action}d.`);
    await this.load();
  }
}
