import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiClient } from '../../../../core/api/api-client';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { formatDate } from '../../../../core/utils/formatters';

interface CopyAuditEvent {
  id: number;
  event_type: string;
  barcode?: string;
  actor?: string;
  notes?: string;
  occurred_at?: string;
}

@Component({
  selector: 'app-copy-history-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Copy History">
      <div class="copy-history-page">
        <div class="page-head">
          <div><h2>Copy Audit Trail</h2><p>Look up the complete lifecycle history of any physical copy barcode.</p></div>
        </div>
        <form class="table-card mb-4" (ngSubmit)="lookup()">
          <div class="input-group">
            <input name="barcode" class="form-control" placeholder="Scan or enter copy barcode..." required [(ngModel)]="barcode" />
            <button type="submit" class="btn btn-primary">Search</button>
          </div>
        </form>
        <section class="table-card">
          @if (events().length === 0) {
            <p class="text-muted mb-0">No audit events loaded.</p>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Event</th><th>Barcode</th><th>Date</th><th>Notes</th></tr></thead>
                <tbody>
                  @for (ev of events(); track ev.id) {
                    <tr>
                      <td><span class="badge bg-light text-dark border">{{ ev.event_type }}</span></td>
                      <td><code>{{ ev.barcode || barcode }}</code></td>
                      <td>{{ fmtDate(ev.occurred_at) }}</td>
                      <td>{{ ev.notes || '—' }}</td>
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
export class CopyHistoryComponent {
  private readonly api = inject(ApiClient);
  barcode = '';
  readonly events = signal<CopyAuditEvent[]>([]);

  async lookup(): Promise<void> {
    try {
      const response = await this.api.get<{ events?: CopyAuditEvent[]; history?: CopyAuditEvent[] }>(
        '/scan2borrow/api/staff/copy-history',
        { barcode: this.barcode.trim() },
      );
      const data = response.data ?? {};
      this.events.set(data.events || data.history || []);
    } catch {
      this.events.set([]);
    }
  }

  fmtDate = formatDate;
}
