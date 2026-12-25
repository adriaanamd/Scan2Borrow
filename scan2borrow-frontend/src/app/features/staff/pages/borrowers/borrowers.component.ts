import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { BorrowerSummary } from '../../models/staff.models';
import { BorrowerService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-borrowers-page',
  imports: [FormsModule, RouterLink, AppShellComponent],
  template: `
    <app-shell title="Borrowers">
      <div class="borrowers-page">
        <div class="page-head">
          <div><h2>Borrowers Directory</h2><p>Search students, teachers, and guest accounts.</p></div>
        </div>
        <form class="table-card mb-4" (ngSubmit)="search()">
          <div class="input-group">
            <input name="search" class="form-control" placeholder="Search by name or barcode..." [(ngModel)]="query" />
            <button type="submit" class="btn btn-primary">Search</button>
          </div>
        </form>
        <section class="table-card">
          @if (borrowers().length === 0) {
            <p class="text-muted mb-0">No borrowers found.</p>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead><tr><th>Name</th><th>Barcode</th><th>Role</th><th class="text-end">Action</th></tr></thead>
                <tbody>
                  @for (b of borrowers(); track b.id) {
                    <tr>
                      <td><strong>{{ b.full_name || b.name }}</strong></td>
                      <td><code>{{ b.barcode || '—' }}</code></td>
                      <td><span class="badge bg-light text-dark border text-capitalize">{{ b.role || 'member' }}</span></td>
                      <td class="text-end">
                        <a routerLink="/staff/borrower" [queryParams]="{ id: b.id }" class="btn btn-sm btn-outline-primary">View</a>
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
export class BorrowersComponent implements OnInit {
  private readonly service = inject(BorrowerService);
  query = '';
  readonly borrowers = signal<BorrowerSummary[]>([]);

  ngOnInit(): void {
    void this.search();
  }

  async search(): Promise<void> {
    try {
      const response = await this.service.search(this.query.trim());
      const data = (response.data || {}) as { borrowers?: BorrowerSummary[] };
      this.borrowers.set(Array.isArray(data.borrowers) ? data.borrowers : []);
    } catch {
      this.borrowers.set([]);
    }
  }
}
