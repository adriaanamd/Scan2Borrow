import { Component, computed, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate } from '../../../../core/utils/formatters';
import { resolveMediaUrl } from '../../../../core/utils/media';
import {
  OverviewActivityChartComponent,
  OverviewCategoriesRingComponent,
  OverviewCategoryTrendChartComponent,
  OverviewStatusRingComponent,
} from '../../components/admin-overview-charts.component';
import {
  PendingBorrowApproval,
  PendingReturnApproval,
  RecentActivityRow,
  StaffDashboardOverview,
  StaffDashboardPayload,
  StaffDashboardStats,
} from '../../models/staff.models';
import {
  StaffApprovalService,
  StaffCirculationService,
  StaffDashboardService,
} from '../../services/staff-operations.services';

@Component({
  selector: 'app-staff-dashboard-page',
  imports: [
    FormsModule,
    RouterLink,
    AppShellComponent,
    OverviewActivityChartComponent,
    OverviewCategoryTrendChartComponent,
    OverviewStatusRingComponent,
    OverviewCategoriesRingComponent,
  ],
  template: `
    <app-shell title="Dashboard">
      <div data-page="staff-dashboard">
        <div class="page-head">
          <div>
            <h2>Dashboard</h2>
            <p>Monitor the library and review borrower requests.</p>
          </div>
          <div class="d-flex gap-2 flex-wrap">
            <button type="button" class="btn btn-warning btn-sm fw-semibold" (click)="openBorrowApprovalsModal()">
              Borrow Approvals <span id="pending-approvals-count" class="badge bg-dark ms-1">{{ pendingApprovals().length }}</span>
            </button>
            <button type="button" class="btn btn-outline-primary btn-sm fw-semibold" (click)="openReturnApprovalsModal()">
              Return Approvals <span id="return-approvals-count" class="badge bg-warning text-dark ms-1">{{ returnApprovals().length }}</span>
            </button>
          </div>
        </div>

        @if (feedback()) {
          <div class="alert" [class.alert-success]="!feedbackIsError()" [class.alert-danger]="feedbackIsError()" role="status">{{ feedback() }}</div>
        }

        @if (errorMessage()) {
          <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
        }

        <div class="row g-3 mb-4">
          <div class="col-md-3 col-6">
            <div class="stat-card">
              <div class="icon" aria-hidden="true">&#128218;</div>
              <div>
                <div class="label">Total Books</div>
                <div class="value">{{ stats().total_books ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="stat-card stat-accent">
              <div class="icon" aria-hidden="true">&#9989;</div>
              <div>
                <div class="label">Available</div>
                <div class="value">{{ stats().available_books ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="stat-card stat-danger">
              <div class="icon" aria-hidden="true">&#128214;</div>
              <div>
                <div class="label">Borrowed</div>
                <div class="value">{{ stats().borrowed_books ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="stat-card">
              <div class="icon" aria-hidden="true">&#128100;</div>
              <div>
                <div class="label">Borrowers</div>
                <div class="value">{{ stats().borrowers ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="stat-card stat-warning">
              <div class="icon" aria-hidden="true">&#128229;</div>
              <div>
                <div class="label">Active Borrowed</div>
                <div class="value">{{ stats().active_loans ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="stat-card stat-danger">
              <div class="icon" aria-hidden="true">&#9888;</div>
              <div>
                <div class="label">Overdue</div>
                <div class="value">{{ stats().overdue_loans ?? 0 }}</div>
              </div>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <button type="button" class="stat-card stat-warning w-100 text-start border-0" (click)="openBorrowApprovalsModal()">
              <div class="icon" aria-hidden="true">&#128203;</div>
              <div>
                <div class="label">Pending Approvals</div>
                <div class="value">{{ stats().pending_approvals ?? 0 }}</div>
              </div>
            </button>
          </div>
        </div>

        <section class="admin-overview" data-overview aria-labelledby="overview-title">
          <div class="admin-overview-heading">
            <div>
              <h2 id="overview-title">Overview</h2>
            </div>
            <span class="admin-overview-period">Last 12 months</span>
          </div>

          <div class="admin-overview-grid">
            <article class="overview-panel overview-activity-panel">
              <div class="overview-panel-heading">
                <h3>Borrowing activity</h3>
                <span id="overview-activity-total">{{ activityTotalLabel() }}</span>
              </div>
              <div
                id="overview-activity"
                class="overview-activity-chart"
                role="img"
                aria-label="Borrowing activity for the last 12 months"
              >
                <app-overview-activity-chart [activity]="borrowingActivity()" />
              </div>
            </article>

            <article class="overview-panel overview-status-panel">
              <div class="overview-panel-heading">
                <h3>Current status</h3>
              </div>
              <app-overview-status-ring [status]="loanStatus()" />
            </article>

            <article class="overview-panel overview-category-trend-panel">
              <div class="overview-panel-heading">
                <h3>Categories borrowed over time</h3>
              </div>
              <div
                id="overview-category-trend"
                class="overview-category-trend-chart"
                role="img"
                aria-label="Book categories borrowed over the last 12 months"
              >
                <app-overview-category-trend-chart [trend]="categoryTrend()" />
              </div>
            </article>

            <article class="overview-panel overview-categories-panel">
              <div class="overview-panel-heading">
                <h3>Book categories</h3>
              </div>
              <app-overview-categories-ring [categories]="categoryBreakdown()" />
            </article>

            <article class="overview-panel overview-borrowers-panel">
              <div class="overview-panel-heading">
                <h3>Top 10 borrowers</h3>
                @if (topBorrowers().length > 0) {
                  <button
                    id="overview-borrowers-toggle"
                    class="overview-panel-link"
                    type="button"
                    (click)="showTopBorrowersModal.set(true)"
                  >
                    View all top 10 &rarr;
                  </button>
                }
              </div>
              <ol id="overview-borrowers-list" class="overview-borrowers-list">
                @if (topBorrowers().length === 0) {
                  <li class="overview-empty">No borrowing records yet.</li>
                } @else {
                  @for (borrower of topFiveBorrowers(); track borrower.id ?? $index) {
                    <li class="overview-borrower-row">
                      <span class="overview-borrower-rank">{{ rankLabel($index + 1) }}</span>
                      <span class="overview-borrower-name">
                        {{ borrower.name || '' }}
                        <span class="overview-borrower-barcode">{{ borrower.barcode || '' }}</span>
                      </span>
                      <span class="overview-borrower-count">{{ nonNegativeInt(borrower.borrowing_count) }}</span>
                    </li>
                  }
                }
              </ol>
            </article>

            <article class="overview-panel overview-genres-panel">
              <div class="overview-panel-heading">
                <h3>Top genres borrowed</h3>
              </div>
              <div
                id="overview-genres"
                class="overview-genres-chart"
                role="img"
                [attr.aria-label]="genresAriaLabel()"
              >
                @if (topGenres().length === 0) {
                  <div class="overview-empty">No genre activity recorded.</div>
                } @else {
                  @for (genre of topGenres(); track genre.name ?? $index) {
                    <div class="overview-genre-row">
                      <span class="overview-genre-rank">{{ rankLabel($index + 1) }}</span>
                      <span class="overview-genre-name">{{ genre.name }}</span>
                      <span class="overview-genre-count">{{ genre.count }}</span>
                    </div>
                  }
                }
              </div>
            </article>

            <article class="overview-panel overview-course-borrowers-panel">
              <div class="overview-panel-heading">
                <div>
                  <h3>Top 5 Course Borrowers</h3>
                  <p class="overview-panel-kicker">Distinct students with approved borrowing records</p>
                </div>
                <span>Live ranking</span>
              </div>
              <ol
                id="overview-course-borrowers-list"
                class="overview-course-borrowers-list"
                aria-label="Top 5 courses by distinct borrowers"
              >
                @if (topCourseBorrowers().length === 0) {
                  <li class="overview-empty">No course borrowing records yet.</li>
                } @else {
                  @for (course of topCourseBorrowers(); track course.course ?? $index) {
                    <li class="overview-course-borrower-row">
                      <span class="overview-course-borrower-rank">{{ rankLabel(course.rank || $index + 1) }}</span>
                      <div class="overview-course-borrower-details">
                        <span class="overview-course-borrower-name">{{ course.course || 'Unnamed course' }}</span>
                        <span class="overview-course-borrower-track">
                          <span class="overview-course-borrower-bar" [style.width.%]="courseBarWidth(course.borrower_count)"></span>
                        </span>
                      </div>
                      <span class="overview-course-borrower-count">
                        {{ nonNegativeInt(course.borrower_count) }} {{ nonNegativeInt(course.borrower_count) === 1 ? 'borrower' : 'borrowers' }}
                      </span>
                    </li>
                  }
                }
              </ol>
            </article>
          </div>

          <article class="overview-panel overview-recent-panel" id="overview-recent">
            <div class="overview-panel-heading">
              <h3>Recent activity</h3>
              <a class="overview-panel-link" routerLink="/staff/reports" [queryParams]="{ type: 'borrowed' }">
                View all &rarr;
              </a>
            </div>
            <div class="table-responsive">
              <table class="table overview-recent-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Borrower</th>
                    <th>Book</th>
                    <th>Quantity</th>
                    <th>Borrowed</th>
                    <th>Due</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody data-overview-recent-body>
                  @if (recentActivity().length === 0) {
                    <tr>
                      <td colspan="7" class="text-center text-muted">No recent activity.</td>
                    </tr>
                  } @else {
                    @for (row of recentActivity(); track row.transaction_code ?? $index) {
                      <tr>
                        <td><code>{{ row.transaction_code || '' }}</code></td>
                        <td>{{ row.borrower || '' }}</td>
                        <td>{{ row.title || '' }}</td>
                        <td>{{ row.quantity || 1 }}</td>
                        <td>{{ fmtDate(row.borrow_date) }}</td>
                        <td>{{ fmtDate(row.due_date) }}</td>
                        <td><span class="badge bg-secondary">{{ row.status || '' }}</span></td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </article>
        </section>

        @if (showTopBorrowersModal()) {
          <div
            class="modal fade show d-block"
            style="background: rgba(15, 23, 42, 0.5);"
            id="overview-borrowers-modal"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="overview-borrowers-modal-title"
          >
            <div class="modal-dialog modal-lg modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header">
                  <h5 class="modal-title" id="overview-borrowers-modal-title">Top 10 borrowers</h5>
                  <button type="button" class="btn-close" aria-label="Close" (click)="showTopBorrowersModal.set(false)"></button>
                </div>
                <div class="modal-body">
                  <ol
                    id="overview-borrowers-modal-list"
                    class="overview-borrowers-modal-list"
                    aria-label="Complete top 10 borrower ranking"
                  >
                    @for (borrower of topBorrowers(); track borrower.id ?? $index) {
                      <li class="overview-borrowers-modal-row">
                        <span class="overview-borrower-rank">{{ rankLabel($index + 1) }}</span>
                        <span class="overview-borrower-name">
                          {{ borrower.name || '' }}
                          <span class="overview-borrower-barcode">{{ borrower.barcode || '' }}</span>
                        </span>
                        <span class="overview-borrower-count">{{ nonNegativeInt(borrower.borrowing_count) }}</span>
                      </li>
                    }
                  </ol>
                </div>
              </div>
            </div>
          </div>
        }

        @if (showBorrowApprovalsModal()) {
          <div
            class="modal fade show d-block"
            style="background: rgba(15, 23, 42, 0.5);"
            id="approvalModal"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="approvalModalLabel"
          >
            <div class="modal-dialog modal-lg modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header text-white" style="background: var(--warning)">
                  <h5 class="modal-title" id="approvalModalLabel">&#128203; Pending Borrow Approvals</h5>
                  <button type="button" class="btn-close btn-close-white" aria-label="Close" (click)="showBorrowApprovalsModal.set(false)"></button>
                </div>
                <div class="modal-body" style="max-height: 70vh; overflow-y: auto">
                  <div id="approvalList">
                    @if (pendingApprovals().length === 0) {
                      <div class="text-center text-muted py-5">
                        <div style="font-size: 48px" aria-hidden="true">&#9989;</div>
                        <p class="mt-3 mb-0">No pending approval requests at this time.</p>
                      </div>
                    } @else {
                      @for (row of pendingApprovals(); track row.id) {
                        <div class="p-3 mb-3 rounded-3 text-white" style="background: rgb(31, 41, 55);">
                          <div class="d-flex gap-3 align-items-start flex-wrap">
                            <div class="rounded-2 overflow-hidden flex-shrink-0 d-flex align-items-center justify-content-center" style="width: 6rem; height: 6rem; background: linear-gradient(to bottom right, rgb(118, 36, 194), rgb(185, 128, 240));">
                              @if (mediaUrl(row.cover_file)) {
                                <img [src]="mediaUrl(row.cover_file)" alt="Book cover" style="width: 100%; height: 100%; object-fit: cover;" />
                              } @else {
                                <span class="fw-bold small">No Photo</span>
                              }
                            </div>
                            <div class="flex-grow-1" style="min-width: 0;">
                              <div class="d-flex align-items-center gap-2 mb-2">
                                <div class="rounded-circle overflow-hidden d-flex align-items-center justify-content-center fw-bold flex-shrink-0" style="width: 3rem; height: 3rem; background: rgba(255,255,255,0.14);">
                                  @if (mediaUrl(row.borrower_photo || row.photo || row.profile_photo)) {
                                    <img [src]="mediaUrl(row.borrower_photo || row.photo || row.profile_photo)" alt="Borrower profile photo" style="width: 100%; height: 100%; object-fit: cover;" />
                                  } @else {
                                    <span aria-hidden="true">{{ borrowerInitials(row.borrower) }}</span>
                                  }
                                </div>
                                <div style="min-width: 0;">
                                  <p class="fw-bold fs-5 mb-0 text-break">{{ row.borrower || 'Borrower' }}</p>
                                  <p class="small mb-0 text-light">{{ row.title || 'Book' }}</p>
                                  <p class="small mb-0 text-secondary">by {{ row.author || '—' }} | Barcode: {{ row.book_barcode || '—' }}</p>
                                </div>
                              </div>
                              <div class="small text-light opacity-75">
                                <div><strong>Student:</strong> {{ row.borrower || '—' }}</div>
                                <div><strong>Quantity:</strong> {{ row.book_count || 1 }} copy/copies</div>
                                <div><strong>ID:</strong> {{ row.id_barcode || '—' }}</div>
                                <div><strong>Due Date:</strong> {{ fmtDate(row.due_date) || '—' }}</div>
                                <div>Requested: {{ fmtDate(row.borrow_date) || '—' }}</div>
                              </div>
                            </div>
                          </div>
                          <div class="d-flex gap-2 mt-3">
                            <button type="button" class="btn btn-success btn-sm flex-fill" (click)="decideBorrow(row.id, 'approve')">Accept</button>
                            <button type="button" class="btn btn-danger btn-sm flex-fill" (click)="decideBorrow(row.id, 'reject')">Reject</button>
                          </div>
                        </div>
                      }
                    }
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-light" (click)="showBorrowApprovalsModal.set(false)">Close</button>
                </div>
              </div>
            </div>
          </div>
        }

        @if (showReturnApprovalsModal()) {
          <div
            class="modal fade show d-block"
            style="background: rgba(15, 23, 42, 0.5);"
            id="returnApprovalModal"
            tabindex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="returnApprovalModalLabel"
          >
            <div class="modal-dialog modal-lg modal-dialog-centered">
              <div class="modal-content">
                <div class="modal-header">
                  <h5 class="modal-title" id="returnApprovalModalLabel">Return Approvals</h5>
                  <button type="button" class="btn-close" aria-label="Close" (click)="showReturnApprovalsModal.set(false)"></button>
                </div>
                <div class="modal-body" style="max-height: 70vh; overflow-y: auto">
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <div>
                      <h5 class="mb-1">Returns awaiting verification</h5>
                      <p class="small text-muted mb-0">Confirm the physical book is at the desk before approving.</p>
                    </div>
                    <span id="return-approvals-modal-count" class="badge bg-warning text-dark">{{ returnApprovals().length }}</span>
                  </div>
                  <div id="returnApprovalList">
                    @if (returnApprovals().length === 0) {
                      <div class="text-center text-muted py-4">
                        <p class="mb-0">No return requests are waiting for verification.</p>
                      </div>
                    } @else {
                      @for (row of returnApprovals(); track returnKey(row)) {
                        <article class="border rounded-3 p-3 mb-3 bg-light">
                          <div class="d-flex justify-content-between gap-3 flex-wrap">
                            <div class="flex-grow-1" style="min-width: 14rem;">
                              <h4 class="h5 fw-bold mb-1">{{ row.borrower || 'Borrower' }}</h4>
                              <p class="fw-semibold text-secondary mb-1">{{ row.title || 'Book' }}</p>
                              <p class="small text-muted mb-2">Barcode: {{ row.book_barcode || '—' }}</p>
                              <p class="small mb-1"><strong>Due:</strong> {{ fmtDate(row.due_date) || '—' }}</p>
                              <p class="small mb-2"><strong>Requested:</strong> {{ row.requested_at || '—' }}</p>
                              <span class="badge bg-warning text-dark">
                                {{ (row.return_status || 'pending') === 'pending' ? 'Return Verification Pending' : row.return_status }}
                              </span>
                            </div>
                            <div class="d-flex align-items-center justify-content-center" style="min-width: 8rem;">
                              @if (mediaUrl(row.evidence_photo)) {
                                <img [src]="mediaUrl(row.evidence_photo)" alt="Return evidence photo" class="rounded-2" style="width: 8rem; height: 6rem; object-fit: cover;" />
                              } @else {
                                <span class="text-muted small">No photo supplied</span>
                              }
                            </div>
                          </div>
                          <div class="d-flex gap-2 mt-3 flex-wrap">
                            <input
                              type="text"
                              class="form-control form-control-sm flex-grow-1"
                              style="min-width: 12rem;"
                              maxlength="500"
                              placeholder="Reason required when rejecting"
                              [ngModel]="returnNotes[returnKey(row)] || ''"
                              (ngModelChange)="returnNotes[returnKey(row)] = $event"
                            />
                            <button type="button" class="btn btn-success btn-sm" (click)="decideReturn(row, 'approve')">Approve return</button>
                            <button type="button" class="btn btn-outline-danger btn-sm" (click)="decideReturn(row, 'reject')">Reject</button>
                          </div>
                        </article>
                      }
                    }
                  </div>
                </div>
                <div class="modal-footer">
                  <button type="button" class="btn btn-light" (click)="showReturnApprovalsModal.set(false)">Close</button>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </app-shell>
  `,
})
export class StaffDashboardComponent implements OnInit, OnDestroy {
  private readonly service = inject(StaffDashboardService);
  private readonly approvalsService = inject(StaffApprovalService);
  private readonly circulationService = inject(StaffCirculationService);

