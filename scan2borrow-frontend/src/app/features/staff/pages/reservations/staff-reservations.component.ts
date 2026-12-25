import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StaffReservationService } from '../../services/staff-admin.services';

interface StaffHold {
  id: number;
  title?: string;
  borrower_name?: string;
  status?: string;
  queue_position?: number;
}

@Component({
  selector: 'app-staff-reservations-page',
  imports: [AppShellComponent, EmptyStateComponent, StatusBadgeComponent],
  template: `
    <app-shell title="Reservations">
      <div class="page-head">
        <div><h2>Reservation Queue</h2><p>Manage queued, offered, and claimed book holds.</p></div>
      </div>

      @if (feedback()) {
        <div class="alert alert-success" role="status">{{ feedback() }}</div>
      }

      <section class="table-card">
        @if (reservations().length === 0) {
          <app-empty-state icon="clock" title="No active reservations" message="Hold requests from borrowers will appear here in queue order." />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Pos</th><th>Title</th><th>Borrower</th><th>Status</th><th class="text-end">Action</th></tr></thead>
              <tbody>
                @for (item of reservations(); track item.id) {
                  <tr>
                    <td>{{ item.queue_position || '—' }}</td>
                    <td><strong>{{ item.title }}</strong></td>
                    <td>{{ item.borrower_name || '—' }}</td>
                    <td><app-status-badge [status]="item.status || 'Pending'" /></td>
                    <td class="text-end">
                      <button type="button" class="btn btn-sm btn-primary" (click)="fulfil(item.id)">Fulfil</button>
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
export class StaffReservationsComponent implements OnInit {
  private readonly service = inject(StaffReservationService);
  readonly reservations = signal<StaffHold[]>([]);
  readonly feedback = signal('');

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.list();
      const data = (response.data || {}) as { reservations?: StaffHold[]; holds?: StaffHold[] };
      this.reservations.set(data.reservations || data.holds || []);
    } catch {
      this.reservations.set([]);
    }
  }

  async fulfil(holdId: number): Promise<void> {
    const response = await this.service.fulfil(holdId);
    this.feedback.set(response.message || 'Hold fulfilled.');
    await this.load();
  }
}
