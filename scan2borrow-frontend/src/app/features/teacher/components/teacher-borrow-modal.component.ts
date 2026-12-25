import { Component, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BulkBorrowCart, CartBookInput, CartLine } from '../../../core/models/bulk-borrow-cart';
import { TeacherDashboardService } from '../services/teacher.services';

@Component({
  selector: 'app-teacher-borrow-modal',
  imports: [FormsModule],
  template: `
    @if (isOpen()) {
      <div class="modal fade show d-block" style="background: rgba(16, 47, 82, 0.45)" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content">
            <form (ngSubmit)="submit()">
              <div class="modal-header">
                <h5 class="modal-title">Bulk Borrow Request</h5>
                <button type="button" class="btn-close" aria-label="Close" (click)="close()"></button>
              </div>
              <div class="modal-body">
                @if (error()) {
                  <div class="alert alert-danger">{{ error() }}</div>
                }
                @if (lines().length === 0) {
                  <p class="text-muted mb-3">No books added to your cart yet.</p>
                } @else {
                  <ul class="list-group mb-3">
                    @for (line of lines(); track line.title_id) {
                      <li class="list-group-item d-flex justify-content-between align-items-center">
                        <span><strong>{{ line.title }}</strong> <small class="text-muted">({{ line.quantity }} / {{ line.available_quantity }})</small></span>
                        <button type="button" class="btn btn-sm btn-outline-danger" (click)="remove(line.title_id)">Remove</button>
                      </li>
                    }
                  </ul>
                }
                <label class="form-label fw-semibold" for="teacher-due-date">Preferred Due Date (optional)</label>
                <input id="teacher-due-date" type="date" name="due_date" class="form-control" [(ngModel)]="dueDate" />
              </div>
              <div class="modal-footer">
                <button type="button" class="btn btn-light" (click)="close()">Cancel</button>
                <button type="submit" class="btn btn-accent" [disabled]="lines().length === 0">Submit Request</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    }
  `,
})
export class TeacherBorrowModalComponent {
  private readonly service = inject(TeacherDashboardService);
  private readonly cart = new BulkBorrowCart();

  readonly changed = output<string>();
  readonly isOpen = signal(false);
  readonly lines = signal<CartLine[]>([]);
  readonly error = signal('');
  dueDate = '';

  open(): void {
    this.error.set('');
    this.isOpen.set(true);
  }

  close(): void {
    this.isOpen.set(false);
  }

  addBook(book: CartBookInput, quantity = 1, barcode = ''): void {
    this.cart.addTitle(book, quantity, barcode);
    this.lines.set(this.cart.linesForDisplay());
  }

  remove(titleId: number): void {
    this.cart.removeTitle(titleId);
    this.lines.set(this.cart.linesForDisplay());
  }

  async submit(): Promise<void> {
    this.error.set('');
    try {
      const response = await this.service.borrowBulk(this.cart.items(), this.dueDate);
      this.cart.clear();
      this.lines.set([]);
      this.dueDate = '';
      this.close();
      this.changed.emit(response.message || 'Bulk borrow request submitted.');
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to submit bulk borrow.');
    }
  }
}