  private notificationRefreshId: ReturnType<typeof setInterval> | null = null;
  private dashboardRefreshId: ReturnType<typeof setInterval> | null = null;

  readonly stats = signal<StaffDashboardStats>({});
  readonly overview = signal<StaffDashboardOverview>({});
  readonly legacyRecent = signal<RecentActivityRow[]>([]);
  readonly pendingApprovals = signal<PendingBorrowApproval[]>([]);
  readonly returnApprovals = signal<PendingReturnApproval[]>([]);
  readonly errorMessage = signal('');
  readonly feedback = signal('');
  readonly feedbackIsError = signal(false);

  readonly showTopBorrowersModal = signal(false);
  readonly showBorrowApprovalsModal = signal(false);
  readonly showReturnApprovalsModal = signal(false);
  readonly returnNotes: Record<string, string> = {};

  readonly borrowingActivity = computed(() =>
    Array.isArray(this.overview().borrowing_activity) ? this.overview().borrowing_activity! : [],
  );

  readonly activityTotalLabel = computed(() => {
    const total = this.borrowingActivity()
      .slice(0, 12)
      .reduce((sum, row) => sum + this.nonNegativeInt(row.count), 0);
    return total ? `${total} total` : 'No activity';
  });

  readonly loanStatus = computed(() =>
    this.overview().loan_status && typeof this.overview().loan_status === 'object'
      ? this.overview().loan_status!
      : {},
  );

