import { Component, computed, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso, statusClass } from '../../../../core/utils/formatters';
import { resolveMediaUrl } from '../../../../core/utils/media';
import { BarcodeComponent } from '../../../../shared/components/barcode/barcode.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { RenewalModalComponent } from '../../../../shared/components/renewal-modal/renewal-modal.component';
import { ReservationQueueComponent } from '../../../../shared/components/reservation-queue/reservation-queue.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { StudentLoan, StudentUser } from '../../models/student.models';
import { StudentDashboardService } from '../../services/student.services';

interface DashboardStats {
  active?: number;
  active_count?: number;
  overdue?: number;
  overdue_count?: number;
  fines?: number;
  fine_total?: number;
  on_time_rate?: number;
}

@Component({
  selector: 'app-student-dashboard-page',
  imports: [
    FormsModule,
    RouterLink,
    AppShellComponent,
    BarcodeComponent,
    EmptyStateComponent,
    RenewalModalComponent,
    ReservationQueueComponent,
    StatusBadgeComponent,
    UiIconComponent,
  ],
  template: `
    <div class="borrower-dashboard borrower-dashboard--student">
      <app-shell title="My Dashboard" role="student" [userLabel]="userName()">
        <div class="hero-card mb-4 borrower-dashboard__hero student-dashboard__hero">
          <div class="d-flex align-items-center flex-wrap gap-4 student-dashboard__identity">
            <div class="avatar-placeholder" id="borrower-avatar" aria-hidden="true">
              @if (avatarUrl()) {
                <img [src]="avatarUrl()" [alt]="userName()" class="w-100 h-100 object-fit-cover rounded-circle" />
              } @else {
                <span>{{ initials() }}</span>
              }
            </div>
            <div class="flex-grow-1">
              <div class="text-muted borrower-dashboard__eyebrow">Welcome back</div>
              <h2 class="mb-1 borrower-dashboard__hero-title" id="borrower-name">{{ userName() }}</h2>
              <div class="text-muted" id="borrower-meta">{{ userMeta() }}</div>
              <div class="d-flex gap-2 flex-wrap mt-3">
                <button type="button" class="btn btn-accent d-inline-flex align-items-center gap-1" (click)="borrowOpen.set(true)">
                  <app-ui-icon name="borrow" size="sm" /><span>Borrow a Book</span>
                </button>
                <button type="button" class="btn btn-light d-inline-flex align-items-center gap-1" (click)="returnOpen.set(true)">
                  <app-ui-icon name="return" size="sm" /><span>Return a Book</span>
                </button>
                <a routerLink="/student/search" class="btn hero-secondary-btn d-inline-flex align-items-center gap-1">
                  <app-ui-icon name="search" size="sm" /><span>Browse Catalog</span>
                </a>
              </div>
            </div>
            <div class="libcard student-dashboard__library-card">
              <div class="libcard-top"><span>Library Card</span><span>S2B</span></div>
              <app-barcode elementId="lib-barcode" [value]="user()?.barcode || ''" />
              <div class="libcard-id" id="borrower-barcode">{{ user()?.barcode || '' }}</div>
            </div>
          </div>
        </div>

        @if (feedback()) {
          <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
            {{ feedback() }}
          </div>
        }

        <div class="row g-3 mb-4 borrower-dashboard__stats">
          <div class="col-lg-3 col-6">
            <div class="stat-card student-dashboard__stat">
              <div class="icon"><app-ui-icon name="books" size="sm" /></div>
              <div><div class="label">Currently Borrowed</div><div class="value" id="active-count">{{ activeCount() }}</div></div>
            </div>
          </div>
          <div class="col-lg-3 col-6">
            <div class="stat-card stat-danger student-dashboard__stat">
              <div class="icon"><app-ui-icon name="warning" size="sm" /></div>
              <div><div class="label">Overdue</div><div class="value" id="overdue-count">{{ overdueCount() }}</div></div>
            </div>
          </div>
          <div class="col-lg-3 col-6">
            <div class="stat-card stat-warning student-dashboard__stat">
              <div class="icon"><app-ui-icon name="key" size="sm" /></div>
              <div><div class="label">Pending Fines</div><div class="value" id="fine-total">{{ peso(fineTotal()) }}</div></div>
            </div>
          </div>
          <div class="col-lg-3 col-6">
            <div class="stat-card stat-success student-dashboard__stat">
              <div class="icon"><app-ui-icon name="check" size="sm" /></div>
              <div><div class="label">On-Time Rate</div><div class="value" id="on-time-rate">{{ stats().on_time_rate ?? 100 }}%</div></div>
            </div>
          </div>
        </div>

        <section class="table-card mb-4">
          <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h3 class="h5 mb-0">Active Loans</h3>
            <a routerLink="/student/history" class="btn btn-sm btn-outline-primary">View History</a>
          </div>
          @if (activeLoans().length === 0) {
            <app-empty-state
              icon="books"
              title="No active loans"
              message="Search the catalog or scan a book barcode to start borrowing."
            />
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead>
                  <tr><th>Title</th><th>Due Date</th><th>Status</th><th class="text-end">Action</th></tr>
                </thead>
                <tbody>
                  @for (loan of activeLoans(); track loan.id) {
                    <tr>
                      <td>
                        <strong>{{ loan.title }}</strong>
                        @if (loan.transaction_code) {
                          <div class="small text-muted">{{ loan.transaction_code }}</div>
                        }
                      </td>
                      <td>{{ fmtDate(loan.due_date) }}</td>
                      <td><app-status-badge [status]="loan.status" /></td>
                      <td class="text-end">
                        <button type="button" class="btn btn-sm btn-outline-primary" (click)="openRenewal(loan)">Renew</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        <app-reservation-queue role="student" (changed)="load()" />

        @if (borrowOpen()) {
          <div class="modal fade show d-block" style="background: rgba(16, 47, 82, 0.45)" role="dialog" aria-modal="true">
            <div class="modal-dialog modal-dialog-centered">
              <div class="modal-content">
                <form (ngSubmit)="submitBorrow()">
                  <div class="modal-header">
                    <h5 class="modal-title">Borrow a Book</h5>
                    <button type="button" class="btn-close" aria-label="Close" (click)="borrowOpen.set(false)"></button>
                  </div>
                  <div class="modal-body">
                    <label class="form-label fw-semibold" for="borrow-barcode">Book Barcode</label>
                    <input id="borrow-barcode" name="book_barcode" class="form-control mb-3" placeholder="Scan or enter book barcode" required [(ngModel)]="borrowBarcode" />
                    <label class="form-label fw-semibold" for="borrow-due">Preferred Due Date (optional)</label>
                    <input id="borrow-due" type="date" name="due_date" class="form-control" [(ngModel)]="borrowDueDate" />
                  </div>
                  <div class="modal-footer">
                    <button type="button" class="btn btn-light" (click)="borrowOpen.set(false)">Cancel</button>
                    <button type="submit" class="btn btn-accent">Submit Borrow Request</button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        }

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
                    <label class="form-label fw-semibold" for="return-input">Book Barcode or Transaction Code</label>
                    <input id="return-input" name="return_input" class="form-control" placeholder="Scan barcode or enter TXN code" required [(ngModel)]="returnInput" />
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

        <app-renewal-modal role="student" (changed)="load()" (failed)="showError($event)" />
      </app-shell>
    </div>
  `,
})
export class StudentDashboardComponent implements OnInit {
  private readonly service = inject(StudentDashboardService);
  private readonly renewalModal = viewChild(RenewalModalComponent);
  private readonly reservationQueue = viewChild(ReservationQueueComponent);

