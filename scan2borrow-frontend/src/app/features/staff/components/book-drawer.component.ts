import { Component, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { resolveMediaUrl } from '../../../core/utils/media';
import { BookTitleSummary } from '../../student/models/student.models';
import { InventoryService } from '../services/staff-operations.services';

@Component({
  selector: 'app-book-drawer',
  imports: [FormsModule],
  styles: [`
    .inv-drawer-backdrop {
      background: rgba(16, 47, 82, 0.45);
      inset: 0;
      position: fixed;
      z-index: 1050;
    }

    .inv-drawer {
      background: var(--card);
      color: var(--text);
      bottom: 0;
      box-shadow: -12px 0 36px rgba(16, 47, 82, 0.22);
      display: flex;
      flex-direction: column;
      max-width: 520px;
      position: fixed;
      right: 0;
      top: 0;
      width: 100%;
      z-index: 1060;
    }

    .inv-drawer__header {
      align-items: flex-start;
      background: var(--navy);
      border-bottom: 4px solid var(--accent);
      color: #fff;
      display: flex;
      gap: 1rem;
      justify-content: space-between;
      padding: 1rem 1.25rem;
    }

    .inv-drawer__eyebrow {
      color: rgba(255, 255, 255, 0.72);
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      text-transform: uppercase;
    }

    .inv-drawer__title {
      color: #fff;
      font-size: 1.1rem;
      font-weight: 700;
      margin: 0.15rem 0 0;
    }

    .inv-drawer__body {
      flex: 1 1 auto;
      overflow-y: auto;
      padding: 1.25rem;
    }

    .inv-drawer__footer {
      align-items: center;
      background: var(--inst-surface-subtle);
      border-top: 1px solid var(--border);
      display: flex;
      gap: 0.5rem;
      justify-content: space-between;
      padding: 0.85rem 1.25rem;
    }

    @media (max-width: 575.98px) {
      .inv-drawer {
        max-width: 100%;
      }
    }
  `],
  template: `
    @if (isVisible()) {
      <div
        class="inv-drawer-backdrop"
        data-book-drawer-backdrop
        aria-hidden="true"
        (click)="closed.emit()"
      ></div>

      <aside
        class="inv-drawer"
        data-book-drawer
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-drawer-title"
      >
        <header class="inv-drawer__header">
          <div style="min-width: 0;">
            <span class="inv-drawer__eyebrow">Catalog Title</span>
            <h5 class="inv-drawer__title" id="book-drawer-title">
              {{ book() ? 'Edit Book' : 'Add New Book' }}
            </h5>
          </div>
          <button type="button" class="btn-close btn-close-white flex-shrink-0" aria-label="Close" (click)="closed.emit()"></button>
        </header>

        <form class="d-flex flex-column flex-grow-1" style="min-height: 0;" (ngSubmit)="submit()">
          <div class="inv-drawer__body">
            @if (error()) {
              <div class="alert alert-danger py-2 small" role="alert">{{ error() }}</div>
            }

            <div class="row g-2">
              <div class="col-12">
                <label class="form-label small fw-semibold" for="bd-title">Title *</label>
                <input id="bd-title" name="title" class="form-control form-control-sm" required [(ngModel)]="form.title" />
              </div>
              <div class="col-sm-6">
                <label class="form-label small fw-semibold" for="bd-author">Author</label>
                <input id="bd-author" name="author" class="form-control form-control-sm" [(ngModel)]="form.author" />
              </div>
              <div class="col-sm-6">
                <label class="form-label small fw-semibold" for="bd-publisher">Publisher</label>
                <input id="bd-publisher" name="publisher" class="form-control form-control-sm" [(ngModel)]="form.publisher" />
              </div>
              <div class="col-sm-6">
                <label class="form-label small fw-semibold" for="bd-isbn">ISBN</label>
                <input id="bd-isbn" name="isbn" class="form-control form-control-sm" [(ngModel)]="form.isbn" />
              </div>
              <div class="col-sm-6">
                <label class="form-label small fw-semibold" for="bd-category">Category *</label>
                <input id="bd-category" name="category_name" class="form-control form-control-sm" required [(ngModel)]="form.category_name" />
              </div>
              <div class="col-sm-4">
                <label class="form-label small fw-semibold" for="bd-quantity">Quantity *</label>
                <input id="bd-quantity" name="quantity" type="number" min="1" class="form-control form-control-sm" required [(ngModel)]="form.quantity" />
              </div>
              <div class="col-sm-8">
                <label class="form-label small fw-semibold" for="bd-keywords">Keywords (comma-separated)</label>
                <input id="bd-keywords" name="keywords" class="form-control form-control-sm" placeholder="algorithms, java, cs" [(ngModel)]="form.keywords" />
              </div>

              @if (!book()) {
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold" for="bd-barcode">First Copy Barcode (optional)</label>
                  <input id="bd-barcode" name="barcode" class="form-control form-control-sm" [(ngModel)]="form.barcode" />
                </div>
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold" for="bd-accession">First Accession No. (optional)</label>
                  <input id="bd-accession" name="accession_no" class="form-control form-control-sm" [(ngModel)]="form.accession_no" />
                </div>
              }

              <div class="col-12">
                <label class="form-label small fw-semibold" for="bd-description">Description</label>
                <textarea id="bd-description" name="description" rows="2" class="form-control form-control-sm" [(ngModel)]="form.description"></textarea>
              </div>

              <div class="col-6 col-sm-3">
                <label class="form-label small fw-semibold" for="bd-floor">Floor</label>
                <input id="bd-floor" name="floor_no" class="form-control form-control-sm" [(ngModel)]="form.floor_no" />
              </div>
              <div class="col-6 col-sm-3">
                <label class="form-label small fw-semibold" for="bd-section">Section</label>
                <input id="bd-section" name="section_name" class="form-control form-control-sm" [(ngModel)]="form.section_name" />
              </div>
              <div class="col-6 col-sm-3">
                <label class="form-label small fw-semibold" for="bd-shelf">Shelf</label>
                <input id="bd-shelf" name="shelf_no" class="form-control form-control-sm" [(ngModel)]="form.shelf_no" />
              </div>
              <div class="col-6 col-sm-3">
                <label class="form-label small fw-semibold" for="bd-row">Row</label>
                <input id="bd-row" name="row_no" class="form-control form-control-sm" [(ngModel)]="form.row_no" />
              </div>

              <div class="col-12">
                <label class="form-label small fw-semibold" for="bd-cover">Cover Image</label>
                <input id="bd-cover" type="file" accept="image/*" class="form-control form-control-sm" (change)="onCoverSelected($event)" />
                @if (coverPreview()) {
                  <img [src]="coverPreview()" alt="Cover preview" class="mt-2 rounded border" style="max-height: 110px;" />
                }
              </div>
            </div>
          </div>

          <footer class="inv-drawer__footer">
            <div class="d-flex gap-2">
              <button type="submit" class="btn btn-primary btn-sm" [disabled]="saving()">
                {{ saving() ? 'Saving...' : (book() ? 'Save Changes' : 'Create Book') }}
              </button>
              @if (book(); as b) {
                <button type="button" class="btn btn-outline-secondary btn-sm" (click)="viewCopies.emit(b.title_id || b.id)">
                  View copies
                </button>
              }
            </div>
            <button type="button" class="btn btn-light btn-sm" (click)="closed.emit()">Cancel</button>
          </footer>
        </form>
      </aside>
    }
  `,
})
export class BookDrawerComponent {
  private readonly inventory = inject(InventoryService);

  readonly book = input<BookTitleSummary | null>(null);
  readonly open = input<boolean | undefined>(undefined);
  readonly closed = output<void>();
  readonly saved = output<string>();
  readonly viewCopies = output<number>();

  readonly saving = signal(false);
  readonly error = signal('');
  readonly coverPreview = signal('');
  private coverFile: File | null = null;

  form = this.emptyForm();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isVisible()) {
      this.closed.emit();
    }
  }

  isVisible(): boolean {
    const explicit = this.open();
    if (explicit !== undefined) return explicit;
    return this.book() !== null;
  }

  constructor() {
    effect(() => {
      const b = this.book();
      const visible = this.isVisible();
      if (!visible) return;
      this.error.set('');
      this.coverFile = null;
      if (b) {
        this.form = {
          title: b.title || '',
          author: b.author || '',
          publisher: b.publisher || '',
          isbn: b.isbn || '',
          category_name: b.category_name || b.category || '',
          keywords: Array.isArray(b.keywords) ? b.keywords.join(', ') : (b.keywords || ''),
          description: b.description || '',
          quantity: Number(b.quantity ?? 1) || 1,
          floor_no: b.floor_no !== undefined && b.floor_no !== null ? String(b.floor_no) : '',
          section_name: b.section_name || '',
          shelf_no: b.shelf_no !== undefined && b.shelf_no !== null ? String(b.shelf_no) : '',
          row_no: b.row_no !== undefined && b.row_no !== null ? String(b.row_no) : '',
          barcode: '',
          accession_no: '',
        };
        this.coverPreview.set(resolveMediaUrl(b.cover_file || b.cover_image || ''));
      } else {
        this.form = this.emptyForm();
        this.coverPreview.set('');
      }
    });
  }

  onCoverSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.coverFile = file;
    if (file && file.type.startsWith('image/') && typeof URL.createObjectURL === 'function') {
      this.coverPreview.set(URL.createObjectURL(file));
    }
  }

  async submit(): Promise<void> {
    this.error.set('');
    this.saving.set(true);
    try {
      const current = this.book();
      const body = new FormData();
      body.append('action', current ? 'update_title' : 'create_title');
      if (current) body.append('title_id', String(current.title_id || current.id));
      body.append('title', this.form.title.trim());
      body.append('author', this.form.author.trim());
      body.append('publisher', this.form.publisher.trim());
      body.append('isbn', this.form.isbn.trim());
      body.append('category_name', this.form.category_name.trim());
      body.append('keywords', this.form.keywords.trim());
      body.append('description', this.form.description.trim());
      body.append('quantity', String(Math.max(1, Number(this.form.quantity) || 1)));
      body.append('floor_no', this.form.floor_no.trim());
      body.append('section_name', this.form.section_name.trim());
      body.append('shelf_no', this.form.shelf_no.trim());
      body.append('row_no', this.form.row_no.trim());
      if (!current) {
        if (this.form.barcode.trim()) body.append('barcode', this.form.barcode.trim());
        if (this.form.accession_no.trim()) body.append('accession_no', this.form.accession_no.trim());
      }
      if (this.coverFile) body.append('cover_file', this.coverFile);

      const response = current
        ? await this.inventory.updateTitle(body)
        : await this.inventory.createTitle(body);
      this.saved.emit(response.message || (current ? 'Book updated successfully.' : 'Book added successfully.'));
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      this.saving.set(false);
    }
  }

  private emptyForm() {
    return {
      title: '',
      author: '',
      publisher: '',
      isbn: '',
      category_name: '',
      keywords: '',
      description: '',
      quantity: 1,
      floor_no: '',
      section_name: '',
      shelf_no: '',
      row_no: '',
      barcode: '',
      accession_no: '',
    };
  }
}
