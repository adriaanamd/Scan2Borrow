import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { GuestBorrowRequestService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-borrow-request-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Request Borrow" role="guest">
      <div class="page-head">
        <div><h2>Borrow Request</h2><p>Submit a book barcode for librarian approval.</p></div>
      </div>

      @if (feedback()) {
        <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
          {{ feedback() }}
        </div>
      }

      <form class="soft-card" style="max-width: 560px" (ngSubmit)="submit()">
        <div class="mb-3">
          <label class="form-label fw-semibold" for="guest-book-barcode">Book Barcode</label>
          <input id="guest-book-barcode" name="book_barcode" class="form-control" placeholder="Enter or scan barcode" required [(ngModel)]="bookBarcode" />
        </div>
        <div class="mb-3">
          <label class="form-label fw-semibold" for="guest-borrow-notes">Notes (optional)</label>
          <textarea id="guest-borrow-notes" name="notes" class="form-control" rows="3" [(ngModel)]="notes"></textarea>
        </div>
        <button type="submit" class="btn btn-accent">Submit Borrow Request</button>
      </form>
    </app-shell>
  `,
})
export class GuestBorrowRequestComponent {
  private readonly service = inject(GuestBorrowRequestService);

  bookBarcode = '';
  notes = '';
  readonly feedback = signal('');
  readonly errorState = signal(false);

  async submit(): Promise<void> {
    try {
      const response = await this.service.submit({
        book_barcode: this.bookBarcode.trim(),
        notes: this.notes.trim(),
      });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Borrow request submitted.');
      this.bookBarcode = '';
      this.notes = '';
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to submit request.');
    }
  }
}