  readonly categoryTrend = computed(() =>
    this.overview().category_borrowing_activity && typeof this.overview().category_borrowing_activity === 'object'
      ? this.overview().category_borrowing_activity!
      : {},
  );

  readonly categoryBreakdown = computed(() =>
    Array.isArray(this.overview().category_breakdown) ? this.overview().category_breakdown! : [],
  );

  readonly topBorrowers = computed(() =>
    Array.isArray(this.overview().top_borrowers) ? this.overview().top_borrowers!.slice(0, 10) : [],
  );

  readonly topFiveBorrowers = computed(() => this.topBorrowers().slice(0, 5));

  readonly topGenres = computed(() =>
    (Array.isArray(this.overview().top_genres) ? this.overview().top_genres! : [])
      .slice(0, 5)
      .map((entry) => ({
        name: String(entry.name || 'Uncategorized'),
        count: this.nonNegativeInt(entry.count),
      }))
      .filter((entry) => entry.count > 0),
  );

  readonly genresAriaLabel = computed(() =>
    this.topGenres().length
      ? `Top genres borrowed: ${this.topGenres().map((row) => `${row.name} ${row.count}`).join(', ')}`
      : 'Top genres borrowed',
  );

  readonly topCourseBorrowers = computed(() =>
    Array.isArray(this.overview().top_course_borrowers)
      ? this.overview().top_course_borrowers!.slice(0, 5)
      : [],
  );

