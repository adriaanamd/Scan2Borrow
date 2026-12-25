import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { StudentSearchService } from '../../../student/services/student.services';
import { TeacherBorrowComponent } from './teacher-borrow.component';

describe('TeacherBorrowComponent', () => {
  it('renders the faculty catalog view reusing StudentSearchComponent with teacher role', async () => {
    await TestBed.configureTestingModule({
      imports: [TeacherBorrowComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Dr. Turing' }) } },
        { provide: ReservationService, useValue: { join: vi.fn().mockResolvedValue({ ok: true }) } },
        {
          provide: StudentSearchService,
          useValue: {
            search: vi.fn().mockResolvedValue({ ok: true, data: { books: [] } }),
            borrow: vi.fn().mockResolvedValue({ ok: true }),
            trackSearch: vi.fn().mockResolvedValue({ ok: true }),
            recommendations: vi.fn().mockResolvedValue({ ok: true, data: { books: [] } }),
          },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherBorrowComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Faculty library');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Borrow Books');
  });
});
