import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { GuestVisitor } from '../../models/guest.models';
import { GuestDashboardService } from '../../services/guest.services';

interface GuestStats {
  active_count?: number;
  pending_count?: number;
  history_count?: number;
}

@Component({
  selector: 'app-guest-dashboard-page',
  imports: [RouterLink, AppShellComponent, UiIconComponent],
  template: `
    <app-shell title="My Dashboard" role="guest" [userLabel]="visitorName()">
      <div class="hero-card mb-4">
        <div class="d-flex align-items-center justify-content-between flex-wrap gap-3">
          <div>
            <div class="text-muted small text-uppercase fw-bold">Visitor account</div>
            <h2 class="mb-1">{{ visitorName() }}</h2>
            <div class="text-muted">{{ visitor()?.purpose || 'Library Visitor' }}</div>
            <div class="d-flex flex-wrap gap-2 mt-3">
              <a routerLink="/guest/browse" class="btn btn-accent">Browse Books</a>
              <a routerLink="/guest/borrow-request" class="btn btn-primary">Request Borrow</a>
              <a routerLink="/guest/return-book" class="btn btn-light">Request Return</a>
            </div>
          </div>
          <div class="libcard">
            <div class="libcard-top"><span>Guest Pass</span><span>S2B</span></div>
            <div class="libcard-id">{{ visitor()?.id_barcode || '' }}</div>
          </div>
        </div>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-md-4"><div class="stat-card"><div class="icon"><app-ui-icon name="books" size="sm" /></div><div><div class="label">Borrowed Books</div><div class="value">{{ stats().active_count || 0 }}</div></div></div></div>
        <div class="col-md-4"><div class="stat-card stat-warning"><div class="icon"><app-ui-icon name="clock" size="sm" /></div><div><div class="label">Pending Requests</div><div class="value">{{ stats().pending_count || 0 }}</div></div></div></div>
        <div class="col-md-4"><div class="stat-card stat-success"><div class="icon"><app-ui-icon name="history" size="sm" /></div><div><div class="label">Past Visits / Loans</div><div class="value">{{ stats().history_count || 0 }}</div></div></div></div>
      </div>
    </app-shell>
  `,
})
export class GuestDashboardComponent implements OnInit {
  private readonly service = inject(GuestDashboardService);

  readonly visitor = signal<GuestVisitor | null>(null);
  readonly stats = signal<GuestStats>({});

  readonly visitorName = computed(() => {
    const v = this.visitor();
    return v?.full_name || [v?.firstname, v?.lastname].filter(Boolean).join(' ') || 'Guest';
  });

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { visitor?: GuestVisitor; user?: GuestVisitor; stats?: GuestStats };
      this.visitor.set(data.visitor || data.user || null);
      this.stats.set(data.stats || {});
    } catch {
      // Handled gracefully.
    }
  }
}
