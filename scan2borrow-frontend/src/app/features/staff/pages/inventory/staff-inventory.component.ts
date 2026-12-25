import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { BookTitleSummary } from '../../../student/models/student.models';
import { BookDrawerComponent } from '../../components/book-drawer.component';
import { CopyPanelComponent } from '../../components/copy-panel.component';
import { BookCopy } from '../../models/staff.models';
import { InventoryService } from '../../services/staff-operations.services';

@Component({
  selector: 'app-staff-inventory-page',
  imports: [
    FormsModule,
    AppShellComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    BookDrawerComponent,
    CopyPanelComponent,
  ],
  template: `
    <app-shell title="Book Inventory">
      <div class="page-head">
        <div><h2>Book Inventory</h2><p>Manage catalog titles, quantities, and individual barcoded copies.</p></div>
        <button type="button" class="btn btn-primary" (click)="showAddForm.set(!showAddForm())">
          {{ showAddForm() ? 'Close Form' : 'Add New Book' }}
        </button>
      </div>

      @if (feedback()) {
        <div class="alert alert-info" role="status">{{ feedback() }}</div>
      }

      @if (showAddForm()) {
        <form class="soft-card mb-4" (ngSubmit)="createTitle()">
          <h3 class="h6 mb-3">Create Catalog Title</h3>
          <div class="row g-2">
            <div class="col-md-4"><input name="title" class="form-control" placeholder="Title" required [(ngModel)]="newTitle.title" /></div>
            <div class="col-md-3"><input name="author" class="form-control" placeholder="Author" [(ngModel)]="newTitle.author" /></div>
            <div class="col-md-3"><input name="category" class="form-control" placeholder="Category" [(ngModel)]="newTitle.category" /></div>
            <div class="col-md-2"><input name="quantity" type="number" min="1" class="form-control" [(ngModel)]="newTitle.quantity" /></div>
          </div>
          <button type="submit" class="btn btn-accent mt-3">Save Title</button>
        </form>
      }

      <section class="table-card mb-4">
        <div class="catalog-toolbar-meta mb-3">
          <div class="input-group input-group-sm" style="max-width: 340px">
            <input
              type="search"
              class="form-control"
              placeholder="Filter titles, authors, or categories..."
              [ngModel]="filter()"
              (ngModelChange)="setFilter($event)"
            />
          </div>
          <span class="small text-muted fw-semibold">
            {{ filteredBooks().length }} {{ filteredBooks().length === 1 ? 'title' : 'titles' }}
          </span>
        </div>

        @if (filteredBooks().length === 0) {
          <app-empty-state
            icon="books"
            title="No matching catalog titles"
            message="Adjust your filter or add a new book title to the catalog."
          />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead><tr><th>Title</th><th>Author</th><th>Category</th><th>Availability</th><th class="text-end">Actions</th></tr></thead>
              <tbody>
                @for (book of filteredBooks(); track book.id) {
                  <tr>
                    <td><strong>{{ book.title }}</strong></td>
                    <td>{{ book.author || '—' }}</td>
                    <td>{{ book.category || '—' }}</td>
                    <td>
                      <app-status-badge [status]="(book.available_quantity ?? 0) > 0 ? 'Available' : 'Queued'" />
                      <span class="small text-muted ms-1">{{ book.available_quantity ?? 0 }} / {{ book.quantity ?? 0 }}</span>
                    </td>
                    <td class="text-end">
                      <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="selectedBook.set(book)">Details</button>
                      <button type="button" class="btn btn-sm btn-outline-primary" (click)="viewCopies(book.id)">View copies</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      @if (copiesTitleId() !== null) {
        <app-copy-panel [copies]="copies()" (printUnprinted)="exportBarcodes()" />
      }

      <app-book-drawer [book]="selectedBook()" (closed)="selectedBook.set(null)" (viewCopies)="viewCopies($event)" />
    </app-shell>
  `,
})
export class StaffInventoryComponent implements OnInit {
  private readonly service = inject(InventoryService);
  private readonly router = inject(Router);

  readonly books = signal<BookTitleSummary[]>([]);
  readonly filter = signal('');
  readonly selectedBook = signal<BookTitleSummary | null>(null);
  readonly copies = signal<BookCopy[]>([]);
  readonly copiesTitleId = signal<number | null>(null);
  readonly showAddForm = signal(false);
  readonly feedback = signal('');

  readonly filteredBooks = computed(() => {
    const q = this.filter().trim().toLowerCase();
    if (!q) return this.books();
    return this.books().filter(
      (b) =>
        (b.title || '').toLowerCase().includes(q) ||
        (b.author || '').toLowerCase().includes(q) ||
        (b.category || '').toLowerCase().includes(q),
    );
  });

  newTitle = { title: '', author: '', category: '', quantity: 1 };

  ngOnInit(): void {
    void this.load();
  }

  setFilter(value: string): void {
    this.filter.set(String(value ?? ''));
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.listTitles();
      const data = (response.data || {}) as { books?: BookTitleSummary[]; titles?: BookTitleSummary[] };
      this.books.set(data.books || data.titles || []);
    } catch {
      this.books.set([]);
    }
  }

  async createTitle(): Promise<void> {
    const response = await this.service.createTitle({ ...this.newTitle });
    this.feedback.set(response.message || 'Title created.');
    this.showAddForm.set(false);
    this.newTitle = { title: '', author: '', category: '', quantity: 1 };
    await this.load();
  }

  async viewCopies(titleId: number): Promise<void> {
    this.copiesTitleId.set(titleId);
    const response = await this.service.listCopies(titleId);
    const data = (response.data || {}) as { copies?: BookCopy[] };
    this.copies.set(Array.isArray(data.copies) ? data.copies : []);
  }

  exportBarcodes(): void {
    const titleId = this.copiesTitleId();
    if (titleId !== null) {
      void this.router.navigate(['/staff/barcodes/print'], { queryParams: { title_id: titleId } });
    }
  }
}
