import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestBorrowRequestService } from '@app/features/guest/services/guest.services';
import { GuestBorrowRequestComponent } from '@app/features/guest/pages/borrow-request/guest-borrow-request.component';

describe('GuestBorrowRequestComponent', () => {
  it('submits a guest borrow request with book barcode and notes', async () => {
    const borrowMock = { submit: vi.fn().mockResolvedValue({ ok: true, message: 'Request submitted.' }) };
    await TestBed.configureTestingModule({
      imports: [GuestBorrowRequestComponent],
      providers: [
        provideRouter([]),
        { provide: GuestBorrowRequestService, useValue: borrowMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Guest' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestBorrowRequestComponent);
    fixture.componentInstance.bookBarcode = 'BK-GUEST-1';
    fixture.componentInstance.notes = 'Thesis research';
    await fixture.componentInstance.submit();
    fixture.detectChanges();

    expect(borrowMock.submit).toHaveBeenCalledWith({ book_barcode: 'BK-GUEST-1', notes: 'Thesis research' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Request submitted.');
  });
});
