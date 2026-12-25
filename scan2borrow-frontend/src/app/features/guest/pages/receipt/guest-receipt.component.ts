import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { GuestReceiptService } from '../../services/guest.services';

interface GuestReceiptData {
  id?: number | string;
  title?: string;
  visitor_name?: string;
  borrow_date?: string;
  due_date?: string;
  status?: string;
}

@Component({
  selector: 'app-guest-receipt-page',
  template: `
    <div class="container py-4">
      <div class="card mx-auto p-4" style="max-width: 600px">
        <div class="d-flex justify-content-between align-items-start border-bottom pb-3 mb-3">
          <div>
            <div class="text-uppercase small text-muted fw-bold">Scan2Borrow Guest</div>
            <h1 class="h4 mb-0">Visitor Receipt</h1>
          </div>
          <button type="button" class="btn btn-outline-primary btn-sm d-print-none" (click)="print()">Print</button>
        </div>

        @if (receipt(); as r) {
          <dl class="row mb-0">
            <dt class="col-sm-4">Visitor</dt><dd class="col-sm-8">{{ r.visitor_name || '—' }}</dd>
            <dt class="col-sm-4">Book</dt><dd class="col-sm-8">{{ r.title || '—' }}</dd>
            <dt class="col-sm-4">Status</dt><dd class="col-sm-8">{{ r.status || '—' }}</dd>
            <dt class="col-sm-4">Due Date</dt><dd class="col-sm-8">{{ r.due_date || '—' }}</dd>
          </dl>
        } @else {
          <p class="text-muted mb-0">Loading receipt...</p>
        }
      </div>
    </div>
  `,
})
export class GuestReceiptComponent implements OnInit {
  private readonly service = inject(GuestReceiptService);
  private readonly route = inject(ActivatedRoute);
  readonly receipt = signal<GuestReceiptData | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.queryParamMap.get('id');
    if (id) void this.load(id);
  }

  async load(id: string): Promise<void> {
    try {
      const response = await this.service.load(id);
      const data = (response.data || {}) as { receipt?: GuestReceiptData } & GuestReceiptData;
      this.receipt.set(data.receipt || data);
    } catch {
      this.receipt.set(null);
    }
  }

  print(): void {
    globalThis.print?.();
  }
}
