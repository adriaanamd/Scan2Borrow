import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ConfirmationService } from '@app/core/services/confirmation.service';
import { ReservationService } from '@app/core/services/reservation.service';
import { StudentSearchService } from '@app/features/student/services/student.services';
import { StudentSearchComponent } from '@app/features/student/pages/search/student-search.component';

describe('StudentSearchComponent', () => {
  let searchMock: {
    search: ReturnType<typeof vi.fn>;
    borrow: ReturnType<typeof vi.fn>;
    borrowBulk: ReturnType<typeof vi.fn>;
    lookupBarcode: ReturnType<typeof vi.fn>;
    trackSearch: ReturnType<typeof vi.fn>;
    recommendations: ReturnType<typeof vi.fn>;
  };
  let reservationMock: { list: ReturnType<typeof vi.fn>; join: ReturnType<typeof vi.fn> };
  let confirmMock: { confirm: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    globalThis.localStorage?.clear();
    searchMock = {
      search: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          total: 2,
          books: [
            {
              id: 1,
              title: 'Clean Architecture',
              author: 'Robert Martin',
              category_name: 'Computer Science',
              floor_no: '2',
              shelf_no: 'A1',
              available_quantity: 2,
              quantity: 3,
              barcode: 'BK-01',
              keywords: 'architecture, solid',
            },
            {
              id: 2,
              title: 'Compilers',
              author: 'Aho',
              category_name: 'Computer Science',
              floor_no: '3',
              available_quantity: 0,
              quantity: 1,
              borrowed_quantity: 1,
              barcode: 'BK-02',
            },
          ],
          categories: ['Computer Science'],
          floors: ['2', '3'],
        },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true, data: { message: 'Borrowed!', transaction_code: 'TXN-123' } }),
      borrowBulk: vi.fn().mockResolvedValue({ ok: true, data: { message: 'Bulk submitted!' } }),
      lookupBarcode: vi.fn().mockResolvedValue({
        ok: true,
        data: { copy_id: 9, title_id: 1, barcode: 'BK-01', status: 'Available', title: 'Clean Architecture', author: 'Robert Martin' },
      }),
      trackSearch: vi.fn().mockResolvedValue({ ok: true }),
      recommendations: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          personalized: true,
          books: [
            {
              id: 3,
              title: 'Pragmatic Programmer',
              author: 'Hunt & Thomas',
              category_name: 'Computer Science',
              keywords: 'architecture, craft',
              available_quantity: 1,
            },
          ],
        },
      }),
    };
    reservationMock = {
      list: vi.fn().mockResolvedValue({ ok: true, data: { holds: [] } }),
      join: vi.fn().mockResolvedValue({ ok: true, data: { message: 'Joined hold queue.' } }),
    };
    confirmMock = { confirm: vi.fn().mockResolvedValue(true) };

    await TestBed.configureTestingModule({
      imports: [StudentSearchComponent],
      providers: [
        provideRouter([]),
        { provide: StudentSearchService, useValue: searchMock },
        { provide: ReservationService, useValue: reservationMock },
        { provide: ConfirmationService, useValue: confirmMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada' }) } },
      ],
    }).compileComponents();
  });

  it('loads personalized recommendations, performs search with tracking, and supports holds', async () => {
    const fixture = TestBed.createComponent(StudentSearchComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.componentInstance.query = 'architecture';
    await fixture.componentInstance.runSearch(true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(searchMock.trackSearch).toHaveBeenCalledWith('architecture', 'student');
    expect(el.textContent).toContain('Recommended for you');
    expect(el.textContent).toContain('Pragmatic Programmer');
    expect(el.textContent).toContain('Clean Architecture');
    expect(el.textContent).toContain('Join Hold');
    expect(el.querySelector('[data-result-count]')?.textContent).toContain('2');
    expect(el.querySelector('[data-clear-filters]')).toBeTruthy();
    expect(el.querySelector('app-ui-icon[name="search"]')).toBeTruthy();

    await fixture.componentInstance.joinHold(2, 'Compilers');
    expect(confirmMock.confirm).toHaveBeenCalled();
    expect(reservationMock.join).toHaveBeenCalledWith('student', 2);
    expect(fixture.componentInstance.waitlistIds().has(2)).toBe(true);
  });

  it('filters client-side by floor, opens book detail drawer, and looks up barcodes', async () => {
    const fixture = TestBed.createComponent(StudentSearchComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.setFloor('2');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.displayedBooks().map((b) => b.id)).toEqual([1]);

    const first = fixture.componentInstance.displayedBooks()[0];
    fixture.componentInstance.openDetail(first, 'Topic match: "architecture"');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Where to find it');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('More like this');

    fixture.componentInstance.barcodeQuery = 'BK-01';
    await fixture.componentInstance.lookupByBarcode();
    expect(searchMock.lookupBarcode).toHaveBeenCalledWith('BK-01', 'student');
    expect(fixture.componentInstance.barcodeResult()?.title).toBe('Clean Architecture');
  });
});
