import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { StudentSearchService } from '../../services/student.services';
import { StudentSearchComponent } from './student-search.component';

describe('StudentSearchComponent', () => {
  let searchMock: {
    search: ReturnType<typeof vi.fn>;
    borrow: ReturnType<typeof vi.fn>;
    trackSearch: ReturnType<typeof vi.fn>;
    recommendations: ReturnType<typeof vi.fn>;
  };
  let reservationMock: { join: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    searchMock = {
      search: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          books: [
            { id: 1, title: 'Clean Architecture', author: 'Robert Martin', available_quantity: 2, quantity: 3, barcode: 'BK-01' },
            { id: 2, title: 'Compilers', author: 'Aho', available_quantity: 0, quantity: 1, barcode: 'BK-02' },
          ],
          categories: ['Computer Science'],
        },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true, message: 'Borrowed!' }),
      trackSearch: vi.fn().mockResolvedValue({ ok: true }),
      recommendations: vi.fn().mockResolvedValue({
        ok: true,
        data: { books: [{ id: 3, title: 'Pragmatic Programmer', author: 'Hunt & Thomas', available_quantity: 1 }] },
      }),
    };
    reservationMock = { join: vi.fn().mockResolvedValue({ ok: true, message: 'Joined hold queue.' }) };

    await TestBed.configureTestingModule({
      imports: [StudentSearchComponent],
      providers: [
        provideRouter([]),
        { provide: StudentSearchService, useValue: searchMock },
        { provide: ReservationService, useValue: reservationMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada' }) } },
      ],
    }).compileComponents();
  });

  it('loads recommendations, performs search with tracking, and renders book actions', async () => {
    const fixture = TestBed.createComponent(StudentSearchComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.query = 'architecture';
    await fixture.componentInstance.runSearch(true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(searchMock.trackSearch).toHaveBeenCalledWith('architecture');
    expect(el.textContent).toContain('Pragmatic Programmer');
    expect(el.textContent).toContain('Clean Architecture');
    expect(el.textContent).toContain('Join Hold');
    expect(el.querySelector('[data-result-count]')?.textContent).toContain('2');
    expect(el.querySelector('[data-clear-filters]')).toBeTruthy();
    expect(el.querySelector('app-ui-icon[name="search"]')).toBeTruthy();

    await fixture.componentInstance.joinHold(2);
    expect(reservationMock.join).toHaveBeenCalledWith('student', 2);
  });
});
