import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { statusClass } from '../../../../core/utils/formatters';
import { StudentLoan } from '../../../student/models/student.models';
import { BorrowerSummary } from '../../models/staff.models';
import { BorrowerService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-borrower-detail-page',
  imports: [AppShellComponent],
  template: `
    <app-shell title="Borrower Details">
      @if (feedback()) {
        <div class="alert alert-success" role="status">{{ feedback() }}</div>
      }
      @if (borrower(); as b) {
        <div class="hero-card mb-4 d-flex justify-content-between align-items-center flex-wrap gap-3">
          <div>
            <div class="text-uppercase small text-muted fw-bold">{{ b.role || 'Borrower' }}</div>
            <h2 class="mb-1">{{ b.full_name || b.name }}</h2>
            <div class="text-muted">{{ b.barcode }} · {{ b.email || '' }}</div>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-outline-primary" (click)="sendNotification('email')">Send Email</button>
            <button type="button" class="btn btn-outline-secondary" (click)="sendNotification('sms')">Send SMS</button>
          </div>
        </div>
        <section class="table-card">
          <h3 class="h5 mb-3">Loan History</h3>
          @if (loans().length === 0) {
            <p class="text-muted mb-0">No loans recorded.</p>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Title</th><th>Due Date</th><th>Status</th></tr></thead>
                <tbody>
                  @for (loan of loans(); track loan.id) {
                    <tr>
                      <td><strong>{{ loan.title }}</strong></td>
                      <td>{{ loan.due_date || '—' }}</td>
                      <td><span class="badge bg-{{ badge(loan.status) }}">{{ loan.status }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      } @else {
        <p class="text-muted">Loading borrower details...</p>
      }
    </app-shell>
  `,
})
export class BorrowerDetailComponent implements OnInit {
  private readonly service = inject(BorrowerService);
  private readonly route = inject(ActivatedRoute);

  readonly borrower = signal<BorrowerSummary | null>(null);
  readonly loans = signal<StudentLoan[]>([]);
  readonly feedback = signal('');

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) void this.load(id);
  }

  async load(id: string): Promise<void> {
    const response = await this.service.details(id);
    const data = (response.data || {}) as { borrower?: BorrowerSummary; loans?: StudentLoan[] };
    this.borrower.set(data.borrower || null);
    this.loans.set(Array.isArray(data.loans) ? data.loans : []);
  }

  async sendNotification(channel: string): Promise<void> {
    const b = this.borrower();
    if (!b) return;
    const response = await this.service.notify(b.id, channel);
    this.feedback.set(response.message || 'Notification sent.');
  }

  badge = statusClass;
}
