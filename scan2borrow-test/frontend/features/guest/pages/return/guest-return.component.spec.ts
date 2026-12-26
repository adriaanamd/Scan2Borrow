import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestReturnService } from '@app/features/guest/services/guest.services';
import { GuestReturnComponent } from '@app/features/guest/pages/return/guest-return.component';

describe('GuestReturnComponent', () => {
  it('submits guest return requests for librarian review', async () => {
    const returnMock = { submit: vi.fn().mockResolvedValue({ ok: true, message: 'Return sent for review.' }) };
    await TestBed.configureTestingModule({
      imports: [GuestReturnComponent],
      providers: [
        provideRouter([]),
        { provide: GuestReturnService, useValue: returnMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Guest' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestReturnComponent);
    fixture.componentInstance.bookBarcode = 'BK-RET-1';
    await fixture.componentInstance.submit();
    expect(returnMock.submit).toHaveBeenCalledWith({ book_barcode: 'BK-RET-1' });
  });
});
