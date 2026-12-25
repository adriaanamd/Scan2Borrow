import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { ChartDatum, OverviewChartComponent } from '../../components/overview-chart.component';
import { StaffDashboardStats } from '../../models/staff.models';
import { StaffDashboardService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-staff-dashboard-page',
  imports: [RouterLink, AppShellComponent, EmptyStateComponent, OverviewChartComponent, UiIconComponent],
  template: `
    <app-shell title="Dashboard">
      <div class="page-head">
        <div><h2>Library Overview</h2><p>Daily circulation, inventory health, and pending approvals.</p></div>
        <div class="d-flex gap-2 flex-wrap">
          <a routerLink="/staff/circulation" class="btn btn-accent">Open Circulation</a>
          <a routerLink="/staff/books" class="btn btn-primary">Manage Inventory</a>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-3 col-6"><a routerLink="/staff/books" class="stat-card"><div class="icon"><app-ui-icon name="books" size="sm" /></div><div><div class="label">Catalog Titles</div><div class="value">{{ stats().total_titles || 0 }}</div></div></a></div>
        <div class="col-lg-3 col-6"><a routerLink="/staff/books" class="stat-card stat-accent"><div class="icon"><app-ui-icon name="pass" size="sm" /></div><div><div class="label">Physical Copies</div><div class="value">{{ stats().total_copies || 0 }}</div></div></a></div>
        <div class="col-lg-3 col-6"><a routerLink="/staff/circulation" class="stat-card stat-warning"><div class="icon"><app-ui-icon name="circulation" size="sm" /></div><div><div class="label">Active Loans</div><div class="value">{{ stats().active_loans || 0 }}</div></div></a></div>
        <div class="col-lg-3 col-6"><a routerLink="/staff/overdue" class="stat-card stat-danger"><div class="icon"><app-ui-icon name="warning" size="sm" /></div><div><div class="label">Overdue</div><div class="value">{{ stats().overdue_loans || 0 }}</div></div></a></div>
      </div>

      <div class="row g-4">
        <div class="col-lg-8">
          <section class="soft-card">
            <h3 class="h5 mb-3">Circulation Activity</h3>
            @if (chart().length === 0) {
              <app-empty-state icon="report" title="No activity yet" message="Daily circulation metrics will appear here as loans are recorded." />
            } @else {
              <app-overview-chart [series]="chart()" />
            }
          </section>
        </div>
        <div class="col-lg-4">
          <section class="soft-card">
            <h3 class="h5 mb-3">Pending Queues</h3>
            <div class="list-group list-group-flush">
              <a routerLink="/staff/reservations" class="list-group-item list-group-item-action px-0 d-flex justify-content-between">
                <span>Reservations</span><span class="badge bg-primary">{{ stats().pending_approvals || 0 }}</span>
              </a>
              <a routerLink="/staff/renewals" class="list-group-item list-group-item-action px-0 d-flex justify-content-between">
                <span>Renewals</span><span class="badge bg-warning text-dark">{{ stats().pending_returns || 0 }}</span>
              </a>
              <a routerLink="/staff/guest-requests" class="list-group-item list-group-item-action px-0 d-flex justify-content-between">
                <span>Guest Requests</span><span class="badge bg-secondary">{{ stats().pending_guests || 0 }}</span>
              </a>
            </div>
          </section>
        </div>
      </div>
    </app-shell>
  `,
})
export class StaffDashboardComponent implements OnInit {
  private readonly service = inject(StaffDashboardService);
  readonly stats = signal<StaffDashboardStats>({});
  readonly chart = signal<ChartDatum[]>([]);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { stats?: StaffDashboardStats; chart?: ChartDatum[] };
      this.stats.set(data.stats || {});
      this.chart.set(Array.isArray(data.chart) ? data.chart : []);
    } catch {
      // handled gracefully
    }
  }
}
