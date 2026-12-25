import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { ReservationService } from '../../../../core/services/reservation.service';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { LoadingStateComponent } from '../../../../shared/components/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { UiIconComponent } from '../../../../shared/components/ui-icon/ui-icon.component';
import { BookTitleSummary } from '../../models/student.models';
import { StudentSearchService } from '../../services/student.services';

@Component({
  selector: 'app-student-search-page',
  imports: [FormsModule, AppShellComponent, EmptyStateComponent, LoadingStateComponent, StatusBadgeComponent, UiIconComponent],
  template: `
    <div [class]="isTeacher() ? 'teacher-search-page' : 'student-search-page'">
      <app-shell [title]="isTeacher() ? 'Borrow Books' : 'Search Books'" [role]="role()">
        <div class="student-library-page">
          <div class="student-library-masthead student-search-masthead">
            <div>
              <div class="student-library-eyebrow">{{ isTeacher() ? 'Faculty library' : 'Student library' }}</div>
              <h2 class="mb-1">Book Catalog</h2>
              <p class="text-muted mb-0">
                {{ isTeacher() ? 'Search and borrow available books for your classes.' : 'Search and discover available books.' }}
              </p>
            </div>
            <div class="student-search-masthead__mark" aria-hidden="true">S2B</div>
          </div>

          @if (feedback()) {
            <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
              {{ feedback() }}
            </div>
          }

          <div class="student-search-catalog-controls mb-4">
            <button type="button" id="show-all-books" class="btn btn-primary" (click)="showAllBooks()">
              Show all books
            </button>
          </div>

          <section id="recommendation-panel" class="student-library-panel student-search-recommendations mb-4">
            <div class="student-library-panel__header student-search-recommendations__header">
              <div>
                <div class="student-library-eyebrow">Recommended</div>
                <h3 class="mb-1">Recommended books</h3>
                <p class="text-muted small mb-0" id="recommendation-supporting-copy">
                  {{ recommendationCopy() }}
                </p>
              </div>
            </div>
            <div id="book-recommendations" class="row g-3 mt-1">
              @if (recommendations().length === 0) {
                <p class="text-muted small mb-0 px-2">No recommendations available yet.</p>
              } @else {
                @for (rec of recommendations(); track rec.id) {
                  <div class="col-md-4 col-lg-3">
                    <article class="card h-100 p-3">
                      <h4 class="h6 mb-1">{{ rec.title }}</h4>
                      <div class="small text-muted mb-2">{{ rec.author || 'Unknown author' }}</div>
                      <span class="badge bg-success-subtle text-success border align-self-start">
                        {{ rec.available_quantity ?? 0 }} available
                      </span>
                    </article>
                  </div>
                }
              }
            </div>
          </section>

          <div class="student-library-panel student-search-filters mb-4">
            <form id="searchForm" (ngSubmit)="runSearch(true)">
              <div class="mb-3">
                <div class="input-group input-group-lg">
                  <span class="input-group-text student-search-query-icon">
                    <app-ui-icon name="search" size="sm" />
                  </span>
                  <input
                    type="text"
                    name="search"
                    id="search"
                    class="form-control"
                    placeholder="Search by title, author, or keyword..."
                    [(ngModel)]="query"
                  />
                  <button type="submit" class="btn btn-primary fw-semibold">Search</button>
                </div>
              </div>
              <div class="student-search-filters__grid">
                <div class="student-search-filter-field">
                  <label class="form-label small fw-semibold" for="filter-category">Category</label>
                  <select id="filter-category" name="category_name" class="form-select form-select-sm" [(ngModel)]="category" (change)="runSearch(false)">
                    <option value="">All Categories</option>
                    @for (cat of categories(); track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>
                <div class="student-search-filter-field">
                  <label class="form-label small fw-semibold" for="filter-status">Availability</label>
                  <select id="filter-status" name="status" class="form-select form-select-sm" [(ngModel)]="status" (change)="runSearch(false)">
                    <option value="">All Status</option>
                    <option value="Available">Available</option>
                    <option value="Borrowed">Borrowed</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div class="student-search-filter-field">
                  <label class="form-label small fw-semibold" for="filter-floor">Floor</label>
                  <select id="filter-floor" name="floor" class="form-select form-select-sm" [(ngModel)]="floor" (change)="runSearch(false)">
                    <option value="">All Floors</option>
                    @for (f of floors(); track f) {
                      <option [value]="f">{{ f }}</option>
                    }
                  </select>
                </div>
              </div>
            </form>
          </div>

          <section class="table-card" id="all-books-panel">
            <div class="catalog-toolbar-meta mb-3">
              <span class="small text-muted fw-semibold" data-result-count="true">
                Showing {{ books().length }} {{ books().length === 1 ? 'title' : 'titles' }}
              </span>
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary"
                data-clear-filters="true"
                (click)="showAllBooks()"
              >
                Clear filters
              </button>
            </div>
            @if (loading()) {
              <app-loading-state message="Searching catalog..." />
            } @else if (books().length === 0) {
              <app-empty-state
                icon="search"
                title="No matching books"
                message="Try broadening your search term or clearing the active filters."
              />
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle mb-0">
                  <thead>
                    <tr><th>Title</th><th>Author</th><th>Category</th><th>Availability</th><th class="text-end">Action</th></tr>
                  </thead>
                  <tbody>
                    @for (book of books(); track book.id) {
                      <tr>
                        <td><strong>{{ book.title }}</strong></td>
                        <td>{{ book.author || '—' }}</td>
                        <td>{{ book.category || '—' }}</td>
                        <td>
                          <app-status-badge [status]="(book.available_quantity ?? 0) > 0 ? 'Available' : 'Queued'" />
                          <span class="small text-muted ms-1">{{ book.available_quantity ?? 0 }} / {{ book.quantity ?? 0 }}</span>
                        </td>
                        <td class="text-end">
                          @if ((book.available_quantity ?? 0) > 0) {
                            <button type="button" class="btn btn-sm btn-accent" (click)="borrow(book)">Borrow</button>
                          } @else {
                            <button type="button" class="btn btn-sm btn-outline-primary" (click)="joinHold(book.id)">Join Hold</button>
                          }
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
    </div>
  `,
})
export class StudentSearchComponent implements OnInit {
  private readonly searchService = inject(StudentSearchService);
  private readonly reservationService = inject(ReservationService);

