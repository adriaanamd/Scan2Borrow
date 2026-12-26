import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SessionService } from '../../../../core/auth/session.service';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { resolveMediaUrl } from '../../../../core/utils/media';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { BookTitleSummary } from '../../../student/models/student.models';
import { BookDrawerComponent } from '../../components/book-drawer.component';
import { CopyPanelComponent } from '../../components/copy-panel.component';
import { BookCopy, BookReportData } from '../../models/staff.models';
import { StaffBookReportService } from '../../services/staff-admin.services';
import { InventoryService } from '../../services/staff-operations.services';

type InventorySortColumn = 'title' | 'author' | 'publisher' | 'category_name' | 'created_at';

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
        <div>
          <h2>Book Inventory</h2>
          <p>Manage catalog titles, quantities, and individual barcoded copies.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openAddDrawer()">
          Add New Book
        </button>
      </div>

      @if (feedback()) {
        <div
          class="alert"
          [class.alert-success]="!feedbackIsError()"
          [class.alert-danger]="feedbackIsError()"
          role="status"
        >
          {{ feedback() }}
        </div>
      }

      <section class="table-card mb-4">
        <div class="row g-2 align-items-center mb-3">
          <div class="col-md-5">
            <input
              type="search"
              class="form-control form-control-sm"
              placeholder="Search title, author, publisher, category, or ISBN..."
              [ngModel]="filter()"
              (ngModelChange)="onSearchChange($event)"
            />
          </div>
          <div class="col-md-3 col-6">
            <select
              class="form-select form-select-sm"
              aria-label="Filter by status"
              [ngModel]="statusFilter()"
              (ngModelChange)="onStatusChange($event)"
            >
              <option value="">All Statuses</option>
              <option value="Available">Available</option>
              <option value="Borrowed">Borrowed</option>
              <option value="Reserved">Reserved</option>
              <option value="Lost">Lost</option>
              <option value="Damaged">Damaged</option>
            </select>
          </div>
          <div class="col-md-2 col-6">
            <div class="form-check form-switch mb-0">
              <input
                id="inv-archived-toggle"
                class="form-check-input"
                type="checkbox"
                [ngModel]="archived()"
                (ngModelChange)="onArchivedChange($event)"
              />
              <label class="form-check-label small" for="inv-archived-toggle">Archived</label>
            </div>
          </div>
          <div class="col-md-2 text-md-end">
            <span class="small text-muted fw-semibold">
              {{ total() }} {{ total() === 1 ? 'book' : 'books' }}
            </span>
          </div>
        </div>

        @if (selectedIds().size > 0) {
          <div class="d-flex align-items-center gap-2 flex-wrap mb-3 p-2 rounded bg-light border">
            <span class="small fw-semibold">{{ selectedIds().size }} selected</span>
            @if (archived()) {
              <button type="button" class="btn btn-sm btn-success" (click)="runBulkAction('restore')">Restore</button>
              @if (!isLibraryAide()) {
                <button type="button" class="btn btn-sm btn-outline-danger" (click)="runBulkAction('delete')">Delete Permanently</button>
              }
            } @else if (!isLibraryAide()) {
              <button type="button" class="btn btn-sm btn-outline-warning" (click)="runBulkAction('archive')">Archive</button>
            }
            <button type="button" class="btn btn-sm btn-link text-muted ms-auto" (click)="clearSelection()">Clear</button>
          </div>
        }

        @if (filteredBooks().length === 0) {
          <app-empty-state
            icon="books"
            [title]="loading() ? 'Loading inventory...' : 'No matching catalog titles'"
            [message]="loading() ? 'Fetching catalog records from the database.' : 'Adjust your filters or add a new book title to the catalog.'"
          />
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th style="width: 36px;">
                    <input
                      type="checkbox"
                      class="form-check-input"
                      aria-label="Select all visible books"
                      [checked]="allVisibleSelected()"
                      (change)="toggleSelectAll($event)"
                    />
                  </th>
                  <th>Catalog ID</th>
                  <th style="cursor: pointer;" (click)="toggleSort('title')">Title{{ sortArrow('title') }}</th>
                  <th style="cursor: pointer;" (click)="toggleSort('author')">Author{{ sortArrow('author') }}</th>
                  <th>Quantity</th>
                  <th style="cursor: pointer;" (click)="toggleSort('category_name')">Category{{ sortArrow('category_name') }}</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (book of filteredBooks(); track titleIdOf(book)) {
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        class="form-check-input"
                        [attr.aria-label]="'Select ' + book.title"
                        [checked]="selectedIds().has(titleIdOf(book))"
                        (change)="toggleRow(titleIdOf(book), $event)"
                      />
                    </td>
                    <td><code>T-{{ titleIdOf(book) }}</code></td>
                    <td style="min-width: 190px;">
                      <strong>{{ book.title }}</strong>
                      @if (book.isbn) {
                        <div class="text-muted small">ISBN {{ book.isbn }}</div>
                      }
                    </td>
                    <td>{{ book.author || '—' }}</td>
                    <td style="min-width: 170px;">
                      <strong>{{ book.quantity ?? 0 }}</strong>
                      <div class="text-muted small">
                        {{ book.available_quantity ?? 0 }} avail ·
                        {{ book.reserved_quantity ?? 0 }} res ·
                        {{ book.borrowed_quantity ?? 0 }} bor
                      </div>
                    </td>
                    <td>{{ book.category_name || book.category || '—' }}</td>
                    <td class="text-muted small" style="min-width: 150px;">{{ formatLocation(book) }}</td>
                    <td>
                      <app-status-badge [status]="book.status || ((book.available_quantity ?? 0) > 0 ? 'Available' : 'Borrowed')" />
                    </td>
                    <td class="text-end text-nowrap">
                      @if (archived()) {
                        <button type="button" class="btn btn-sm btn-success me-1" (click)="runSingleAction('restore', titleIdOf(book))">Restore</button>
                        @if (!isLibraryAide()) {
                          <button type="button" class="btn btn-sm btn-outline-danger" (click)="runSingleAction('delete', titleIdOf(book))">Delete</button>
                        }
                      } @else {
                        <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="openEditDrawer(book)">Edit</button>
                        <button type="button" class="btn btn-sm btn-outline-info me-1" (click)="openBookReport(titleIdOf(book))">Report</button>
                        <button type="button" class="btn btn-sm btn-outline-secondary me-1" (click)="viewCopies(titleIdOf(book), book.title)">Copies</button>
                        @if (!isLibraryAide()) {
                          <button type="button" class="btn btn-sm btn-outline-warning" (click)="runSingleAction('archive', titleIdOf(book))">Archive</button>
                        }
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (pages() > 1) {
            <nav class="d-flex justify-content-between align-items-center mt-3 flex-wrap gap-2" aria-label="Inventory pagination">
              <span class="small text-muted">Page {{ page() }} of {{ pages() }}</span>
              <ul class="pagination pagination-sm mb-0">
                <li class="page-item" [class.disabled]="page() <= 1">
                  <button type="button" class="page-link" [disabled]="page() <= 1" (click)="goToPage(page() - 1)">Previous</button>
                </li>
                <li class="page-item" [class.disabled]="page() >= pages()">
                  <button type="button" class="page-link" [disabled]="page() >= pages()" (click)="goToPage(page() + 1)">Next</button>
                </li>
              </ul>
            </nav>
          }
        }
      </section>

      @if (copiesTitleId() !== null) {
        <app-copy-panel
          [copies]="copies()"
          [titleName]="copiesTitleName()"
          [isLibraryAide]="isLibraryAide()"
          (printUnprinted)="exportBarcodes()"
          (copyChanged)="onCopyPanelChanged()"
          (closed)="closeCopies()"
        />
      }

      <app-book-drawer
        [book]="selectedBook()"
        [open]="drawerOpen()"
        (closed)="closeDrawer()"
        (saved)="onBookSaved($event)"
        (viewCopies)="viewCopies($event)"
      />

      @if (reportModalOpen()) {
        <div
          class="modal fade show d-block"
          style="background: rgba(15, 23, 42, 0.5);"
          tabindex="-1"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bookReportModalLabel"
        >
          <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content">
              <div class="modal-header">
                <h5 class="modal-title" id="bookReportModalLabel">Book Circulation Report</h5>
                <button type="button" class="btn-close" aria-label="Close" (click)="reportModalOpen.set(false)"></button>
              </div>
              <div class="modal-body">
                @if (reportLoading()) {
                  <p class="text-muted mb-0">Loading book report...</p>
                } @else if (reportError()) {
                  <div class="alert alert-danger mb-0">{{ reportError() }}</div>
                } @else if (bookReport(); as r) {
                  <div class="d-flex gap-3 align-items-start mb-3">
                    @if (mediaUrl(r.book?.cover)) {
                      <img [src]="mediaUrl(r.book?.cover)" [alt]="r.book?.title || 'Book cover'" class="rounded border" style="width: 72px; height: 100px; object-fit: cover;" />
                    }
                    <div>
                      <h4 class="h5 mb-1">{{ r.book?.title || 'Untitled book' }}</h4>
                      <div class="text-muted small">{{ r.book?.author || 'Author not provided' }} · {{ r.book?.category_name || 'Uncategorized' }}</div>
                      <div class="small text-muted mt-1">Catalog ID: T-{{ r.book?.title_id }}</div>
                    </div>
                  </div>
                  <div class="row g-2 mb-3">
                    <div class="col-3"><div class="border rounded p-2 text-center"><div class="small text-muted">Total</div><strong>{{ r.summary?.total_copies ?? 0 }}</strong></div></div>
                    <div class="col-3"><div class="border rounded p-2 text-center"><div class="small text-muted">Available</div><strong>{{ r.summary?.available_copies ?? 0 }}</strong></div></div>
                    <div class="col-3"><div class="border rounded p-2 text-center"><div class="small text-muted">Borrowed</div><strong>{{ r.summary?.borrowed_copies ?? 0 }}</strong></div></div>
                    <div class="col-3"><div class="border rounded p-2 text-center"><div class="small text-muted">Reserved</div><strong>{{ r.summary?.reserved_copies ?? 0 }}</strong></div></div>
                  </div>
                  <h6 class="fw-bold mb-2">Recent Activity</h6>
                  @if ((r.recent_activity || []).length === 0) {
                    <p class="text-muted mb-0">No circulation activity recorded.</p>
                  } @else {
                    <div class="list-group">
                      @for (act of r.recent_activity; track $index) {
                        <div class="list-group-item">
                          <div class="d-flex justify-content-between gap-2">
                            <strong>{{ act.borrower || 'Unknown borrower' }}</strong>
                            <span class="badge bg-light text-dark border">{{ act.status || 'Recorded' }}</span>
                          </div>
                          <small class="text-muted">
                            {{ act.copy_barcode || 'Copy not provided' }} · Borrowed: {{ act.borrow_date || '—' }} ·
                            {{ act.return_date ? 'Returned: ' + act.return_date : (act.due_date ? 'Due: ' + act.due_date : 'No due date') }}
                          </small>
                        </div>
                      }
                    </div>
                  }
                }
              </div>
              <div class="modal-footer">
                @if (bookReport()?.book?.title_id; as reportTitleId) {
                  <button type="button" class="btn btn-primary" (click)="openReportInCirculation(reportTitleId)">View full history</button>
                }
                <button type="button" class="btn btn-light" (click)="reportModalOpen.set(false)">Close</button>
              </div>
            </div>
          </div>
        </div>
      }
    </app-shell>
  `,
})
export class StaffInventoryComponent implements OnInit {
  private readonly service = inject(InventoryService);
  private readonly reportService = inject(StaffBookReportService);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  readonly books = signal<BookTitleSummary[]>([]);
  readonly filter = signal('');
  readonly statusFilter = signal('');
  readonly archived = signal(false);
  readonly sort = signal<InventorySortColumn>('created_at');
  readonly dir = signal<'asc' | 'desc'>('desc');
  readonly page = signal(1);
  readonly pages = signal(1);
  readonly total = signal(0);
  readonly loading = signal(false);
  readonly selectedIds = signal<Set<number>>(new Set());

  readonly selectedBook = signal<BookTitleSummary | null>(null);
  readonly drawerOpen = signal(false);
  readonly copies = signal<BookCopy[]>([]);
  readonly copiesTitleId = signal<number | null>(null);
  readonly copiesTitleName = signal('');
  readonly feedback = signal('');
  readonly feedbackIsError = signal(false);

  readonly reportModalOpen = signal(false);
  readonly reportLoading = signal(false);
  readonly reportError = signal('');
  readonly bookReport = signal<BookReportData | null>(null);

  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  readonly isLibraryAide = computed(
    () => this.session.identity()?.access_profile === 'library_aide',
  );

  readonly filteredBooks = computed(() => {
    const q = this.filter().trim().toLowerCase();
    const list = this.books();
    if (!q) return list;
    return list.filter(
      (b) =>
        (b.title || '').toLowerCase().includes(q) ||
        (b.author || '').toLowerCase().includes(q) ||
        (b.category_name || b.category || '').toLowerCase().includes(q) ||
        (b.isbn || '').toLowerCase().includes(q),
    );
  });

  readonly allVisibleSelected = computed(() => {
    const list = this.filteredBooks();
    if (!list.length) return false;
    const selected = this.selectedIds();
    return list.every((book) => selected.has(this.titleIdOf(book)));
  });

  ngOnInit(): void {
    void this.load();
  }

  titleIdOf(book: BookTitleSummary): number {
    return Number(book.title_id || book.id);
  }

  setFilter(value: string): void {
    this.filter.set(String(value ?? ''));
  }

  onSearchChange(value: string): void {
    this.filter.set(String(value ?? ''));
    if (this.searchTimer !== null) clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => {
      this.page.set(1);
      void this.load();
    }, 250);
  }

  onStatusChange(value: string): void {
    this.statusFilter.set(String(value ?? ''));
    this.page.set(1);
    void this.load();
  }

  onArchivedChange(value: boolean): void {
    this.archived.set(Boolean(value));
    this.page.set(1);
    this.clearSelection();
    void this.load();
  }

  toggleSort(column: InventorySortColumn): void {
    if (this.sort() === column) {
      this.dir.set(this.dir() === 'asc' ? 'desc' : 'asc');
    } else {
      this.sort.set(column);
      this.dir.set('asc');
    }
    this.page.set(1);
    void this.load();
  }

  sortArrow(column: InventorySortColumn): string {
    if (this.sort() !== column) return '';
    return this.dir() === 'asc' ? ' ▲' : ' ▼';
  }

  goToPage(target: number): void {
    if (target < 1 || target > this.pages()) return;
    this.page.set(target);
    void this.load();
  }

  async load(): Promise<void> {
    this.loading.set(true);
    try {
      const response = await this.service.listTitles({
        search: this.filter().trim(),
        status: this.statusFilter(),
        archived: this.archived() ? 1 : 0,
        sort: this.sort(),
        dir: this.dir(),
        page: this.page(),
        per_page: 10,
      });
      const rawData = response.data as unknown;
      const list = Array.isArray(rawData)
        ? (rawData as BookTitleSummary[])
        : ((rawData as { books?: BookTitleSummary[]; titles?: BookTitleSummary[] } | null)?.books ||
          (rawData as { titles?: BookTitleSummary[] } | null)?.titles ||
          []);
      this.books.set(list);
      const envelope = response as unknown as { total?: number; page?: number; pages?: number };
      this.total.set(Number(envelope.total ?? list.length));
      this.page.set(Number(envelope.page ?? this.page()));
      this.pages.set(Math.max(1, Number(envelope.pages ?? 1)));
      this.clearSelection();
    } catch (error) {
      this.books.set([]);
      this.total.set(0);
      this.setFeedback(error instanceof Error ? error.message : 'Failed to load inventory.', true);
    } finally {
      this.loading.set(false);
    }
  }

  openAddDrawer(): void {
    this.closeCopies();
    this.selectedBook.set(null);
    this.drawerOpen.set(true);
  }

  openEditDrawer(book: BookTitleSummary): void {
    this.closeCopies();
    this.selectedBook.set(book);
    this.drawerOpen.set(true);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    this.selectedBook.set(null);
  }

  async onBookSaved(message: string): Promise<void> {
    this.setFeedback(message || 'Book saved.', false);
    this.closeDrawer();
    await this.load();
  }

  toggleRow(id: number, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.selectedIds.update((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  toggleSelectAll(event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    if (!checked) {
      this.clearSelection();
      return;
    }
    this.selectedIds.set(new Set(this.filteredBooks().map((b) => this.titleIdOf(b))));
  }

  clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  async runSingleAction(action: 'archive' | 'restore' | 'delete', id: number): Promise<void> {
    try {
      const response = await this.service.bulkTitleAction(action, [id]);
      this.setFeedback(response.message || `Book ${action}d.`, false);
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Request failed.', true);
    }
  }

  async runBulkAction(action: 'archive' | 'restore' | 'delete'): Promise<void> {
    const ids = Array.from(this.selectedIds());
    if (!ids.length) return;
    try {
      const response = await this.service.bulkTitleAction(action, ids);
      this.setFeedback(response.message || `Updated ${ids.length} book(s).`, false);
      await this.load();
    } catch (error) {
      this.setFeedback(error instanceof Error ? error.message : 'Request failed.', true);
    }
  }

  async viewCopies(titleId: number, titleName = ''): Promise<void> {
    const resolvedTitle = titleName || this.selectedBook()?.title || this.books().find((b) => this.titleIdOf(b) === titleId)?.title || '';
    this.closeDrawer();
    this.copiesTitleId.set(titleId);
    if (resolvedTitle) this.copiesTitleName.set(resolvedTitle);
    try {
      const response = await this.service.listCopies(titleId);
      const rawData = response.data as unknown;
      const list = Array.isArray(rawData)
        ? (rawData as BookCopy[])
        : ((rawData as { copies?: BookCopy[] } | null)?.copies || []);
      this.copies.set(list);
    } catch (error) {
      this.copies.set([]);
      this.setFeedback(error instanceof Error ? error.message : 'Failed to load copies.', true);
    }
  }

  async onCopyPanelChanged(): Promise<void> {
    const id = this.copiesTitleId();
    if (id !== null) await this.viewCopies(id, this.copiesTitleName());
    await this.load();
  }

  closeCopies(): void {
    this.copiesTitleId.set(null);
    this.copiesTitleName.set('');
    this.copies.set([]);
  }

  async openBookReport(titleId: number): Promise<void> {
    this.reportModalOpen.set(true);
    this.reportLoading.set(true);
    this.reportError.set('');
    this.bookReport.set(null);
    try {
      const response = await this.reportService.load(titleId);
      const data = (response.data || {}) as { report?: BookReportData };
      this.bookReport.set(data.report || null);
      if (!data.report) this.reportError.set('Book report could not be loaded.');
    } catch (error) {
      this.reportError.set(error instanceof Error ? error.message : 'Unable to load book report.');
    } finally {
      this.reportLoading.set(false);
    }
  }

  openReportInCirculation(titleId: number): void {
    this.reportModalOpen.set(false);
    void this.router.navigate(['/staff/circulation'], { queryParams: { title_id: titleId } });
  }

  exportBarcodes(): void {
    const titleId = this.copiesTitleId();
    if (titleId !== null) {
      void this.router.navigate(['/staff/barcodes/print'], { queryParams: { title_id: titleId } });
    }
  }

  formatLocation(book: BookTitleSummary): string {
    const parts = [
      book.floor_no ? `Floor ${book.floor_no}` : '',
      book.section_name || '',
      book.shelf_no ? `Shelf ${book.shelf_no}` : '',
      book.row_no ? `Row ${book.row_no}` : '',
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : '—';
  }

  mediaUrl(value?: string): string {
    return resolveMediaUrl(value || '');
  }

  private setFeedback(message: string, isError: boolean): void {
    this.feedback.set(message);
    this.feedbackIsError.set(isError);
  }
}
