import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StaffGuestRequestService } from '../../services/staff-admin.services';

interface GuestRequestRow {
  id: number;
  visitor_name?: string;
  title?: string;
  status?: string;
}

@Component({
  selector: 'app-guest-requests-page',
  imports: [AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Guest Requests">
      <div class="guest-requests-page">
        <div class="page-head">
          <div><h2>Guest Borrow Requests</h2><p>Review and approve visitor borrowing and return submissions.</p></div>
        </div>
        @if (feedback()) {
          <div class="alert alert-info" role="status">{{ feedback() }}</div>
        }
        <section class="table-card">
          @if (requests().length === 0) {
            <app-empty-state icon="request" title="No pending guest requests" message="New visitor borrow and return requests will appear here." />
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Visitor</th><th>Book</th><th>Status</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  @for (req of requests(); track req.id) {
                    <tr>
                      <td><strong>{{ req.visitor_name || 'Guest' }}</strong></td>
                      <td>{{ req.title || '—' }}</td>
                      <td><app-status-badge [status]="req.status || 'Pending'" /></td>
                      <td class="text-end">
                        <button type="button" class="btn btn-sm btn-success me-1" (click)="review(req.id, 'approve')">Approve</button>
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="review(req.id, 'reject')">Reject</button>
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
  `,
})
export class GuestRequestsComponent implements OnInit {
  private readonly service = inject(StaffGuestRequestService);
  readonly requests = signal<GuestRequestRow[]>([]);
  readonly feedback = signal('');

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { requests?: GuestRequestRow[] };
      this.requests.set(Array.isArray(data.requests) ? data.requests : []);
    } catch {
      this.requests.set([]);
    }
  }

  async review(id: number, action: string, notes = ''): Promise<void> {
    const response = await this.service.review(id, action, notes);
    this.feedback.set(response.message || `Request ${action}d.`);
    await this.load();
  }
}