  readonly role = input<'student' | 'teacher'>('student');
  readonly isTeacher = () => this.role() === 'teacher';

  query = '';
  category = '';
  status = '';
  floor = '';

  readonly books = signal<BookTitleSummary[]>([]);
  readonly recommendations = signal<BookTitleSummary[]>([]);
  readonly categories = signal<string[]>([]);
  readonly floors = signal<string[]>([]);
  readonly recommendationCopy = signal('Newly added available books.');
  readonly loading = signal(false);
  readonly feedback = signal('');
  readonly errorState = signal(false);

  ngOnInit(): void {
    void this.loadRecommendations();
    void this.runSearch(false);
  }

  async loadRecommendations(): Promise<void> {
    try {
      const response = await this.searchService.recommendations();
      const data = (response.data || {}) as { books?: BookTitleSummary[]; supporting_copy?: string };
      this.recommendations.set(Array.isArray(data.books) ? data.books : []);
      if (data.supporting_copy) this.recommendationCopy.set(data.supporting_copy);
    } catch {
      this.recommendations.set([]);
    }
  }

  async runSearch(trackDeliberate: boolean): Promise<void> {
    this.loading.set(true);
    try {
      const trimmed = this.query.trim();
      if (trackDeliberate && trimmed) {
        this.searchService.trackSearch(trimmed).catch(() => {});
      }
      const response = await this.searchService.search({
        search: trimmed,
        category_name: this.category,
        status: this.status,
        floor: this.floor,
      });
      const data = (response.data || {}) as {
        books?: BookTitleSummary[];
        categories?: string[];
        floors?: string[];
      };
      this.books.set(Array.isArray(data.books) ? data.books : []);
      if (Array.isArray(data.categories)) this.categories.set(data.categories);
      if (Array.isArray(data.floors)) this.floors.set(data.floors);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to load books.');
    } finally {
      this.loading.set(false);
    }
  }

  showAllBooks(): void {
    this.query = '';
    this.category = '';
    this.status = '';
    this.floor = '';
    void this.runSearch(false);
  }

  async borrow(book: BookTitleSummary): Promise<void> {
    try {
      const response = await this.searchService.borrow(book.barcode || String(book.id));
      this.errorState.set(false);
      this.feedback.set(response.message || `Borrow request submitted for ${book.title}.`);
      await this.runSearch(false);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to borrow book.');
    }
  }

  async joinHold(titleId: number): Promise<void> {
    try {
      const response = await this.reservationService.join(this.role(), titleId);
      this.errorState.set(false);
      this.feedback.set(response.message || 'You have joined the hold queue.');
    } catch (error) {
      this.showError(error instanceof Error ? error.message : 'Unable to join hold queue.');
    }
  }

  private showError(message: string): void {
    this.errorState.set(true);
    this.feedback.set(message);
  }
}
