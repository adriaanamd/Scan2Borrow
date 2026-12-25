import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { BookTitleSummary } from '../../../student/models/student.models';
import { GuestCatalogService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-browse-page',
  imports: [FormsModule, RouterLink, AppShellComponent],
  template: `
    <app-shell title="Browse Books" role="guest">
      <div class="page-head">
        <div><h2>Browse Books</h2><p>Explore available library titles for in-library reading or borrowing.</p></div>
        <a routerLink="/guest/borrow-request" class="btn btn-accent">Request Borrow</a>
      </div>

      <form class="table-card mb-4" (ngSubmit)="search()">
        <div class="input-group">
          <input name="search" class="form-control" placeholder="Search title or author..." [(ngModel)]="query" />
          <button type="submit" class="btn btn-primary">Search</button>
        </div>
      </form>

      <section class="table-card">
        @if (books().length === 0) {
          <p class="text-muted mb-0">No books found.</p>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Available</th></tr></thead>
              <tbody>
                @for (book of books(); track book.id) {
                  <tr>
                    <td><strong>{{ book.title }}</strong></td>
                    <td>{{ book.author || '—' }}</td>
                    <td>{{ book.category || '—' }}</td>
                    <td>{{ book.available_quantity ?? 0 }}</td>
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
export class GuestBrowseComponent implements OnInit {
  private readonly service = inject(GuestCatalogService);
  query = '';
  readonly books = signal<BookTitleSummary[]>([]);

  ngOnInit(): void {
    void this.search();
  }

  async search(): Promise<void> {
    try {
      const response = await this.service.browse({ search: this.query.trim() });
      const data = (response.data || {}) as { books?: BookTitleSummary[] };
      this.books.set(Array.isArray(data.books) ? data.books : []);
    } catch {
      this.books.set([]);
    }
  }
}
