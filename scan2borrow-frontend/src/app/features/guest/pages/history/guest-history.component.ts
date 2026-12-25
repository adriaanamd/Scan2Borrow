import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate, formatPeso, statusClass } from '../../../../core/utils/formatters';
import { GuestLoan } from '../../models/guest.models';
import { GuestHistoryService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-history-page',
  imports: [AppShellComponent],
  template: `
    <app-shell title="Borrowing History" role="guest">
      <div class="page-head">
        <div><h2>Borrowing History</h2><p>Completed and active visitor borrowing transactions.</p></div>
      </div>

      <section class="table-card">
        @if (history().length === 0) {
          <p class="text-muted mb-0">No borrowing history yet.</p>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Title</th><th>Borrowed</th><th>Due</th><th>Status</th><th>Fine</th></tr></thead>
              <tbody>
                @for (item of history(); track item.id) {
                  <tr>
                    <td><strong>{{ item.title }}</strong></td>
                    <td>{{ fmtDate(item.borrow_date) }}</td>
                    <td>{{ fmtDate(item.due_date) }}</td>
                    <td><span class="badge bg-{{ badge(item.status) }}">{{ item.status }}</span></td>
                    <td>{{ peso(item.fine_amount || 0) }}</td>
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
export class GuestHistoryComponent implements OnInit {
  private readonly service = inject(GuestHistoryService);
  readonly history = signal<GuestLoan[]>([]);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { history?: GuestLoan[]; loans?: GuestLoan[] };
      this.history.set(data.history || data.loans || []);
    } catch {
      this.history.set([]);
    }
  }

  fmtDate = formatDate;
  peso = formatPeso;
  badge = statusClass;
}
