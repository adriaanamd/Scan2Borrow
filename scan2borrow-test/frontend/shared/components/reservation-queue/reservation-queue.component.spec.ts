import { TestBed } from '@angular/core/testing';
import { ReservationService } from '@app/core/services/reservation.service';
import { ReservationQueueComponent } from '@app/shared/components/reservation-queue/reservation-queue.component';

describe('ReservationQueueComponent', () => {
  it('loads holds, displays queue positions, and invokes claim/cancel actions', async () => {
    const reservationMock = {
      list: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          holds: [
            {
              id: 5,
              title: 'Design Patterns',
              author: 'GoF',
              queue_position: 1,
              status: 'offered',
              status_label: 'Ready to claim',
              hold_expires_at: '2026-12-26 17:00',
            },
          ],
        },
      }),
      action: vi.fn().mockResolvedValue({ ok: true }),
    };

    await TestBed.configureTestingModule({
      imports: [ReservationQueueComponent],
      providers: [{ provide: ReservationService, useValue: reservationMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReservationQueueComponent);
    fixture.componentRef.setInput('role', 'student');
    await fixture.componentInstance.load();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Design Patterns');
    expect(el.textContent).toContain('Queue 01');
    expect(el.textContent).toContain('Claim hold');

    await fixture.componentInstance.act(5, 'claim');
    expect(reservationMock.action).toHaveBeenCalledWith('student', 5, 'claim');
  });
});
