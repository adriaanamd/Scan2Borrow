import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { resolveMediaUrl } from '../../../../core/utils/media';
import {
  BorrowerCandidateRow,
  CourseRow,
  ProfileChangeRequestRow,
  StaffAccountRow,
} from '../../models/staff.models';
import { AdminStaffService, ProfileChangeRequestService } from '../../services/staff-admin.services';

@Component({
  selector: 'app-admin-staff-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Staff" role="admin" accessProfile="system_admin">
      <div class="staff-management-page">
        <div class="page-head">
          <div>
            <p class="staff-management__eyebrow mb-2">Administration</p>
            <h3 class="mb-1">Staff Management</h3>
            <p class="text-muted mb-0">Manage access, roles, staff account status, profile changes, and courses.</p>
          </div>
        </div>

        @if (feedback()) {
          <div
            class="alert staff-management__feedback"
            [class.alert-success]="!feedbackIsError()"
            [class.alert-danger]="feedbackIsError()"
            role="status"
          >
            {{ feedback() }}
          </div>
        }

        <div class="staff-management__tabs" role="tablist" aria-label="Administration sections">
          <button
            type="button"
            class="staff-management__tab"
            [class.is-active]="activeTab() === 'accounts'"
            [attr.aria-selected]="activeTab() === 'accounts'"
            role="tab"
            (click)="activeTab.set('accounts')"
          >
            Staff Accounts
          </button>
          <button
            type="button"
            class="staff-management__tab"
            [class.is-active]="activeTab() === 'college-settings'"
            [attr.aria-selected]="activeTab() === 'college-settings'"
            role="tab"
            (click)="activeTab.set('college-settings')"
          >
            College Settings
          </button>
        </div>

        @if (activeTab() === 'accounts') {
          <section class="table-card mb-4 staff-management__section staff-management__section--accounts">
            <div class="staff-management__section-heading">
              <div>
                <div class="section-title mb-1"><span class="dot"></span> Staff Accounts</div>
                <p class="staff-management__section-description mb-0">Active administrator and librarian accounts.</p>
              </div>
              <span class="staff-management__section-label">Account directory</span>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle staff-management__table">
                <thead>
                  <tr>
                    <th>ID Barcode</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @if (staff().length === 0) {
                    <tr><td colspan="6" class="text-center text-muted py-4">No staff accounts.</td></tr>
                  } @else {
                    @for (member of staff(); track member.id) {
                      <tr>
                        <td><code class="staff-management__barcode">{{ member.barcode || '—' }}</code></td>
                        <td><strong>{{ staffName(member) }}</strong></td>
                        <td><span class="staff-management__role">{{ member.role || 'staff' }}</span></td>
                        <td class="text-muted small">{{ member.email || '—' }}</td>
                        <td>
                          <span
                            class="staff-management__status"
                            [class.staff-management__status--active]="!isInactive(member.status)"
                            [class.staff-management__status--inactive]="isInactive(member.status)"
                          >
                            {{ member.status || 'active' }}
                          </span>
                        </td>
                        <td>
                          <div class="staff-management__actions">
                            <button type="button" class="btn btn-outline-secondary btn-sm" (click)="openPasswordModal(member)">
                              Reset password
                            </button>
                            <button type="button" class="btn btn-outline-warning btn-sm" (click)="runStaffAction('toggle_status', member.id)">
                              {{ isInactive(member.status) ? 'Enable' : 'Disable' }}
                            </button>
                            <button type="button" class="btn btn-outline-danger btn-sm" (click)="runStaffAction('demote', member.id)">
                              Demote
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="table-card mb-4 staff-management__section staff-management__section--assign">
            <div class="staff-management__section-heading">
              <div>
                <div class="section-title mb-1"><span class="dot"></span> Assign Staff Role</div>
                <p class="staff-management__section-description mb-0">Give a registered borrower access to the staff portal.</p>
              </div>
              <span class="staff-management__section-label">Role assignment</span>
            </div>
            <p class="staff-management__workflow-note">Search for a borrower, choose a role, and set the password they will use on Staff Login.</p>
            <form class="staff-management__search mb-3" (ngSubmit)="searchBorrowers()">
              <div class="input-group">
                <input
                  type="text"
                  name="bsearch"
                  class="form-control"
                  placeholder="Search borrower by name or ID..."
                  [(ngModel)]="borrowerSearch"
                />
                <button type="submit" class="btn btn-primary">Search</button>
                <button type="button" class="btn btn-outline-secondary" (click)="clearBorrowerSearch()">Clear</button>
              </div>
            </form>
            <div class="table-responsive">
              <table class="table table-hover align-middle staff-management__table">
                <thead>
                  <tr>
                    <th>ID Barcode</th>
                    <th>Name</th>
                    <th>Course</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  @if (borrowers().length === 0) {
                    <tr><td colspan="4" class="text-center text-muted py-4">No borrowers found.</td></tr>
                  } @else {
                    @for (candidate of borrowers(); track candidate.id) {
                      <tr>
                        <td><code class="staff-management__barcode">{{ candidate.barcode || '—' }}</code></td>
                        <td><strong>{{ candidateName(candidate) }}</strong></td>
                        <td class="text-muted">{{ candidate.course || '—' }}</td>
                        <td>
                          <button
                            type="button"
                            class="btn btn-primary btn-sm staff-management__promote-action"
                            (click)="openPromoteModal(candidate)"
                          >
                            Promote to librarian
                          </button>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="table-card profile-approval-card mb-4 staff-management__section">
            <div class="staff-management__section-heading">
              <div>
                <div class="section-title mb-1"><span class="dot"></span> Profile Change Requests</div>
                <p class="staff-management__section-description mb-0">
                  Review student and teacher updates before they become active. Only administrators can approve these requests.
                </p>
              </div>
            </div>
            <div class="table-responsive">
              <table class="table table-hover align-middle staff-management__table">
                <thead>
                  <tr>
                    <th>Requester</th>
                    <th>Role</th>
                    <th>Submitted</th>
                    <th>Changes</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody id="profile-change-requests-body">
                  @if (requests().length === 0) {
                    <tr><td colspan="5" class="text-center text-muted py-4">No pending profile change requests.</td></tr>
                  } @else {
                    @for (req of requests(); track req.id) {
                      <tr>
                        <td>
                          <strong>{{ req.user_name || req.borrower_name || 'Borrower' }}</strong>
                          @if (req.barcode) {
                            <div class="text-muted small">{{ req.barcode }}</div>
                          }
                        </td>
                        <td>{{ req.role || '—' }}</td>
                        <td class="text-muted small">{{ req.requested_at || '—' }}</td>
                        <td>{{ changedFieldsSummary(req) }}</td>
                        <td>
                          <button type="button" class="btn btn-primary btn-sm" (click)="openProfileChangeModal(req)">
                            Review
                          </button>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </section>
        } @else {
          <section class="table-card mb-4 staff-management__section staff-management__section--college">
            <div class="staff-management__section-heading">
              <div>
                <div class="section-title mb-1"><span class="dot"></span> College Settings</div>
                <p class="staff-management__section-description mb-0">
                  Manage the courses available during student registration and used in dashboard reporting.
                </p>
              </div>
              <span class="staff-management__section-label">Course catalog</span>
            </div>
            <form id="course-form" class="staff-management__course-form" (ngSubmit)="addCourse()">
              <div>
                <label class="form-label" for="course-name">Course name</label>
                <input
                  id="course-name"
                  name="name"
                  class="form-control"
                  type="text"
                  maxlength="120"
                  placeholder="e.g. BSIT"
                  required
                  [(ngModel)]="newCourse"
                />
              </div>
              <button class="btn btn-primary" type="submit">Add course</button>
            </form>
            <div class="table-responsive">
              <table class="table table-hover align-middle staff-management__table">
                <thead><tr><th>Course</th><th>Added</th></tr></thead>
                <tbody id="courses-body">
                  @if (courses().length === 0) {
                    <tr><td colspan="2" class="text-center text-muted py-4">No courses have been added.</td></tr>
                  } @else {
                    @for (course of courses(); track course.name) {
                      <tr>
                        <td><strong>{{ course.name }}</strong></td>
                        <td class="text-muted small">{{ course.created_at || '—' }}</td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        @if (promoteTarget(); as target) {
          <div class="modal fade show d-block" style="background: rgba(15, 23, 42, 0.5);" id="promoteModal" tabindex="-1" role="dialog" aria-modal="true">
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <form (ngSubmit)="submitPromote()">
                  <div class="modal-header text-white" style="background: var(--primary)">
                    <h5 class="modal-title">Promote to Staff</h5>
                    <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="promoteTarget.set(null)"></button>
                  </div>
                  <div class="modal-body">
                    <p class="mb-2">Promoting <strong>{{ candidateName(target) }}</strong>.</p>
                    <label class="form-label fw-semibold" for="promote-role">Role</label>
                    <select id="promote-role" name="role" class="form-select mb-3" [(ngModel)]="promoteRole">
                      <option value="librarian">Librarian</option>
                      <option value="admin">Administrator</option>
                    </select>
                    <label class="form-label fw-semibold" for="promote-password">Set Login Password</label>
                    <input
                      id="promote-password"
                      type="text"
                      name="password"
                      class="form-control"
                      placeholder="At least 6 characters"
                      required
                      minlength="6"
                      [(ngModel)]="promotePassword"
                    />
                  </div>
                  <div class="modal-footer">
                    <button type="button" class="btn btn-light" (click)="promoteTarget.set(null)">Cancel</button>
                    <button type="submit" class="btn btn-primary fw-semibold">Confirm Promotion</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        }

        @if (passwordTarget(); as target) {
          <div class="modal fade show d-block" style="background: rgba(15, 23, 42, 0.5);" id="pwModal" tabindex="-1" role="dialog" aria-modal="true">
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <form (ngSubmit)="submitPasswordReset()">
                  <div class="modal-header text-white" style="background: var(--primary)">
                    <h5 class="modal-title">Reset Password</h5>
                    <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="passwordTarget.set(null)"></button>
                  </div>
                  <div class="modal-body">
                    <p class="mb-2">New password for <strong>{{ staffName(target) }}</strong>.</p>
                    <input
                      type="text"
                      name="password"
                      class="form-control"
                      placeholder="At least 6 characters"
                      required
                      minlength="6"
                      [(ngModel)]="resetPassword"
                    />
                  </div>
                  <div class="modal-footer">
                    <button type="button" class="btn btn-light" (click)="passwordTarget.set(null)">Cancel</button>
                    <button type="submit" class="btn btn-primary fw-semibold">Update Password</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        }

        @if (selectedChange(); as req) {
          <div class="modal fade show d-block" style="background: rgba(15, 23, 42, 0.5);" id="profileChangeModal" tabindex="-1" role="dialog" aria-modal="true">
            <div class="modal-dialog modal-lg modal-dialog-scrollable modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header text-white" style="background: var(--primary)">
                  <h5 class="modal-title">Review {{ req.user_name || req.borrower_name || 'profile' }}'s request</h5>
                  <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="selectedChange.set(null)"></button>
                </div>
                <div class="modal-body">
                  @for (field of requestedFieldKeys(req); track field) {
                    <div class="d-flex justify-content-between gap-3 py-2 border-bottom small">
                      <span class="fw-semibold">{{ fieldLabel(field) }}</span>
                      <span>{{ req.original_values?.[field] || '(empty)' }} &rarr; <strong>{{ req.requested_values?.[field] || '(empty)' }}</strong></span>
                    </div>
                  }
                  @if (req.requested_photo) {
                    <div class="d-flex justify-content-between align-items-center gap-3 py-2 border-bottom small">
                      <span class="fw-semibold">Profile photo</span>
                      <span class="d-flex align-items-center gap-2">
                        @if (mediaUrl(req.original_photo)) {
                          <img [src]="mediaUrl(req.original_photo)" alt="Current profile photo" class="rounded" style="width: 56px; height: 56px; object-fit: cover;" />
                        } @else {
                          <span class="text-muted">(none)</span>
                        }
                        <span aria-hidden="true">&rarr;</span>
                        <img [src]="mediaUrl(req.requested_photo)" alt="Requested profile photo" class="rounded" style="width: 56px; height: 56px; object-fit: cover;" />
                      </span>
                    </div>
                  }
                  <label class="form-label mt-3" for="profile-change-review-note">
                    Review note <span class="text-muted fw-normal">(optional)</span>
                  </label>
                  <textarea
                    id="profile-change-review-note"
                    class="form-control"
                    rows="3"
                    maxlength="500"
                    placeholder="Add context for the requester"
                    [(ngModel)]="reviewNote"
                  ></textarea>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-outline-danger" (click)="decideChange(req.id, 'reject', reviewNote)">Reject</button>
                  <button type="button" class="btn btn-primary" (click)="decideChange(req.id, 'approve', reviewNote)">Approve</button>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </app-shell>
  `,
})
export class AdminStaffComponent implements OnInit {
  private readonly adminService = inject(AdminStaffService);
  private readonly changeService = inject(ProfileChangeRequestService);

  readonly activeTab = signal<'accounts' | 'college-settings'>('accounts');
  readonly staff = signal<StaffAccountRow[]>([]);
  readonly borrowers = signal<BorrowerCandidateRow[]>([]);
  readonly courses = signal<CourseRow[]>([]);
  readonly requests = signal<ProfileChangeRequestRow[]>([]);
  readonly feedback = signal('');
  readonly feedbackIsError = signal(false);

  readonly promoteTarget = signal<BorrowerCandidateRow | null>(null);
  readonly passwordTarget = signal<StaffAccountRow | null>(null);
  readonly selectedChange = signal<ProfileChangeRequestRow | null>(null);

  borrowerSearch = '';
  newCourse = '';
  promoteRole = 'librarian';
  promotePassword = '';
  resetPassword = '';
  reviewNote = '';

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const staffRes = await this.adminService.list(this.borrowerSearch.trim());
      const staffData = (staffRes.data || {}) as {
        staff?: StaffAccountRow[];
        borrowers?: BorrowerCandidateRow[];
      };
      this.staff.set(Array.isArray(staffData.staff) ? staffData.staff : []);
      this.borrowers.set(Array.isArray(staffData.borrowers) ? staffData.borrowers : []);
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not load staff accounts.', true);
    }

    try {
      const courseRes = await this.adminService.courses();
      const courseData = (courseRes.data || {}) as { courses?: CourseRow[] };
      this.courses.set(Array.isArray(courseData.courses) ? courseData.courses : []);
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not load courses.', true);
    }

    try {
      const reqRes = await this.changeService.list();
      const reqData = (reqRes.data || {}) as { requests?: ProfileChangeRequestRow[] };
      this.requests.set(Array.isArray(reqData.requests) ? reqData.requests : []);
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not load profile change requests.', true);
    }
  }

  async searchBorrowers(): Promise<void> {
    await this.load();
  }

  async clearBorrowerSearch(): Promise<void> {
    this.borrowerSearch = '';
    await this.load();
  }

  openPromoteModal(candidate: BorrowerCandidateRow): void {
    this.promoteRole = 'librarian';
    this.promotePassword = '';
    this.promoteTarget.set(candidate);
  }

  async submitPromote(): Promise<void> {
    const target = this.promoteTarget();
    if (!target) return;
    await this.runStaffAction('promote', target.id, {
      role: this.promoteRole,
      password: this.promotePassword,
    });
    this.promoteTarget.set(null);
  }

  openPasswordModal(member: StaffAccountRow): void {
    this.resetPassword = '';
    this.passwordTarget.set(member);
  }

  async submitPasswordReset(): Promise<void> {
    const target = this.passwordTarget();
    if (!target) return;
    await this.runStaffAction('reset_password', target.id, {
      password: this.resetPassword,
    });
    this.passwordTarget.set(null);
  }

  async runStaffAction(action: string, userId: number, values: Record<string, unknown> = {}): Promise<void> {
    try {
      const response = await this.adminService.action(action, userId, values);
      this.setFeedback(response.message || 'Staff account updated.', false);
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not save staff changes.', true);
    }
  }

  async addCourse(): Promise<void> {
    const name = this.newCourse.trim();
    if (!name) return;
    try {
      const response = await this.adminService.addCourse(name);
      this.setFeedback(response.message || 'Course added successfully.', false);
      this.newCourse = '';
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not save the course.', true);
    }
  }

  openProfileChangeModal(req: ProfileChangeRequestRow): void {
    this.reviewNote = '';
    this.selectedChange.set(req);
  }

  async decideChange(id: number, action: string, note = ''): Promise<void> {
    try {
      const response = await this.changeService.action(action, id, note.trim());
      this.selectedChange.set(null);
      this.reviewNote = '';
      this.setFeedback(response.message || `Profile change ${action}d.`, false);
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Could not save profile change decision.', true);
    }
  }

  staffName(member: StaffAccountRow): string {
    return member.name || member.full_name || `${member.firstname || ''} ${member.lastname || ''}`.trim() || 'Staff';
  }

  candidateName(candidate: BorrowerCandidateRow): string {
    return candidate.name || `${candidate.firstname || ''} ${candidate.lastname || ''}`.trim() || 'Borrower';
  }

  isInactive(status?: string): boolean {
    return String(status || '').toLowerCase() === 'inactive';
  }

  requestedFieldKeys(req: ProfileChangeRequestRow): string[] {
    return Object.keys(req.requested_values || {});
  }

  changedFieldsSummary(req: ProfileChangeRequestRow): string {
    const keys = this.requestedFieldKeys(req);
    if (req.requested_photo) keys.push('photo');
    return keys.length ? keys.join(', ') : '—';
  }

  fieldLabel(field: string): string {
    const spaced = field.replaceAll('_', ' ');
    return spaced.charAt(0).toUpperCase() + spaced.slice(1);
  }

  mediaUrl(value?: string | null): string {
    return resolveMediaUrl(value || '');
  }

  private setFeedback(message: string, isError: boolean): void {
    this.feedback.set(message);
    this.feedbackIsError.set(isError);
  }
}
