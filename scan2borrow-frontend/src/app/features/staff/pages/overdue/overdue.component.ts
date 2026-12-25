import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso } from '../../../../core/utils/formatters';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StaffOverdueService } from '../../services/staff-admin.services';

interface OverdueLoanRow {
  id: number;
  borrower_name?: string;
  title?: string;
  due_date?: string;
  fine_amount?: number;
}

@Component({
  selector: 'app-overdue-page',
  imports: [AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Overdue">
      <div class="page-head">
        <div><h2>Overdue Loans</h2><p>Track past-due books and accrued library fines.</p></div>
      </div>

      <section class="table-card">
        @if (rows().length === 0) {
          <app-empty-state icon="check" title="No overdue loans" message="All active loans are currently within their due dates." />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Borrower</th><th>Title</th><th>Due Date</th><th>Status</th><th>Fine</th></tr></thead>
              <tbody>
                @for (row of rows(); track row.id) {
                  <tr class="row-overdue">
                    <td><strong>{{ row.borrower_name || '—' }}</strong></td>
                    <td>{{ row.title || '—' }}</td>
                    <td>{{ fmtDate(row.due_date) }}</td>
                    <td><app-status-badge status="Overdue" /></td>
                    <td class="text-danger fw-semibold">{{ peso(row.fine_amount || 0) }}</td>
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

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { overdue?: OverdueLoanRow[]; loans?: OverdueLoanRow[] };
      this.rows.set(data.overdue || data.loans || []);
    } catch {
      this.rows.set([]);
    }
  }

  fmtDate = formatDate;
  peso = formatPeso;
}