  readonly maxCourseCount = computed(() =>
    Math.max(1, ...this.topCourseBorrowers().map((row) => this.nonNegativeInt(row.borrower_count))),
  );

  readonly recentActivity = computed(() => {
    const fromOverview = this.overview().recent_activity;
    const rows = Array.isArray(fromOverview) ? fromOverview : this.legacyRecent();
    return rows.slice(0, 10);
  });

  ngOnInit(): void {
    void this.load();
    this.notificationRefreshId = setInterval(() => void this.refreshNotifications(), 5000);
    this.dashboardRefreshId = setInterval(() => void this.load(), 30000);
  }

  ngOnDestroy(): void {
    if (this.notificationRefreshId !== null) {
      clearInterval(this.notificationRefreshId);
      this.notificationRefreshId = null;
    }
    if (this.dashboardRefreshId !== null) {
      clearInterval(this.dashboardRefreshId);
      this.dashboardRefreshId = null;
    }
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as StaffDashboardPayload;
      this.stats.set(data.stats || {});
      this.overview.set(data.overview || {});
      this.legacyRecent.set(Array.isArray(data.recent) ? data.recent : []);
      this.pendingApprovals.set(Array.isArray(data.pending) ? data.pending : []);
      this.returnApprovals.set(Array.isArray(data.return_approvals) ? data.return_approvals : []);
      this.errorMessage.set('');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not load staff data.');
    }
  }

  async refreshNotifications(): Promise<void> {
    try {
      const response = await this.service.notifications();
      const rows = (response as { notifications?: PendingBorrowApproval[] }).notifications;
      if (Array.isArray(rows)) this.pendingApprovals.set(rows);
    } catch {
      // Best-effort polling
    }
    try {
      const response = await this.service.returnApprovals();
      const data = (response.data || {}) as { returns?: PendingReturnApproval[] };
      if (Array.isArray(data.returns)) this.returnApprovals.set(data.returns);
    } catch {
      // Best-effort polling
    }
  }

  openBorrowApprovalsModal(): void {
    this.showBorrowApprovalsModal.set(true);
  }

  openReturnApprovalsModal(): void {
    this.showReturnApprovalsModal.set(true);
  }

  async decideBorrow(borrowingId: number, action: 'approve' | 'reject'): Promise<void> {
    try {
      const response = await this.approvalsService.submit(action, borrowingId);
      this.feedbackIsError.set(false);
      this.feedback.set(response.message || 'Saved.');
      await this.load();
    } catch (error) {
      this.feedbackIsError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Could not save decision.');
    }
  }

  async decideReturn(row: PendingReturnApproval, action: 'approve' | 'reject'): Promise<void> {
    const note = String(this.returnNotes[this.returnKey(row)] || '').trim();
    if (action === 'reject' && !note) {
      this.feedbackIsError.set(true);
      this.feedback.set('Enter a reason before rejecting the return.');
      return;
    }
    try {
      const response = await this.circulationService.decideReturn(action, row.type, row.id, note);
      this.feedbackIsError.set(false);
      this.feedback.set(response.message || 'Return decision saved.');
      delete this.returnNotes[this.returnKey(row)];
      await this.load();
    } catch (error) {
      this.feedbackIsError.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Could not save return decision.');
    }
  }

  returnKey(row: PendingReturnApproval): string {
    return `${row.type}:${row.id}`;
  }

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value || '');
  }

  borrowerInitials(name?: string): string {
    return String(name || '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '--';
  }

  nonNegativeInt(value: unknown): number {
    const num = Number(value);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  }

  rankLabel(rank: number): string {
    return String(rank).padStart(2, '0');
  }

  courseBarWidth(count: unknown): number {
    return Math.round((this.nonNegativeInt(count) / this.maxCourseCount()) * 100);
  }

  fmtDate(value?: string): string {
    return value ? formatDate(value) : '';
  }
}
