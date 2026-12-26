import { Component, HostListener, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookCopy } from '../models/staff.models';
import { InventoryService } from '../services/staff-operations.services';

@Component({
  selector: 'app-copy-panel',
  imports: [FormsModule, RouterLink],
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
      max-width: 600px;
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

    .inv-drawer__subtitle {
      color: rgba(255, 255, 255, 0.78);
      font-size: 0.8rem;
      margin-top: 0.15rem;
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
      flex-wrap: wrap;
      gap: 0.5rem;
      justify-content: space-between;
      padding: 0.85rem 1.25rem;
    }

    .inv-copy-card {
      background: var(--card);
      border: 1px solid var(--border);
      border-radius: 0.5rem;
      padding: 0.9rem 1rem;
    }

    .inv-copy-card--archived {
      background: var(--inst-surface-subtle);
      opacity: 0.85;
    }

    .inv-copy-card__meta {
      color: var(--muted);
      font-size: 0.8rem;
    }

    @media (max-width: 575.98px) {
      .inv-drawer {
        max-width: 100%;
      }
    }
  `],
  template: `
    <div
      class="inv-drawer-backdrop"
      data-copy-drawer-backdrop
      aria-hidden="true"
      (click)="closed.emit()"
    ></div>

    <aside
      class="inv-drawer"
      data-copy-drawer
      tabindex="-1"
      role="dialog"
      aria-modal="true"
      aria-labelledby="copy-drawer-title"
    >
      <header class="inv-drawer__header">
        <div style="min-width: 0;">
          <span class="inv-drawer__eyebrow">Physical Copies</span>
          <h4 class="inv-drawer__title text-truncate" id="copy-drawer-title">
            {{ titleName() || 'Book Copies' }}
          </h4>
          <div class="inv-drawer__subtitle">
            {{ copies().length }} {{ copies().length === 1 ? 'copy' : 'copies' }} loaded
          </div>
        </div>
        <button
          type="button"
          class="btn-close btn-close-white flex-shrink-0"
          aria-label="Close copies drawer"
          (click)="closed.emit()"
        ></button>
      </header>

      <div class="inv-drawer__body">
        @if (feedback()) {
          <div
            class="alert py-2 small"
            [class.alert-success]="!isError()"
            [class.alert-danger]="isError()"
            role="status"
          >
            {{ feedback() }}
          </div>
        }

        @if (copies().length === 0) {
          <p class="text-muted mb-0">No physical copies recorded.</p>
        } @else {
          <div class="d-flex flex-column gap-2">
            @for (copy of copies(); track copyId(copy)) {
              <article class="inv-copy-card" [class.inv-copy-card--archived]="!!copy.deleted_at">
                <div class="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                  <div style="min-width: 0;">
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                      <code class="fw-semibold">{{ copy.barcode }}</code>
                      <span class="badge bg-light text-dark border">{{ copy.status }}</span>
                      @if (copy.deleted_at) {
                        <span class="badge bg-secondary">Archived</span>
                      }
                      <span class="badge" [class]="isPrinted(copy) ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'">
                        {{ isPrinted(copy) ? 'Printed' : 'Unprinted' }}
                      </span>
                    </div>
                    <div class="inv-copy-card__meta mt-1">
                      <span>Accession: {{ copy.accession_no || copy.accession_number || '—' }}</span>
                      <span class="mx-1">&middot;</span>
                      <span>{{ locationOf(copy) }}</span>
                    </div>
                  </div>
                </div>

                <div class="d-flex gap-2 flex-wrap mt-2 pt-2 border-top">
                  <a
                    class="btn btn-sm btn-outline-secondary"
                    routerLink="/staff/copy-history"
                    [queryParams]="{ barcode: copy.barcode }"
                  >
                    History
                  </a>
                  @if (copy.deleted_at) {
                    <button type="button" class="btn btn-sm btn-success" (click)="runAction('restore', copy)">
                      Restore
                    </button>
                    @if (!isLibraryAide()) {
                      <button type="button" class="btn btn-sm btn-outline-danger" (click)="runAction('delete', copy)">
                        Delete
                      </button>
                    }
                  } @else {
                    <button type="button" class="btn btn-sm btn-outline-primary" (click)="startEdit(copy)">
                      Edit
                    </button>
                    @if (!isLibraryAide()) {
                      <button type="button" class="btn btn-sm btn-outline-warning" (click)="runAction('archive', copy)">
                        Archive
                      </button>
                    }
                  }
                </div>
              </article>
            }
          </div>
        }

        @if (editingCopy(); as copy) {
          <form class="border rounded p-3 mt-3 bg-light" (ngSubmit)="saveEdit()">
            <div class="d-flex justify-content-between align-items-center mb-2">
              <strong class="small">Edit Copy #{{ copyId(copy) }}</strong>
              <button
                type="button"
                class="btn-close btn-sm"
                aria-label="Cancel edit"
                (click)="editingCopy.set(null)"
              ></button>
            </div>
            <div class="row g-2">
              <div class="col-12 col-sm-6">
                <label class="form-label small mb-1" for="cp-barcode">Barcode</label>
                <input id="cp-barcode" name="barcode" class="form-control form-control-sm" required [(ngModel)]="editForm.barcode" />
              </div>
              <div class="col-12 col-sm-6">
                <label class="form-label small mb-1" for="cp-accession">Accession No.</label>
                <input id="cp-accession" name="accession_no" class="form-control form-control-sm" [(ngModel)]="editForm.accession_no" />
              </div>
              <div class="col-12">
                <label class="form-label small mb-1" for="cp-status">Status</label>
                <select id="cp-status" name="status" class="form-select form-select-sm" [(ngModel)]="editForm.status">
                  <option value="Available">Available</option>
                  <option value="Borrowed">Borrowed</option>
                  <option value="Reserved">Reserved</option>
                  <option value="Lost">Lost</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </div>
              <div class="col-6">
                <label class="form-label small mb-1" for="cp-floor">Floor</label>
                <input id="cp-floor" name="floor_no" class="form-control form-control-sm" [(ngModel)]="editForm.floor_no" />
              </div>
              <div class="col-6">
                <label class="form-label small mb-1" for="cp-section">Section</label>
                <input id="cp-section" name="section_name" class="form-control form-control-sm" [(ngModel)]="editForm.section_name" />
              </div>
              <div class="col-6">
                <label class="form-label small mb-1" for="cp-shelf">Shelf</label>
                <input id="cp-shelf" name="shelf_no" class="form-control form-control-sm" [(ngModel)]="editForm.shelf_no" />
              </div>
              <div class="col-6">
                <label class="form-label small mb-1" for="cp-row">Row</label>
                <input id="cp-row" name="row_no" class="form-control form-control-sm" [(ngModel)]="editForm.row_no" />
              </div>
              <div class="col-12">
                <label class="form-label small mb-1" for="cp-reason">Reason (required when changing to/from Lost or Damaged)</label>
                <input id="cp-reason" name="reason" class="form-control form-control-sm" [(ngModel)]="editForm.reason" />
              </div>
            </div>
            <div class="d-flex gap-2 mt-3">
              <button type="submit" class="btn btn-primary btn-sm">Save Copy</button>
              <button type="button" class="btn btn-light btn-sm" (click)="editingCopy.set(null)">Cancel</button>
            </div>
          </form>
        }
      </div>

      <footer class="inv-drawer__footer">
        <button type="button" class="btn btn-sm btn-outline-primary" (click)="printUnprinted.emit()">
          Export Unprinted Barcodes
        </button>
        <button type="button" class="btn btn-sm btn-light" (click)="closed.emit()">
          Close
        </button>
      </footer>
    </aside>
  `,
})
export class CopyPanelComponent {
  private readonly inventory = inject(InventoryService);

  readonly copies = input<BookCopy[]>([]);
  readonly titleName = input('');
  readonly isLibraryAide = input(false);
  readonly printUnprinted = output<void>();
  readonly copyChanged = output<void>();
  readonly closed = output<void>();

  readonly editingCopy = signal<BookCopy | null>(null);
  readonly feedback = signal('');
  readonly isError = signal(false);

  editForm = {
    barcode: '',
    accession_no: '',
    status: 'Available',
    floor_no: '',
    section_name: '',
    shelf_no: '',
    row_no: '',
    reason: '',
  };

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  copyId(copy: BookCopy): number {
    return Number(copy.copy_id || copy.id || 0);
  }

  isPrinted(copy: BookCopy): boolean {
    return Boolean(copy.printed_at || copy.is_printed);
  }

  locationOf(copy: BookCopy): string {
    if (copy.location) return copy.location;
    const parts = [
      copy.floor_no ? `Floor ${copy.floor_no}` : '',
      copy.section_name || '',
      copy.shelf_no ? `Shelf ${copy.shelf_no}` : '',
      copy.row_no ? `Row ${copy.row_no}` : '',
    ].filter(Boolean);
    return parts.length ? parts.join(' · ') : '—';
  }

  startEdit(copy: BookCopy): void {
    this.feedback.set('');
    this.editingCopy.set(copy);
    this.editForm = {
      barcode: copy.barcode || '',
      accession_no: copy.accession_no || copy.accession_number || '',
      status: copy.status || 'Available',
      floor_no: copy.floor_no || '',
      section_name: copy.section_name || '',
      shelf_no: copy.shelf_no || '',
      row_no: copy.row_no || '',
      reason: '',
    };
  }

  async saveEdit(): Promise<void> {
    const copy = this.editingCopy();
    if (!copy) return;
    try {
      const response = await this.inventory.updateCopy({
        copy_id: this.copyId(copy),
        ...this.editForm,
      });
      this.isError.set(false);
      this.feedback.set(response.message || 'Book copy updated.');
      this.editingCopy.set(null);
      this.copyChanged.emit();
    } catch (err) {
      this.isError.set(true);
      this.feedback.set(err instanceof Error ? err.message : 'Unable to update copy.');
    }
  }

  async runAction(action: 'archive' | 'restore' | 'delete', copy: BookCopy): Promise<void> {
    try {
      const response = await this.inventory.copyAction(action, [this.copyId(copy)]);
      this.isError.set(false);
      this.feedback.set(response.message || `Copy ${action}d.`);
      this.copyChanged.emit();
    } catch (err) {
      this.isError.set(true);
      this.feedback.set(err instanceof Error ? err.message : 'Action failed.');
    }
  }
}
