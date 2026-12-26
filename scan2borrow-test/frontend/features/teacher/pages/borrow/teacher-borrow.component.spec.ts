import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ReservationService } from '@app/core/services/reservation.service';
import { StudentSearchService } from '@app/features/student/services/student.services';
import { TeacherBorrowComponent } from '@app/features/teacher/pages/borrow/teacher-borrow.component';

describe('TeacherBorrowComponent', () => {
  it('uses teacher-scoped endpoints, defaults to list view, and submits bulk borrow cart', async () => {
    globalThis.localStorage?.clear();
    const searchMock = {
      search: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          total: 1,
          books: [
            {
              id: 10,
              title: 'Calculus Vol. 1',
              author: 'Stewart',
              category_name: 'Mathematics',
              available_quantity: 5,
              quantity: 5,
            },
          ],
          categories: ['Mathematics'],
        },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true }),
      borrowBulk: vi.fn().mockResolvedValue({
        ok: true,
        data: { message: 'Bulk borrow submitted.', transaction_code: 'TXN-BULK-1' },
      }),
      lookupBarcode: vi.fn().mockResolvedValue({ ok: true, data: null }),
      trackSearch: vi.fn().mockResolvedValue({ ok: true }),
      recommendations: vi.fn().mockResolvedValue({ ok: true, data: { books: [], personalized: false } }),
    };

    await TestBed.configureTestingModule({
      imports: [TeacherBorrowComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Dr. Turing' }) } },
        {
          provide: ReservationService,
          useValue: {
            list: vi.fn().mockResolvedValue({ ok: true, data: { holds: [] } }),
            join: vi.fn().mockResolvedValue({ ok: true }),
          },
        },
        { provide: StudentSearchService, useValue: searchMock },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherBorrowComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.teacher-search-page')).toBeTruthy();
    expect(el.querySelector('.teacher-library-page')).toBeTruthy();
    expect(el.querySelector('.student-search-page')).toBeNull();
    expect(el.querySelector('.student-library-page')).toBeNull();
    expect(el.textContent).toContain('Faculty library');
    expect(el.textContent).toContain('Borrow Books');
    expect(searchMock.search).toHaveBeenCalledWith(expect.anything(), 'teacher');
    expect(searchMock.recommendations).toHaveBeenCalledWith('teacher');
    // Faculty default view is scannable list table
    expect(el.querySelector('table.opac-table')).toBeTruthy();

    // Add 3 copies to cart & submit via teacher bulk borrow
    const addBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('+ Cart'));
    addBtn?.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('1 copy across 1 title');

    const reviewBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Review & Submit'));
    reviewBtn?.click();
    fixture.detectChanges();
    const submitBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Submit Borrow Request'));
    submitBtn?.click();
    await fixture.whenStable();

    expect(searchMock.borrowBulk).toHaveBeenCalledWith(
      [{ title_id: 10, quantity: 1, barcodes: [] }],
      '',
      'teacher',
    );
  });
});
