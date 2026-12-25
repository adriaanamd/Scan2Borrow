import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { formatDate } from '../../../../core/utils/formatters';
import { ReceiptService } from '../../services/student.services';

interface ReceiptItem {
  title: string;
  barcode?: string;
}

interface ReceiptData {
  transaction_code?: string;
  borrower_name?: string;
  borrow_date?: string;
  due_date?: string;
  items?: ReceiptItem[];
}

@Component({
  selector: 'app-receipt-page',
  template: `
    <div class="container py-4">
      <div class="card mx-auto p-4" style="max-width: 640px">
        <div class="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
          <div>
            <div class="text-uppercase small text-muted fw-bold">Scan2Borrow</div>
            <h1 class="h4 mb-0">Borrowing Receipt</h1>
          </div>
          <button type="button" class="btn btn-outline-primary btn-sm d-print-none" (click)="print()">Print</button>
        </div>

        @if (error()) {
          <div class="alert alert-danger mb-0">{{ error() }}</div>
        } @else if (receipt(); as r) {
          <dl class="row mb-3">
            <dt class="col-sm-4">Transaction Code</dt>
            <dd class="col-sm-8"><code>{{ r.transaction_code || code() }}</code></dd>
            <dt class="col-sm-4">Borrower</dt>
            <dd class="col-sm-8">{{ r.borrower_name || '—' }}</dd>
            <dt class="col-sm-4">Borrowed Date</dt>
            <dd class="col-sm-8">{{ fmtDate(r.borrow_date) }}</dd>
            <dt class="col-sm-4">Due Date</dt>
            <dd class="col-sm-8">{{ fmtDate(r.due_date) }}</dd>
          </dl>
          <h2 class="h6">Items</h2>
          <ul class="list-group">
            @for (item of r.items || []; track $index) {
              <li class="list-group-item d-flex justify-content-between">
                <span>{{ item.title }}</span>
                <code class="text-muted">{{ item.barcode || '' }}</code>
              </li>
            }
          </ul>
        } @else {
          <p class="text-muted mb-0">Loading receipt...</p>
        }
      </div>
    </div>
  `,
})
export class ReceiptComponent implements OnInit {
  private readonly service = inject(ReceiptService);
  private readonly route = inject(ActivatedRoute);

  readonly code = signal('');
  readonly receipt = signal<ReceiptData | null>(null);
  readonly error = signal('');

  ngOnInit(): void {
    const code = this.route.snapshot.queryParamMap.get('code') || '';
    if (code) void this.loadCode(code);
  }

  async loadCode(code: string): Promise<void> {
    this.code.set(code);
    this.error.set('');
    try {
      const response = await this.service.load(code);
      const data = (response.data || {}) as { receipt?: ReceiptData } & ReceiptData;
      this.receipt.set(data.receipt || data);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to load receipt.');
    }
  }

  print(): void {
    globalThis.print?.();
  }

  fmtDate = formatDate;
}
