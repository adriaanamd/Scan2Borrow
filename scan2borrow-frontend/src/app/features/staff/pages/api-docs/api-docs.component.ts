import { Component } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';

interface ApiEndpointDoc {
  method: 'GET' | 'POST';
  path: string;
  description: string;
}

@Component({
  selector: 'app-api-docs-page',
  imports: [AppShellComponent],
  template: `
    <app-shell title="API Docs" role="admin" accessProfile="system_admin">
      <div class="api-docs-page">
        <div class="page-head">
          <div><h2>API Reference</h2><p>Canonical backend HTTP endpoints consumed by the Angular frontend.</p></div>
        </div>
        <section class="table-card">
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Method</th><th>Endpoint</th><th>Description</th></tr></thead>
              <tbody>
                @for (doc of endpoints; track doc.path + doc.method) {
                  <tr>
                    <td><span class="badge" [class.bg-primary]="doc.method === 'GET'" [class.bg-success]="doc.method === 'POST'">{{ doc.method }}</span></td>
                    <td><code>{{ doc.path }}</code></td>
                    <td>{{ doc.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </app-shell>
  `,
})
export class ApiDocsComponent {
  readonly endpoints: ApiEndpointDoc[] = [
    { method: 'GET', path: '/scan2borrow/api/auth/session', description: 'Return current authenticated identity and role.' },
    { method: 'POST', path: '/scan2borrow/api/auth/borrower/login', description: 'Authenticate student or teacher via ID barcode.' },
    { method: 'POST', path: '/scan2borrow/api/auth/staff/login', description: 'Authenticate admin or librarian staff account.' },
    { method: 'GET', path: '/scan2borrow/api/books', description: 'List and filter catalog titles.' },
    { method: 'GET', path: '/scan2borrow/api/book-copies', description: 'List physical copies for a catalog title.' },
    { method: 'GET', path: '/scan2borrow/api/staff/book-report', description: 'Return circulation metrics for a catalog title.' },
    { method: 'GET', path: '/scan2borrow/api/student/dashboard', description: 'Load student dashboard stats and active loans.' },
    { method: 'GET', path: '/scan2borrow/api/teacher/dashboard', description: 'Load teacher dashboard stats and active loans.' },
    { method: 'GET', path: '/scan2borrow/api/guest/dashboard', description: 'Load guest visitor dashboard summary.' },
    { method: 'GET', path: '/scan2borrow/api/staff/reports', description: 'Generate circulation report rows.' },
    { method: 'GET', path: '/scan2borrow/api/staff/reports/export', description: 'Export circulation report as CSV.' },
    { method: 'GET', path: '/scan2borrow/api/admin/staff', description: 'List staff accounts and access profiles.' },
    { method: 'GET', path: '/scan2borrow/api/admin/profile-change-requests', description: 'List borrower profile change requests.' },
  ];
}
