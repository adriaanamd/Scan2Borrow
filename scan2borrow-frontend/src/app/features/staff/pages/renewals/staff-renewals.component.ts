import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StaffRenewalService } from '../../services/staff-admin.services';

interface StaffRenewal {
  id: number;
  title?: string;
  borrower_name?: string;
  reason?: string;
  status?: string;
}

@Component({
  selector: 'app-staff-renewals-page',
  imports: [AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Renewals">
      <div class="page-head">
        <div><h2>Renewal Requests</h2><p>Approve or reject borrower requests to extend loan due dates.</p></div>
      </div>

      @if (feedback()) {
        <div class="alert alert-info" role="status">{{ feedback() }}</div>
      }

      <section class="table-card">
        @if (renewals().length === 0) {
          <app-empty-state icon="check" title="All renewals reviewed" message="No renewal requests are waiting for staff decision." />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Title</th><th>Borrower</th><th>Reason</th><th>Status</th><th class="text-end">Action</th></tr></thead>
              <tbody>
                @for (item of renewals(); track item.id) {
                  <tr>
                    <td><strong>{{ item.title }}</strong></td>
                    <td>{{ item.borrower_name || '—' }}</td>
                    <td>{{ item.reason || '—' }}</td>
                    <td><app-status-badge [status]="item.status || 'Pending'" /></td>
                    <td class="text-end">
                      <button type="button" class="btn btn-sm btn-success me-1" (click)="decide(item.id, 'approve')">Approve</button>
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="decide(item.id, 'reject')">Reject</button>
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
export class StaffRenewalsComponent implements OnInit {
  private readonly service = inject(StaffRenewalService);
  readonly renewals = signal<StaffRenewal[]>([]);
  readonly feedback = signal('');

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.list();
      const data = (response.data || {}) as { renewals?: StaffRenewal[] };
      this.renewals.set(Array.isArray(data.renewals) ? data.renewals : []);
    } catch {
      this.renewals.set([]);
    }
  }

  async decide(renewalId: number, action: string, note = ''): Promise<void> {
    const response = await this.service.decide(renewalId, action, note);
    this.feedback.set(response.message || `Renewal ${action}d.`);
    await this.load();
  }
}
