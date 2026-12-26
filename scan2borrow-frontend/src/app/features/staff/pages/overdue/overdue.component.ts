import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso } from '../../../../core/utils/formatters';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { OverdueLoanRow } from '../../models/staff.models';
import { StaffOverdueService } from '../../services/staff-admin.services';

@Component({
  selector: 'app-overdue-page',
  imports: [RouterLink, AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Overdue Books">
      <div class="page-head">
        <div>
          <h2>Overdue Books</h2>
          <p>Borrowed books past their due date. Fines update automatically each day.</p>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger" role="alert">{{ errorMessage() }}</div>
      }

      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="stat-card stat-danger">
            <div class="icon" aria-hidden="true">&#9888;</div>
            <div>
              <div class="label">Overdue Borrowed Books</div>
              <div class="value">{{ totalOverdueBooks() }}</div>
            </div>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="stat-card stat-warning">
            <div class="icon" aria-hidden="true">&#128176;</div>
            <div>
              <div class="label">Total Fines</div>
              <div class="value">{{ peso(totalFine()) }}</div>
            </div>
          </div>
        </div>
      </div>

      <section class="table-card">
        @if (rows().length === 0) {
          <app-empty-state icon="check" title="No overdue books" message="All active loans are currently within their due dates." />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Borrower</th>
                  <th>Book</th>
                  <th>Quantity</th>
                  <th>Due Date</th>
                  <th>Days Late</th>
                  <th>Fine</th>
                  <th>Status</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (row of rows(); track row.id) {
                  <tr class="row-overdue">
                    <td>
                      <strong>{{ row.borrower || row.borrower_name || '—' }}</strong>
                      @if (row.id_barcode) {
                        <div class="text-muted small">{{ row.id_barcode }}</div>
                      }
                    </td>
                    <td>{{ row.title || '—' }}</td>
                    <td>{{ row.quantity || 1 }}</td>
                    <td>{{ fmtDate(row.due_date) }}</td>
                    <td><span class="badge bg-danger">{{ row.days_late || 0 }} day(s)</span></td>
                    <td class="text-danger fw-semibold">{{ peso(row.fine_amount || 0) }}</td>
                    <td><app-status-badge status="Overdue" /></td>
                    <td class="text-end">
                      @if (row.user_id) {
                        <a routerLink="/staff/notify" [queryParams]="{ id: row.user_id }" class="btn btn-warning btn-sm">
                          Email Reminder
                        </a>
                      } @else {
                        <span class="text-muted small">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </app-shell>
  `,
})
export class OverdueComponent implements OnInit {
  private readonly service = inject(StaffOverdueService);
  readonly rows = signal<OverdueLoanRow[]>([]);
  readonly totalFine = signal(0);
  readonly errorMessage = signal('');

  readonly totalOverdueBooks = computed(() =>
    this.rows().reduce((sum, row) => sum + (Number(row.quantity) || 1), 0),
  );

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as {
        overdue?: OverdueLoanRow[];
        loans?: OverdueLoanRow[];
        total_fine?: number;
      };
      const list = Array.isArray(data.overdue)
        ? data.overdue
        : Array.isArray(data.loans)
          ? data.loans
          : [];
      this.rows.set(list);
      const computedFine = list.reduce((sum, row) => sum + (Number(row.fine_amount) || 0), 0);
      this.totalFine.set(data.total_fine !== undefined ? Number(data.total_fine) || 0 : computedFine);
      this.errorMessage.set('');
    } catch (error) {
      this.rows.set([]);
      this.totalFine.set(0);
      this.errorMessage.set(error instanceof Error ? error.message : 'Unable to load overdue books.');
    }
  }

  fmtDate(value?: string): string {
    return value ? formatDate(value) : '—';
  }

  peso(value: number | string): string {
    return formatPeso(Number(value) || 0);
  }
}
