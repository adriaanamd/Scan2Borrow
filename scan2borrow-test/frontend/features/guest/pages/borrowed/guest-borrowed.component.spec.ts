import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestBorrowedService } from '@app/features/guest/services/guest.services';
import { GuestBorrowedComponent } from '@app/features/guest/pages/borrowed/guest-borrowed.component';

describe('GuestBorrowedComponent', () => {
  it('lists currently borrowed guest books', async () => {
    const borrowedMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { loans: [{ id: 5, title: 'Physics 101', due_date: '2026-12-30', status: 'Borrowed' }] },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [GuestBorrowedComponent],
      providers: [
        provideRouter([]),
        { provide: GuestBorrowedService, useValue: borrowedMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Guest' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestBorrowedComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Physics 101');
  });
});
