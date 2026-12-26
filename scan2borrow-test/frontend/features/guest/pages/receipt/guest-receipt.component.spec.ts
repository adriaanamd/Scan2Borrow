import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GuestReceiptService } from '@app/features/guest/services/guest.services';
import { GuestReceiptComponent } from '@app/features/guest/pages/receipt/guest-receipt.component';

describe('GuestReceiptComponent', () => {
  it('loads and renders guest borrowing receipt', async () => {
    const receiptMock = {
      load: vi.fn().mockResolvedValue({ ok: true, data: { receipt: { id: 9, title: 'Rizal Works', visitor_name: 'Maria' } } }),
    };
    await TestBed.configureTestingModule({
      imports: [GuestReceiptComponent],
      providers: [provideRouter([]), { provide: GuestReceiptService, useValue: receiptMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestReceiptComponent);
    await fixture.componentInstance.load('9');
    fixture.detectChanges();

    expect(receiptMock.load).toHaveBeenCalledWith('9');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Rizal Works');
  });
});
