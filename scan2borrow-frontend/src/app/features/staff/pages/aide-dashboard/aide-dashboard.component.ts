import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { StaffDashboardStats } from '../../models/staff.models';
import { StaffDashboardService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-aide-dashboard-page',
  imports: [RouterLink, AppShellComponent, UiIconComponent],
  template: `
    <app-shell title="Library Aide Desk" role="admin" accessProfile="library_aide">
      <div class="aide-dashboard">
        <div class="page-head">
          <div><h2>Library Aide Desk</h2><p>Quick operational access to circulation, borrowers, inventory, and notifications.</p></div>
        </div>
        <div class="row g-3 mb-4">
          <div class="col-md-4"><a routerLink="/staff/circulation" class="stat-card"><div class="icon"><app-ui-icon name="circulation" size="sm" /></div><div><div class="label">Active Loans</div><div class="value">{{ stats().active_loans || 0 }}</div></div></a></div>
          <div class="col-md-4"><a routerLink="/staff/notify" class="stat-card stat-warning"><div class="icon"><app-ui-icon name="bell" size="sm" /></div><div><div class="label">Pending Approvals</div><div class="value">{{ stats().pending_approvals || 0 }}</div></div></a></div>
          <div class="col-md-4"><a routerLink="/staff/overdue" class="stat-card stat-danger"><div class="icon"><app-ui-icon name="warning" size="sm" /></div><div><div class="label">Overdue</div><div class="value">{{ stats().overdue_loans || 0 }}</div></div></a></div>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/staff/circulation" class="btn btn-accent">Circulation Desk</a>
          <a routerLink="/staff/students" class="btn btn-primary">Borrowers</a>
          <a routerLink="/staff/books" class="btn btn-outline-primary">Inventory</a>
          <a routerLink="/staff/notify" class="btn btn-outline-secondary">Notifications</a>
        </div>
      </div>
    </app-shell>
  `,
})
export class AideDashboardComponent implements OnInit {
  private readonly service = inject(StaffDashboardService);
  readonly stats = signal<StaffDashboardStats>({});

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { stats?: StaffDashboardStats };
      this.stats.set(data.stats || {});
    } catch {
      // handled gracefully
    }
  }
}
