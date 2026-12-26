import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffBookReportService } from '@app/features/staff/services/staff-admin.services';
import { StaffCirculationService } from '@app/features/staff/services/staff-operations.services';
import { StaffCirculationComponent } from '@app/features/staff/pages/circulation/staff-circulation.component';

describe('StaffCirculationComponent', () => {
  it('loads borrower profile, summary, requests, history, handles borrow checkout and multi-select return', async () => {
    const circMock = {
      lookupStudent: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          borrower: {
            id: 12,
            name: 'Ada Lovelace',
            barcode: 'STU-012',
            role: 'student',
            course: 'BSIT',
            year_level: '3',
            status: 'active',
          },
          active_loans: [
            { id: 50, loan_key: 'normalized:50', storage: 'normalized', title: 'Compilers', copy_barcode: 'BK-500', due_date: '2026-12-30' },
          ],
          requested_books: [
            { id: 9, request_type: 'borrow', title: 'Operating Systems', author: 'Tanenbaum', due_date: '2026-12-28' },
            { id: 10, request_type: 'return', type: 'student', title: 'Networks', due_date: '2026-12-22' },
          ],
          history: [
            { id: 1, title: 'Algorithms', author: 'CLRS', borrow_date: '2026-12-01', return_date: '2026-12-10', status: 'Returned' },
            { id: 2, title: 'Compilers', author: 'Aho', borrow_date: '2026-12-20', due_date: '2026-12-30', status: 'Borrowed' },
          ],
          summary: { active: 1, returned: 1, overdue: 0, total_fine: 0 },
        },
      }),
      borrow: vi.fn().mockResolvedValue({ ok: true, message: 'Checkout complete.' }),
      returnBooks: vi.fn().mockResolvedValue({ ok: true, message: 'Return complete.' }),
      decideBorrowing: vi.fn().mockResolvedValue({ ok: true, message: 'Approved.' }),
      decideReturn: vi.fn().mockResolvedValue({ ok: true, message: 'Return approved.' }),
    };

    const reportMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          report: {
            book: { title_id: 3, title: 'Compilers', author: 'Aho', category_name: 'CS' },
            summary: { total_copies: 2, available_copies: 1, borrowed_copies: 1, reserved_copies: 0 },
            history: [],
          },
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [StaffCirculationComponent],
      providers: [
        provideRouter([]),
        { provide: StaffCirculationService, useValue: circMock },
        { provide: StaffBookReportService, useValue: reportMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffCirculationComponent);
    fixture.componentInstance.borrowerBarcode = 'STU-012';
    await fixture.componentInstance.lookupBorrower();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Ada Lovelace');
    expect(el.textContent).toContain('BSIT');
    expect(el.textContent).toContain('Operating Systems');
    expect(el.textContent).toContain('Networks');

    // History filter
    fixture.componentInstance.historyFilter.set('returned');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredHistory().length).toBe(1);

    // Return request reject requires note
    await fixture.componentInstance.decideRequest({ id: 10, request_type: 'return', type: 'student' }, 'reject');
    expect(circMock.decideReturn).not.toHaveBeenCalled();

    // Borrow queue + checkout
    fixture.componentInstance.bookBarcode = 'BK-100';
    fixture.componentInstance.addBookBarcode();
    fixture.detectChanges();
    expect(el.querySelector('[data-queue-count]')?.textContent?.trim()).toBe('1');
    fixture.componentInstance.clearQueue();
    fixture.detectChanges();
    expect(fixture.componentInstance.queuedBarcodes().length).toBe(0);
    expect(el.querySelector('app-empty-state')).toBeTruthy();

    fixture.componentInstance.bookBarcode = 'BK-100';
    fixture.componentInstance.addBookBarcode();
    await fixture.componentInstance.checkout();
    expect(circMock.borrow).toHaveBeenCalledWith({
      borrowerBarcode: 'STU-012',
      bookBarcodes: ['BK-100'],
      dueDate: '',
    });

    // Return mode barcode scan + returnSelected passes copyBarcodes
    fixture.componentInstance.mode.set('return');
    fixture.componentInstance.returnBarcode = 'BK-500';
    fixture.componentInstance.selectReturnByBarcode();
    await fixture.componentInstance.returnSelected();
    expect(circMock.returnBooks).toHaveBeenCalledWith({
      borrowerId: 12,
      loanIds: [50],
      copyBarcodes: ['BK-500'],
    });
  });
});
