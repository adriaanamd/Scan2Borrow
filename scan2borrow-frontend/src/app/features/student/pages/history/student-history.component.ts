import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso } from '../../../../core/utils/formatters';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StudentLoan } from '../../models/student.models';

@Component({
  selector: 'app-student-history-page',
  imports: [FormsModule, RouterLink, AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <div [class]="role() === 'teacher' ? 'teacher-history-page' : 'student-history-page'">
      <app-shell [title]="role() === 'teacher' ? 'Borrowing History' : 'My History'" [role]="role()">
        <div class="student-library-page">
          <div class="student-library-masthead">
            <div>
              <div class="student-library-eyebrow">{{ role() === 'teacher' ? 'Faculty records' : 'Student records' }}</div>
              <h2 class="mb-1">{{ role() === 'teacher' ? 'Borrowing History' : 'My History' }}</h2>
              <p class="text-muted mb-0">Review your past and current library loans and receipts.</p>
            </div>
          </div>

          <section class="table-card">
            <div class="catalog-toolbar-meta mb-3">
              <div class="input-group input-group-sm" style="max-width: 340px">
                <input
                  type="search"
                  class="form-control"
                  placeholder="Filter by title or transaction code..."
                  [ngModel]="filterQuery()"
                  (ngModelChange)="setFilterQuery($event)"
                />
              </div>
              <span class="small text-muted fw-semibold">
                {{ filteredLoans().length }} {{ filteredLoans().length === 1 ? 'record' : 'records' }}
              </span>
            </div>

            @if (error()) {
              <div class="alert alert-danger mb-0" role="alert">{{ error() }}</div>
            } @else if (filteredLoans().length === 0) {
              <app-empty-state
                icon="history"
                title="No matching history records"
                message="Your past and active borrowing records will appear here."
              />
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Transaction</th>
                      <th>Borrowed</th>
                      <th>Due</th>
                      <th>Status</th>
                      <th>Fine</th>
                      <th class="text-end">Receipt</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (loan of filteredLoans(); track loan.id) {
                      <tr>
                        <td><strong>{{ loan.title }}</strong></td>
                        <td><code>{{ loan.transaction_code || '—' }}</code></td>
                        <td>{{ fmtDate(loan.borrow_date) }}</td>
                        <td>{{ fmtDate(loan.due_date) }}</td>
                        <td><app-status-badge [status]="loan.status" /></td>
                        <td>{{ peso(loan.fine_amount || 0) }}</td>
                        <td class="text-end">
                          @if (loan.transaction_code) {
                            <a routerLink="/receipt" [queryParams]="{ code: loan.transaction_code }" class="btn btn-sm btn-outline-primary">
                              Receipt
                            </a>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        </div>
      </app-shell>
    </div>
  `,
})
export class StudentHistoryComponent implements OnInit {
  private readonly api = inject(ApiClient);

  readonly role = input<'student' | 'teacher'>('student');
  readonly loans = signal<StudentLoan[]>([]);
  readonly filterQuery = signal('');
  readonly error = signal('');

  readonly filteredLoans = computed(() => {
    const q = this.filterQuery().trim().toLowerCase();
    if (!q) return this.loans();
    return this.loans().filter(
      (loan) =>
        (loan.title || '').toLowerCase().includes(q) ||
        (loan.transaction_code || '').toLowerCase().includes(q) ||
        (loan.status || '').toLowerCase().includes(q),
    );
  });

  ngOnInit(): void {
    void this.load();
  }

  setFilterQuery(value: string): void {
    this.filterQuery.set(String(value ?? ''));
  }

  async load(): Promise<void> {
    this.error.set('');
    try {
      const response = await this.api.get<{ loans?: StudentLoan[]; history?: StudentLoan[] }>(
        `/scan2borrow/api/${this.role()}/history`,
        {},
      );
      const data = response.data ?? {};
      const list = data.loans ?? data.history ?? [];
      this.loans.set(Array.isArray(list) ? list : []);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to load history.');
    }
  }

  fmtDate = formatDate;
  peso = formatPeso;
}
