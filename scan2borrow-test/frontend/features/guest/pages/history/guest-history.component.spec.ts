import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { GuestHistoryService } from '@app/features/guest/services/guest.services';
import { GuestHistoryComponent } from '@app/features/guest/pages/history/guest-history.component';

describe('GuestHistoryComponent', () => {
  it('loads and displays guest borrowing history', async () => {
    const historyMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { history: [{ id: 8, title: 'Noli Me Tangere', status: 'Returned', borrow_date: '2026-12-01' }] },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [GuestHistoryComponent],
      providers: [
        provideRouter([]),
        { provide: GuestHistoryService, useValue: historyMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Guest' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestHistoryComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Noli Me Tangere');
  });
});
