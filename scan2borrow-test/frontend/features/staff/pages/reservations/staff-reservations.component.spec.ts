import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffReservationService } from '@app/features/staff/services/staff-admin.services';
import { StaffReservationsComponent } from '@app/features/staff/pages/reservations/staff-reservations.component';

describe('StaffReservationsComponent', () => {
  it('lists reservation holds and fulfils a hold', async () => {
    const mock = {
      list: vi.fn().mockResolvedValue({
        ok: true,
        data: { reservations: [{ id: 3, title: 'SICP', borrower_name: 'Ada', status: 'claimed', queue_position: 1 }] },
      }),
      fulfil: vi.fn().mockResolvedValue({ ok: true, message: 'Hold fulfilled.' }),
    };
    await TestBed.configureTestingModule({
      imports: [StaffReservationsComponent],
      providers: [
        provideRouter([]),
        { provide: StaffReservationService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffReservationsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('SICP');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-status-badge .inst-badge--primary')).toBeTruthy();
    await fixture.componentInstance.fulfil(3);
    expect(mock.fulfil).toHaveBeenCalledWith(3);
  });
});
