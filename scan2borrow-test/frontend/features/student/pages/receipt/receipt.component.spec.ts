import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReceiptService } from '@app/features/student/services/student.services';
import { ReceiptComponent } from '@app/features/student/pages/receipt/receipt.component';

describe('ReceiptComponent', () => {
  it('loads and displays borrowing receipt details', async () => {
    const receiptMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          receipt: {
            transaction_code: 'TXN-901',
            borrower_name: 'Ada Lovelace',
            borrow_date: '2026-12-20',
            due_date: '2026-12-27',
            items: [{ title: 'Algorithms', barcode: 'BK-77' }],
          },
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [ReceiptComponent],
      providers: [provideRouter([]), { provide: ReceiptService, useValue: receiptMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReceiptComponent);
    await fixture.componentInstance.loadCode('TXN-901');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(receiptMock.load).toHaveBeenCalledWith('TXN-901');
    expect(el.textContent).toContain('TXN-901');
    expect(el.textContent).toContain('Ada Lovelace');
    expect(el.textContent).toContain('Algorithms');
  });
});
