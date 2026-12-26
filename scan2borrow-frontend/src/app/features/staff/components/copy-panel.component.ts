import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BookCopy } from '../models/staff.models';
import { InventoryService } from '../services/staff-operations.services';

@Component({
  selector: 'app-copy-panel',
  imports: [FormsModule, RouterLink],
  template: `
    <section class="table-card">
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <div>
          <h4 class="h6 mb-0">Physical Copies{{ titleName() ? ' — ' + titleName() : '' }}</h4>
          <span class="small text-muted">{{ copies().length }} copy/copies loaded</span>
        </div>
        <div class="d-flex gap-2 flex-wrap">
          <button type="button" class="btn btn-sm btn-outline-primary" (click)="printUnprinted.emit()">
            Export Unprinted Barcodes
          </button>
          <button type="button" class="btn btn-sm btn-outline-secondary" (click)="closed.emit()">
            Close
          </button>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert py-2 small" [class.alert-success]="!isError()" [class.alert-danger]="isError()" role="status">
          {{ feedback() }}
        </div>
      }

      @if (copies().length === 0) {
        <p class="text-muted mb-0">No physical copies recorded.</p>
      } @else {
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Barcode</th>
                <th>Accession</th>
                <th>Status</th>
                <th>Location</th>
                <th>Printed</th>
                <th class="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (copy of copies(); track copyId(copy)) {
                <tr [class.table-secondary]="!!copy.deleted_at">
                  <td>
                    <code>{{ copy.barcode }}</code>
                    @if (copy.deleted_at) {
                      <span class="badge bg-secondary ms-1">Archived</span>
                    }
                  </td>
                  <td>{{ copy.accession_no || copy.accession_number || '—' }}</td>
                  <td><span class="badge bg-light text-dark border">{{ copy.status }}</span></td>
                  <td class="small text-muted">{{ locationOf(copy) }}</td>
                  <td>{{ isPrinted(copy) ? 'Printed' : 'Unprinted' }}</td>
                  <td class="text-end text-nowrap">
                    <a
                      class="btn btn-sm btn-outline-secondary me-1"
                      routerLink="/staff/copy-history"
                      [queryParams]="{ barcode: copy.barcode }"
                    >
                      History
                    </a>
                    @if (copy.deleted_at) {
                      <button type="button" class="btn btn-sm btn-success me-1" (click)="runAction('restore', copy)">Restore</button>
                      @if (!isLibraryAide()) {
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="runAction('delete', copy)">Delete</button>
                      }
                    } @else {
                      <button type="button" class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(copy)">Edit</button>
                      @if (!isLibraryAide()) {
                        <button type="button" class="btn btn-sm btn-outline-warning" (click)="runAction('archive', copy)">Archive</button>
                      }
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }

      @if (editingCopy(); as copy) {
        <form class="border rounded p-3 mt-3 bg-light" (ngSubmit)="saveEdit()">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <strong class="small">Edit Copy #{{ copyId(copy) }}</strong>
            <button type="button" class="btn-close btn-sm" aria-label="Cancel edit" (click)="editingCopy.set(null)"></button>
          </div>
          <div class="row g-2">
            <div class="col-md-4">
              <label class="form-label small mb-1" for="cp-barcode">Barcode</label>
              <input id="cp-barcode" name="barcode" class="form-control form-control-sm" required [(ngModel)]="editForm.barcode" />
            </div>
            <div class="col-md-4">
              <label class="form-label small mb-1" for="cp-accession">Accession No.</label>
              <input id="cp-accession" name="accession_no" class="form-control form-control-sm" [(ngModel)]="editForm.accession_no" />
            </div>
            <div class="col-md-4">
              <label class="form-label small mb-1" for="cp-status">Status</label>
              <select id="cp-status" name="status" class="form-select form-select-sm" [(ngModel)]="editForm.status">
                <option value="Available">Available</option>
                <option value="Borrowed">Borrowed</option>
                <option value="Reserved">Reserved</option>
                <option value="Lost">Lost</option>
                <option value="Damaged">Damaged</option>
              </select>
            </div>
            <div class="col-6 col-md-3">
              <label class="form-label small mb-1" for="cp-floor">Floor</label>
              <input id="cp-floor" name="floor_no" class="form-control form-control-sm" [(ngModel)]="editForm.floor_no" />
            </div>
            <div class="col-6 col-md-3">
              <label class="form-label small mb-1" for="cp-section">Section</label>
              <input id="cp-section" name="section_name" class="form-control form-control-sm" [(ngModel)]="editForm.section_name" />
            </div>
            <div class="col-6 col-md-3">
              <label class="form-label small mb-1" for="cp-shelf">Shelf</label>
              <input id="cp-shelf" name="shelf_no" class="form-control form-control-sm" [(ngModel)]="editForm.shelf_no" />
            </div>
            <div class="col-6 col-md-3">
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
    </section>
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