  readonly user = signal<StudentUser | null>(null);
  readonly stats = signal<DashboardStats>({});
  readonly activeLoans = signal<StudentLoan[]>([]);
  readonly borrowOpen = signal(false);
  readonly returnOpen = signal(false);
  readonly feedback = signal('');
  readonly errorState = signal(false);

  borrowBarcode = '';
  borrowDueDate = '';
  returnInput = '';

  readonly activeCount = computed(() => Number(this.stats().active ?? this.stats().active_count ?? 0));
  readonly overdueCount = computed(() => Number(this.stats().overdue ?? this.stats().overdue_count ?? 0));
  readonly fineTotal = computed(() => Number(this.stats().fines ?? this.stats().fine_total ?? 0));

  readonly userName = computed(() => {
    const u = this.user();
    return u?.name || u?.full_name || [u?.firstname, u?.lastname].filter(Boolean).join(' ') || 'Student';
  });

  readonly userMeta = computed(() => {
    const u = this.user();
    return [u?.course, u?.year_level ? `Year ${u.year_level}` : ''].filter(Boolean).join(' · ');
  });

  readonly avatarUrl = computed(() => resolveMediaUrl(this.user()?.photo || this.user()?.photo_path));
  readonly initials = computed(() =>
    this.userName()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0] || '')
      .join('')
      .toUpperCase() || 'S',
  );

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as {
        user?: StudentUser;
        stats?: DashboardStats;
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

  async submitBorrow(): Promise<void> {
    try {
      const response = await this.service.borrow(this.borrowBarcode.trim(), this.borrowDueDate);
      this.errorState.set(false);
      this.feedback.set(response.message || 'Borrow request submitted.');
      this.borrowBarcode = '';
      this.borrowDueDate = '';
      this.borrowOpen.set(false);
      await this.load();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to borrow book.');
    }
  }

  async submitReturn(): Promise<void> {
    try {
      const response = await this.service.returnBook(this.returnInput.trim());
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return submitted for review.');
      this.returnInput = '';
      this.returnOpen.set(false);
      await this.load();
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to submit return.');
    }
  }

  openRenewal(loan: StudentLoan): void {
    this.renewalModal()?.open(loan);
  }

  showError(message: string): void {
    this.errorState.set(true);
    this.feedback.set(message);
  }

  peso = formatPeso;
  fmtDate = formatDate;
  badge = statusClass;
}
