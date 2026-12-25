import { Component, input, output } from '@angular/core';
import { BookCopy } from '../models/staff.models';

@Component({
  selector: 'app-copy-panel',
  template: `
    <section class="table-card">
      <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h4 class="h6 mb-0">Physical Copies</h4>
        <button type="button" class="btn btn-sm btn-outline-primary" (click)="printUnprinted.emit()">
          Export Unprinted Barcodes
        </button>
      </div>
      @if (copies().length === 0) {
        <p class="text-muted mb-0">No physical copies recorded.</p>
      } @else {
        <div class="table-responsive">
          <table class="table table-sm align-middle mb-0">
            <thead><tr><th>Barcode</th><th>Accession</th><th>Status</th><th>Location</th><th>Printed</th></tr></thead>
            <tbody>
              @for (copy of copies(); track copy.id) {
                <tr>
                  <td><code>{{ copy.barcode }}</code></td>
                  <td>{{ copy.accession_number || '—' }}</td>
                  <td><span class="badge bg-light text-dark border">{{ copy.status }}</span></td>
                  <td>{{ copy.location || '—' }}</td>
                  <td>{{ copy.is_printed ? 'Printed' : 'Unprinted' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class CopyPanelComponent {
  readonly copies = input<BookCopy[]>([]);
  readonly printUnprinted = output<void>();
}
