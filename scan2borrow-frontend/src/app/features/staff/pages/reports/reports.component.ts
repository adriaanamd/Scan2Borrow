import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { StaffReportService } from '../../services/staff-admin.services';

interface ReportRow {
  title?: string;
  borrower?: string;
  status?: string;
  due_date?: string;
}

@Component({
  selector: 'app-reports-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Reports">
      <div class="staff-reports-page">
        <div class="page-head">
          <div><h2>Library Reports</h2><p>Filter, inspect, print, and export circulation reports to CSV.</p></div>
          <a class="btn btn-outline-primary" [href]="exportUrl()">Export CSV</a>
        </div>

        <form class="soft-card mb-4" (ngSubmit)="load()">
          <div class="row g-2 align-items-end">
            <div class="col-md-3">
              <label class="form-label small fw-semibold" for="rpt-type">Report Type</label>
              <select id="rpt-type" name="type" class="form-select" [(ngModel)]="type">
                <option value="borrowed">Borrowed</option>
                <option value="returned">Returned</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>
            <div class="col-md-3"><label class="form-label small fw-semibold" for="rpt-from">From</label><input id="rpt-from" type="date" name="from" class="form-control" [(ngModel)]="from" /></div>
            <div class="col-md-3"><label class="form-label small fw-semibold" for="rpt-to">To</label><input id="rpt-to" type="date" name="to" class="form-control" [(ngModel)]="to" /></div>
            <div class="col-md-3"><button type="submit" class="btn btn-primary w-100">Generate Report</button></div>
          </div>
        </form>

        <section class="table-card">
          @if (rows().length === 0) {
            <p class="text-muted mb-0">No report rows matched the selected filters.</p>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Title</th><th>Borrower</th><th>Status</th><th>Due Date</th></tr></thead>
                <tbody>
                  @for (row of rows(); track $index) {
                    <tr>
                      <td><strong>{{ row.title || '—' }}</strong></td>
                      <td>{{ row.borrower || '—' }}</td>
                      <td>{{ row.status || '—' }}</td>
                      <td>{{ row.due_date || '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>
    </app-shell>
  `,
})
export class ReportsComponent implements OnInit {
  private readonly service = inject(StaffReportService);

  type = 'borrowed';
  from = '';
  to = '';
  category = '';
  readonly rows = signal<ReportRow[]>([]);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load({ type: this.type, from: this.from, to: this.to, category: this.category });
      const data = (response.data || {}) as { rows?: ReportRow[] };
      this.rows.set(Array.isArray(data.rows) ? data.rows : []);
    } catch {
      this.rows.set([]);
    }
  }

  exportUrl(): string {
    return this.service.exportUrl({ type: this.type, from: this.from, to: this.to, category: this.category });
  }
}
