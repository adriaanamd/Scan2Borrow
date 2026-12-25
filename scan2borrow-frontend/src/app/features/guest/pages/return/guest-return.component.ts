import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { GuestReturnService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-return-page',
  imports: [FormsModule, AppShellComponent],
  template: `
    <app-shell title="Return a Book" role="guest">
      <div class="page-head">
        <div><h2>Return Request</h2><p>Submit a borrowed book barcode for staff inspection and return approval.</p></div>
      </div>

      @if (feedback()) {
        <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
          {{ feedback() }}
        </div>
      }

      <form class="soft-card" style="max-width: 560px" (ngSubmit)="submit()">
        <div class="mb-3">
          <label class="form-label fw-semibold" for="guest-ret-barcode">Book Barcode</label>
          <input id="guest-ret-barcode" name="book_barcode" class="form-control" required [(ngModel)]="bookBarcode" />
        </div>
        <button type="submit" class="btn btn-primary">Submit Return Request</button>
      </form>
    </app-shell>
  `,
})
export class GuestReturnComponent {
  private readonly service = inject(GuestReturnService);
  bookBarcode = '';
  readonly feedback = signal('');
  readonly errorState = signal(false);

  async submit(): Promise<void> {
    try {
      const response = await this.service.submit({ book_barcode: this.bookBarcode.trim() });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Return request submitted.');
      this.bookBarcode = '';
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to submit return request.');
    }
  }
}
