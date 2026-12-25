import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffCirculationService } from '../../services/staff-operations.services';
import { StaffCirculationComponent } from './staff-circulation.component';

describe('StaffCirculationComponent', () => {
  it('looks up borrowers by barcode, queues copy barcodes, and checks out loans', async () => {
    const circMock = {
      lookupStudent: vi.fn().mockResolvedValue({
        ok: true,
        data: { borrower: { id: 12, full_name: 'Ada Lovelace', barcode: 'STU-012' }, active_loans: [] },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true, message: 'Checkout complete.' }),
      returnBooks: vi.fn().mockResolvedValue({ ok: true, message: 'Return complete.' }),
      decideBorrowing: vi.fn().mockResolvedValue({ ok: true }),
      decideReturn: vi.fn().mockResolvedValue({ ok: true }),
    };
    await TestBed.configureTestingModule({
      imports: [StaffCirculationComponent],
      providers: [
        provideRouter([]),
        { provide: StaffCirculationService, useValue: circMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffCirculationComponent);
    fixture.componentInstance.borrowerBarcode = 'STU-012';
    await fixture.componentInstance.lookupBorrower();
    fixture.componentInstance.bookBarcode = 'BK-100';
    fixture.componentInstance.addBookBarcode();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Ada Lovelace');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('BK-100');
    expect((fixture.nativeElement as HTMLElement).querySelector('[data-queue-count]')?.textContent?.trim()).toBe('1');

    fixture.componentInstance.clearQueue();
    fixture.detectChanges();
    expect(fixture.componentInstance.queuedBarcodes().length).toBe(0);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-empty-state')).toBeTruthy();

    fixture.componentInstance.bookBarcode = 'BK-100';
    fixture.componentInstance.addBookBarcode();
    await fixture.componentInstance.checkout();
    expect(circMock.borrow).toHaveBeenCalledWith({
      borrowerBarcode: 'STU-012',
      bookBarcodes: ['BK-100'],
      dueDate: '',
    });
  });
});
