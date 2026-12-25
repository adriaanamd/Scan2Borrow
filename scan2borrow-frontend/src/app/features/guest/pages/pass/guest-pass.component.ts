import { Component, inject, OnInit, signal } from '@angular/core';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { BarcodeComponent } from '../../../../shared/components/barcode/barcode.component';
import { GuestVisitor } from '../../models/guest.models';
import { GuestProfileService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-pass-page',
  imports: [AppShellComponent, BarcodeComponent],
  template: `
    <app-shell title="Government ID" role="guest">
      <div class="page-head">
        <div><h2>Government ID Pass</h2><p>Present this verified visitor ID at the circulation desk.</p></div>
      </div>

      @if (visitor(); as v) {
        <div class="libcard" style="max-width: 460px">
          <div class="libcard-top"><span>{{ v.id_type || 'Government ID' }}</span><span>S2B</span></div>
          <h3 class="h5 mb-2">{{ v.full_name || v.firstname || 'Visitor' }}</h3>
          <app-barcode elementId="id-barcode" [value]="v.id_barcode || ''" />
          <div class="libcard-id">{{ v.id_barcode || '—' }}</div>
        </div>
      } @else {
        <p class="text-muted">Loading visitor pass...</p>
      }
    </app-shell>
  `,
})
export class GuestPassComponent implements OnInit {
  private readonly service = inject(GuestProfileService);
  readonly visitor = signal<GuestVisitor | null>(null);

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { visitor?: GuestVisitor; user?: GuestVisitor };
      this.visitor.set(data.visitor || data.user || null);
    } catch {
      this.visitor.set(null);
    }
  }
}
