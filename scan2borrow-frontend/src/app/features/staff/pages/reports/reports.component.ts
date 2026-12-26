import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate } from '../../../../core/utils/formatters';
import { StaffReportData } from '../../models/staff.models';
import { StaffReportService } from '../../services/staff-admin.services';

@Component({
  selector: 'app-reports-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Reports">
      <div class="staff-reports-page">
        <div class="page-head">
          <div>
            <h2>Library Reports</h2>
            <p>Generate, print, and export library reports.</p>
          </div>
          <div class="d-flex gap-2 flex-wrap">
            <button type="button" class="btn btn-outline-secondary" (click)="printReport()">Print Report</button>
            <a id="export-report-link" class="btn btn-accent" [href]="exportUrl()">&#11015; Export CSV</a>
          </div>
        </div>

        <div class="table-card mb-4">
          <form class="row g-2 align-items-end" (ngSubmit)="applyFilters()">
            <div class="col-md-3">
              <label class="form-label" for="rpt-type">Report Type</label>
              <select id="rpt-type" name="type" class="form-select" [(ngModel)]="type" (ngModelChange)="applyFilters()">
                <option value="borrowed">Borrowed Books</option>
                <option value="returned">Returned Books</option>
                <option value="overdue">Overdue Books</option>
                <option value="inventory">Inventory Status</option>
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label" for="staff-report-category-filter">Category</label>
              <select
                id="staff-report-category-filter"
                name="category"
                class="form-select"
                [(ngModel)]="category"
                (ngModelChange)="applyFilters()"
              >
                <option value="">All Categories</option>
                @for (cat of categories(); track cat) {
                  <option [value]="cat">{{ cat }}</option>
                }
              </select>
            </div>
            <div class="col-md-2">
              <label class="form-label" for="rpt-from">From</label>
              <input id="rpt-from" type="date" name="from" class="form-control" [(ngModel)]="from" />
            </div>
            <div class="col-md-2">
              <label class="form-label" for="rpt-to">To</label>
              <input id="rpt-to" type="date" name="to" class="form-control" [(ngModel)]="to" />
            </div>
            <div class="col-md-2">
              <button type="submit" class="btn btn-primary w-100">Filter</button>
            </div>
          </form>
        </div>

        <section
          id="staff-report-document"
          class="report-document"
          [attr.data-report-ready]="reportReady() ? 'true' : 'false'"
          aria-live="polite"
        >
          <header class="report-document-header">
            <div>
              <div class="report-document-brand">&#128218; SCAN2BORROW</div>
              <p class="report-document-kicker">Automated library report</p>
              <h2 id="staff-report-title">{{ reportLabel() }}</h2>
            </div>
            <div class="report-document-badge">OFFICIAL REPORT</div>
          </header>

          <dl class="report-document-meta">
            <div>
              <dt>Period</dt>
              <dd id="staff-report-period">{{ periodLabel() }}</dd>
            </div>
            <div>
              <dt>Category</dt>
              <dd id="staff-report-category">{{ category || 'All Categories' }}</dd>
            </div>
            <div>
              <dt>Total records</dt>
              <dd id="staff-report-count">{{ allRows().length }} record{{ allRows().length === 1 ? '' : 's' }}</dd>
            </div>
            <div>
              <dt>Generated</dt>
              <dd id="staff-report-generated">{{ generatedAt() || 'Waiting for report data' }}</dd>
            </div>
          </dl>

          <div class="table-card report-table-card">
            <div class="report-table-heading">
              <h5 class="mb-0">Report results</h5>
              <span class="text-muted small" id="staff-report-status">{{ statusMessage() }}</span>
            </div>
            <div class="table-responsive">
              <table id="staff-report-table" class="table table-hover mb-0">
                <thead>
                  <tr>
                    @for (header of headers(); track header) {
                      <th scope="col">{{ header }}</th>
                    }
                    @if (headers().length === 0) {
                      <th scope="col">Report data</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @if (visibleRows().length === 0) {
                    <tr>
                      <td [attr.colspan]="headers().length || 1" class="text-center text-muted">
                        No records.
                      </td>
                    </tr>
                  } @else {
                    @for (values of visibleRows(); track $index) {
                      <tr>
                        @for (header of headers(); track $index) {
                          <td>{{ cellValue(values, $index) }}</td>
                        }
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>
          </div>

          @if (allRows().length > 0) {
            <div id="staff-report-pagination" class="report-pagination" aria-label="Report pagination">
              <span id="staff-report-range" aria-live="polite">{{ rangeLabel() }}</span>
              <div class="report-pagination__controls">
                <button
                  id="staff-report-previous"
                  type="button"
                  class="btn btn-outline-secondary"
                  aria-label="Previous report page"
                  [disabled]="currentPage() <= 1"
                  (click)="goToPage(currentPage() - 1)"
                >
                  Previous
                </button>
                <button
                  id="staff-report-next"
                  type="button"
                  class="btn btn-outline-secondary"
                  aria-label="Next report page"
                  [disabled]="currentPage() >= pageCount()"
                  (click)="goToPage(currentPage() + 1)"
                >
                  Next
                </button>
              </div>
            </div>
          }

          <footer class="report-document-footer">
            Scan2Borrow &mdash; Automated Library Borrowing &amp; Return System
          </footer>
        </section>
      </div>
    </app-shell>
  `,
})
export class ReportsComponent implements OnInit {
  private readonly service = inject(StaffReportService);
  private readonly route = inject(ActivatedRoute);

  readonly pageSize = 10;

  type = 'borrowed';
  from = '';
  to = '';
  category = '';

  readonly reportLabel = signal('Borrowed Books');
  readonly headers = signal<string[]>([]);
  readonly allRows = signal<Array<Array<string | number | null | undefined>>>([]);
  readonly categories = signal<string[]>([]);
  readonly currentPage = signal(1);
  readonly generatedAt = signal('');
  readonly statusMessage = signal('Loading report data...');
  readonly reportReady = signal(false);

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.allRows().length / this.pageSize)));

  readonly visibleRows = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.allRows().slice(start, start + this.pageSize);
  });

  readonly rangeLabel = computed(() => {
    const total = this.allRows().length;
    if (!total) return '0–0 of 0';
    const start = (this.currentPage() - 1) * this.pageSize + 1;
    const end = Math.min(this.currentPage() * this.pageSize, total);
    return `${start}–${end} of ${total}`;
  });

  readonly periodLabel = computed(() => {
    if (this.from && this.to) return `${formatDate(this.from)} — ${formatDate(this.to)}`;
    if (this.from) return `From ${formatDate(this.from)}`;
    if (this.to) return `Through ${formatDate(this.to)}`;
    return 'All available dates';
  });

  ngOnInit(): void {
    const params = this.route.snapshot?.queryParamMap;
    if (params) {
      this.type = params.get('type') || 'borrowed';
      this.from = params.get('from') || '';
      this.to = params.get('to') || '';
      this.category = params.get('category') || '';
    }
    void this.load();
  }

  applyFilters(): void {
    this.currentPage.set(1);
    void this.load();
  }

  goToPage(target: number): void {
    this.currentPage.set(Math.min(Math.max(1, target), this.pageCount()));
  }

  async load(): Promise<void> {
    this.reportReady.set(false);
    this.statusMessage.set('Loading report data...');
    try {
      const response = await this.service.load({
        type: this.type,
        from: this.from,
        to: this.to,
        category: this.category,
      });
      const data = (response.data || {}) as { report?: StaffReportData; categories?: string[] };
      const report = data.report || {};
      const headers = Array.isArray(report.headers) ? report.headers.map(String) : [];
      const rows = Array.isArray(report.data) ? report.data : [];

      this.reportLabel.set(report.label || 'Library Report');
      this.headers.set(headers);
      this.allRows.set(rows);
      this.categories.set(Array.isArray(data.categories) ? data.categories.filter((c) => typeof c === 'string' && c.trim() !== '') : []);
      this.currentPage.set(1);
      this.generatedAt.set(new Date().toLocaleString());
      this.statusMessage.set(rows.length ? `${rows.length} records loaded` : 'No records found');
      this.reportReady.set(true);
    } catch (error) {
      this.headers.set([]);
      this.allRows.set([]);
      this.reportReady.set(false);
      this.statusMessage.set(error instanceof Error ? error.message : 'Unable to load report data.');
    }
  }

  cellValue(row: Array<string | number | null | undefined>, index: number): string {
    const value = Array.isArray(row) ? row[index] : undefined;
    if (value !== undefined && value !== null) return String(value);
    const header = (this.headers()[index] || '').toLowerCase();
    return header === 'quantity' ? '1' : '';
  }

  exportUrl(): string {
    return this.service.exportUrl({
      type: this.type,
      from: this.from,
      to: this.to,
      category: this.category,
    });
  }

  printReport(): void {
    globalThis.print?.();
  }
}
