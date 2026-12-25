import { Component, HostListener, inject } from '@angular/core';
import { ConfirmationService } from '../../../core/services/confirmation.service';

@Component({
  selector: 'app-confirm-modal',
  template: `
    @if (confirmation.state(); as modal) {
      <div
        id="scan2borrow-confirmation-modal"
        class="modal fade show d-block"
        style="background: rgba(16, 47, 82, 0.45); z-index: 1080"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="scan2borrow-confirmation-title"
        aria-describedby="scan2borrow-confirmation-message"
        data-confirm-modal="true"
        (click)="onBackdropClick($event)"
      >
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header">
              <h2 class="modal-title h5" id="scan2borrow-confirmation-title" data-confirm-title="true">
                {{ modal.title }}
              </h2>
              <button
                type="button"
                class="btn-close btn-close-white"
                aria-label="Close"
                data-confirm-cancel="true"
                [disabled]="modal.processing"
                (click)="confirmation.cancel()"
              ></button>
            </div>
            <div class="modal-body">
              <p class="mb-0" id="scan2borrow-confirmation-message" data-confirm-message-target="true">
                {{ modal.message }}
              </p>
            </div>
            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-light"
                data-confirm-cancel="true"
                [disabled]="modal.processing"
                (click)="confirmation.cancel()"
              >
                Cancel
              </button>
              <button
                type="button"
                class="btn {{ modal.confirmClass }}"
                data-confirm-confirm="true"
                [disabled]="modal.processing"
                (click)="confirmation.accept()"
              >
                {{ modal.processing ? 'Processing…' : modal.confirmLabel }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmModalComponent {
  readonly confirmation = inject(ConfirmationService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.confirmation.state()) {
      this.confirmation.cancel();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.confirmation.cancel();
    }
  }
}
