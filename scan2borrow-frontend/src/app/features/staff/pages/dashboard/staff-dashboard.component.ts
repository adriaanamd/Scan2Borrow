import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate } from '../../../../core/utils/formatters';
import {
  OverviewActivityChartComponent,
  OverviewCategoriesRingComponent,
  OverviewCategoryTrendChartComponent,
  OverviewStatusRingComponent,
} from '../../components/admin-overview-charts.component';
import {
  RecentActivityRow,
  StaffDashboardOverview,
  StaffDashboardPayload,
  StaffDashboardStats,
} from '../../models/staff.models';
import { StaffDashboardService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-staff-dashboard-page',
  imports: [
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
        </div>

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
            <div class="stat-card stat-warning">
              <div class="icon" aria-hidden="true">&#128203;</div>
              <div>
                <div class="label">Pending Approvals</div>
                <div class="value">{{ stats().pending_approvals ?? 0 }}</div>
              </div>
            </div>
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
      </div>
    </app-shell>
  `,
})
export class StaffDashboardComponent implements OnInit {
  private readonly service = inject(StaffDashboardService);

  readonly stats = signal<StaffDashboardStats>({});
  readonly overview = signal<StaffDashboardOverview>({});
  readonly legacyRecent = signal<RecentActivityRow[]>([]);
  readonly errorMessage = signal('');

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
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as StaffDashboardPayload;
      this.stats.set(data.stats || {});
      this.overview.set(data.overview || {});
      this.legacyRecent.set(Array.isArray(data.recent) ? data.recent : []);
      this.errorMessage.set('');
    } catch (error) {
      this.errorMessage.set(error instanceof Error ? error.message : 'Could not load staff data.');
    }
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
