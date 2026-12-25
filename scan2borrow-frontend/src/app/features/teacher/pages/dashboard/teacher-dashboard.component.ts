import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso, statusClass } from '../../../../core/utils/formatters';
import { BarcodeComponent } from '../../../../shared/components/barcode/barcode.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { RenewalModalComponent } from '../../../../shared/components/renewal-modal/renewal-modal.component';
import { ReservationQueueComponent } from '../../../../shared/components/reservation-queue/reservation-queue.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { StudentLoan } from '../../../student/models/student.models';
import { TeacherBorrowModalComponent } from '../../components/teacher-borrow-modal.component';
import { TeacherUser } from '../../models/teacher.models';
import { TeacherDashboardService } from '../../services/teacher.services';

interface TeacherStats {
  active?: number;
  active_count?: number;
  overdue?: number;
  overdue_count?: number;
  fines?: number;
  fine_total?: number;
  on_time_rate?: number;
}

@Component({
  selector: 'app-teacher-dashboard-page',
  imports: [
    FormsModule,
    RouterLink,
    AppShellComponent,
    BarcodeComponent,
    EmptyStateComponent,
    RenewalModalComponent,
    ReservationQueueComponent,
    StatusBadgeComponent,
    TeacherBorrowModalComponent,
    UiIconComponent,
  ],
  template: `
    <div class="borrower-dashboard borrower-dashboard--teacher">
      <app-shell title="My Dashboard" role="teacher" [userLabel]="userName()">
        <div class="hero-card mb-4 borrower-dashboard__hero teacher-dashboard__hero">
          <div class="d-flex align-items-center flex-wrap gap-4">
            <div class="avatar-placeholder" aria-hidden="true">{{ initials() }}</div>
            <div class="flex-grow-1">
              <div class="text-muted borrower-dashboard__eyebrow">Faculty welcome</div>
              <h2 class="mb-1 borrower-dashboard__hero-title">{{ userName() }}</h2>
              <div class="text-muted">{{ userMeta() }}</div>
              <div class="d-flex gap-2 flex-wrap mt-3">
                <a routerLink="/teacher/borrow" class="btn btn-accent">Borrow Books</a>
                <button type="button" class="btn btn-light" (click)="returnOpen.set(true)">Return a Book</button>
              </div>
            </div>
            <div class="libcard">
              <div class="libcard-top"><span>Faculty Card</span><span>S2B</span></div>
              <app-barcode elementId="lib-barcode" [value]="user()?.barcode || ''" />
              <div class="libcard-id">{{ user()?.barcode || '' }}</div>
            </div>
          </div>
        </div>

        @if (feedback()) {
          <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
            {{ feedback() }}
          </div>
        }

        <div class="row g-3 mb-4 borrower-dashboard__stats">
          <div class="col-lg-3 col-6"><div class="stat-card"><div class="icon"><app-ui-icon name="books" size="sm" /></div><div><div class="label">Currently Borrowed</div><div class="value">{{ activeCount() }}</div></div></div></div>
          <div class="col-lg-3 col-6"><div class="stat-card stat-danger"><div class="icon"><app-ui-icon name="warning" size="sm" /></div><div><div class="label">Overdue</div><div class="value">{{ overdueCount() }}</div></div></div></div>
          <div class="col-lg-3 col-6"><div class="stat-card stat-warning"><div class="icon"><app-ui-icon name="key" size="sm" /></div><div><div class="label">Pending Fines</div><div class="value">{{ peso(fineTotal()) }}</div></div></div></div>
          <div class="col-lg-3 col-6"><div class="stat-card stat-success"><div class="icon"><app-ui-icon name="check" size="sm" /></div><div><div class="label">On-Time Rate</div><div class="value">{{ stats().on_time_rate ?? 100 }}%</div></div></div></div>
        </div>

        <section class="table-card mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3">
            <h3 class="h5 mb-0">Active Loans</h3>
            <a routerLink="/teacher/history" class="btn btn-sm btn-outline-primary">Borrowing History</a>
          </div>
          @if (activeLoans().length === 0) {
            <app-empty-state icon="books" title="No active faculty loans" message="Browse the faculty catalog to check out books." />
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Title</th><th>Due Date</th><th>Status</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  @for (loan of activeLoans(); track loan.id) {
                    <tr>
                      <td><strong>{{ loan.title }}</strong></td>
                      <td>{{ fmtDate(loan.due_date) }}</td>
                      <td><app-status-badge [status]="loan.status" /></td>
                      <td class="text-end"><button type="button" class="btn btn-sm btn-outline-primary" (click)="openRenewal(loan)">Renew</button></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <app-reservation-queue role="teacher" (changed)="load()" />
        <app-renewal-modal role="teacher" (changed)="load()" (failed)="showError($event)" />
        <app-teacher-borrow-modal (changed)="onBulkDone($event)" />

        @if (returnOpen()) {
          <div class="modal fade show d-block" style="background: rgba(16, 47, 82, 0.45)" role="dialog" aria-modal="true">
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <form (ngSubmit)="submitReturn()">
                  <div class="modal-header">
                    <h5 class="modal-title">Return a Book</h5>
                    <button type="button" class="btn-close" aria-label="Close" (click)="returnOpen.set(false)"></button>
                  </div>
                  <div class="modal-body">
                    <label class="form-label fw-semibold" for="t-return-input">Book Barcode or Transaction Code</label>
                    <input id="t-return-input" name="return_input" class="form-control" required [(ngModel)]="returnInput" />
                  </div>
                  <div class="modal-footer">
                    <button type="button" class="btn btn-light" (click)="returnOpen.set(false)">Cancel</button>
                    <button type="submit" class="btn btn-primary">Submit Return Request</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        }
      </app-shell>
    </div>
  `,
})
export class TeacherDashboardComponent implements OnInit {
  private readonly service = inject(TeacherDashboardService);
  private readonly renewalModal = viewChild(RenewalModalComponent);
  private readonly reservationQueue = viewChild(ReservationQueueComponent);

