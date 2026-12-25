import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { BarcodeComponent } from '../../../../shared/components/barcode/barcode.component';

interface BarcodeLabel {
  barcode: string;
  title?: string;
}

@Component({
  selector: 'app-barcodes-page',
  imports: [BarcodeComponent],
  template: `
    <div class="barcodes-page container py-4">
      <div class="d-flex justify-content-between align-items-center mb-4 d-print-none">
        <div>
          <h1 class="h4 mb-0">Printable Barcodes</h1>
          <p class="text-muted small mb-0">Choose Save as PDF in the print dialog to export barcode labels.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="print()">Print / Save PDF</button>
      </div>

      @if (labels().length === 0) {
        <p class="text-muted">No barcode labels available for this batch.</p>
      } @else {
        <div class="row g-3">
          @for (label of labels(); track label.barcode) {
            <div class="col-6 col-md-4 col-lg-3">
              <div class="card p-3 text-center barcode-label">
                <div class="small fw-semibold text-truncate mb-1">{{ label.title || 'Scan2Borrow' }}</div>
                <app-barcode [value]="label.barcode" [height]="48" [width]="1.6" />
                <code class="fs-6 mt-1">{{ label.barcode }}</code>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class BarcodesComponent implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly route = inject(ActivatedRoute);
  readonly labels = signal<BarcodeLabel[]>([]);

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('batch_id') || this.route.snapshot.queryParamMap.get('title_id');
    if (id) void this.loadBatch(id);
  }

  async loadBatch(id: string): Promise<void> {
    try {
      const response = await this.api.get<{ labels?: BarcodeLabel[]; copies?: BarcodeLabel[] }>(
        '/scan2borrow/api/book-copies/print',
        { batch_id: id },
      );
      const data = response.data ?? {};
      this.labels.set(data.labels || data.copies || []);
    } catch {
      this.labels.set([]);
    }
  }

  print(): void {
    globalThis.print?.();
  }
}
