import { Component, input, output } from '@angular/core';
import { BorrowerSummary } from '../models/staff.models';

@Component({
  selector: 'app-borrower-lookup-modal',
  template: `
    @if (open()) {
      <div class="modal fade show d-block" style="background: rgba(16, 47, 82, 0.45)" role="dialog" aria-modal="true">
        <div class="modal-dialog modal-dialog-centered modal-lg">
          <div class="modal-content">
            <div class="modal-header">
              <h5 class="modal-title">Select Borrower</h5>
              <button type="button" class="btn-close" aria-label="Close" (click)="closed.emit()"></button>
            </div>
            <div class="modal-body">
              @if (results().length === 0) {
                <p class="text-muted mb-0">No matching borrowers found.</p>
              } @else {
                <ul class="list-group">
                  @for (borrower of results(); track borrower.id) {
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                      <div>
                        <strong>{{ borrower.full_name || borrower.name }}</strong>
                        <div class="small text-muted">{{ borrower.barcode }}</div>
                      </div>
                      <button
                        type="button"
                        class="btn btn-sm btn-primary"
                        data-select-borrower="true"
                        (click)="selected.emit(borrower)"
                      >
                        Select
                      </button>
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class BorrowerLookupModalComponent {
  readonly open = input<boolean>(false);
  readonly results = input<BorrowerSummary[]>([]);
  readonly selected = output<BorrowerSummary>();
  readonly closed = output<void>();
}
