import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { StaffNotificationService } from '../../services/staff-admin.services';

interface StaffNotificationItem {
  id: number;
  type: string;
  title?: string;
  message?: string;
}

@Component({
  selector: 'app-notify-page',
  imports: [AppShellComponent],
  template: `
    <app-shell title="Notifications">
      <div class="page-head">
        <div><h2>Staff Notifications</h2><p>Pending approvals, return submissions, and borrower alerts.</p></div>
      </div>

      <section class="table-card">
        @if (items().length === 0) {
          <p class="text-muted mb-0">No pending notifications.</p>
        } @else {
          <ul class="list-group list-group-flush">
            @for (item of items(); track item.id) {
              <li class="list-group-item px-0 d-flex justify-content-between align-items-center">
                <div>
                  <strong>{{ item.title || 'Notification' }}</strong>
                  <div class="small text-muted">{{ item.message || '' }}</div>
                </div>
                <button type="button" class="btn btn-sm btn-outline-primary" (click)="markViewed(item.id, item.type)">
                  Mark viewed
                </button>
              </li>
            }
          </ul>
        }
      </section>
    </app-shell>
  `,
})
export class NotifyComponent implements OnInit {
  private readonly service = inject(StaffNotificationService);
  readonly items = signal<StaffNotificationItem[]>([]);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { notifications?: StaffNotificationItem[] };
      this.items.set(Array.isArray(data.notifications) ? data.notifications : []);
    } catch {
      this.items.set([]);
    }
  }

  async markViewed(id: number, type: string): Promise<void> {
    await this.service.markViewed(id, type);
    await this.load();
  }
}
