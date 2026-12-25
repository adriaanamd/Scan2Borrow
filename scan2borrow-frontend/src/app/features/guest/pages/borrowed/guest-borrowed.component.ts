import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, statusClass } from '../../../../core/utils/formatters';
import { GuestLoan } from '../../models/guest.models';
import { GuestBorrowedService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-borrowed-page',
  imports: [RouterLink, AppShellComponent],
  template: `
    <app-shell title="Borrowed Books" role="guest">
      <div class="page-head">
        <div><h2>Borrowed Books</h2><p>Active loans checked out under your guest account.</p></div>
        <a routerLink="/guest/return-book" class="btn btn-primary">Request Return</a>
      </div>

      <section class="table-card">
        @if (loans().length === 0) {
          <p class="text-muted mb-0">You have no borrowed books right now.</p>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Title</th><th>Due Date</th><th>Status</th><th class="text-end">Receipt</th></tr></thead>
              <tbody>
                @for (loan of loans(); track loan.id) {
                  <tr>
                    <td><strong>{{ loan.title }}</strong></td>
                    <td>{{ fmtDate(loan.due_date) }}</td>
                    <td><span class="badge bg-{{ badge(loan.status) }}">{{ loan.status }}</span></td>
                    <td class="text-end"><a routerLink="/guest/receipt" [queryParams]="{ id: loan.id }" class="btn btn-sm btn-outline-primary">View</a></td>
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
export class GuestBorrowedComponent implements OnInit {
  private readonly service = inject(GuestBorrowedService);
  readonly loans = signal<GuestLoan[]>([]);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { loans?: GuestLoan[]; borrowed?: GuestLoan[] };
      this.loans.set(data.loans || data.borrowed || []);
    } catch {
      this.loans.set([]);
    }
  }

  fmtDate = formatDate;
  badge = statusClass;
}