  readonly user = signal<TeacherUser | null>(null);
  readonly stats = signal<TeacherStats>({});
  readonly activeLoans = signal<StudentLoan[]>([]);
  readonly returnOpen = signal(false);
  readonly feedback = signal('');
  readonly errorState = signal(false);
  returnInput = '';

  readonly activeCount = computed(() => Number(this.stats().active ?? this.stats().active_count ?? 0));
  readonly overdueCount = computed(() => Number(this.stats().overdue ?? this.stats().overdue_count ?? 0));
  readonly fineTotal = computed(() => Number(this.stats().fines ?? this.stats().fine_total ?? 0));

  readonly userName = computed(() => {
    const u = this.user();
    return u?.name || u?.full_name || [u?.firstname, u?.lastname].filter(Boolean).join(' ') || 'Teacher';
  });
  readonly userMeta = computed(() => [this.user()?.department, this.user()?.position].filter(Boolean).join(' · '));
  readonly initials = computed(() =>
    this.userName().split(/\s+/).slice(0, 2).map((p) => p[0] || '').join('').toUpperCase() || 'T',
  );

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as {
        user?: TeacherUser;
        stats?: TeacherStats;
        current_loans?: StudentLoan[];
        active_loans?: StudentLoan[];
      };
      this.user.set(data.user || null);
      this.stats.set(data.stats || {});
      const loans = data.current_loans ?? data.active_loans ?? [];
      this.activeLoans.set(Array.isArray(loans) ? loans : []);
      await this.reservationQueue()?.load();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to load dashboard.');
    }
  }

  async submitReturn(): Promise<void> {
    try {
      const response = await this.service.returnBook(this.returnInput.trim());
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return submitted.');
      this.returnInput = '';
      this.returnOpen.set(false);
      await this.load();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to submit return.');
    }
  }

  onBulkDone(msg: string): void {
    this.errorState.set(false);
    this.feedback.set(msg);
    void this.load();
  }

  openRenewal(loan: StudentLoan): void {
    this.renewalModal()?.open(loan);
  }

  showError(msg: string): void {
    this.errorState.set(true);
    this.feedback.set(msg);
  }

  peso = formatPeso;
  fmtDate = formatDate;
  badge = statusClass;
}
