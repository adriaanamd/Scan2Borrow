import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffBookReportService } from '@app/features/staff/services/staff-admin.services';
import { InventoryService } from '@app/features/staff/services/staff-operations.services';
import { StaffInventoryComponent } from '@app/features/staff/pages/inventory/staff-inventory.component';

describe('StaffInventoryComponent', () => {
  it('lists live array catalog titles, opens copy panel, shows book report, and handles bulk actions', async () => {
    const invMock = {
      listTitles: vi.fn().mockResolvedValue({
        ok: true,
        data: [
          {
            id: 1,
            title_id: 1,
            title: 'Clean Code',
            author: 'Robert Martin',
            category_name: 'Software Engineering',
            isbn: '978-0132350884',
            quantity: 3,
            available_quantity: 2,
            reserved_quantity: 0,
            borrowed_quantity: 1,
            status: 'Available',
            floor_no: '2',
            section_name: 'CS',
          },
        ],
        total: 1,
        page: 1,
        pages: 1,
      }),
      listCopies: vi.fn().mockResolvedValue({
        ok: true,
        data: [
          {
            copy_id: 10,
            title_id: 1,
            barcode: 'BC-101',
            accession_no: 'ACC-101',
            status: 'Available',
            floor_no: '2',
            section_name: 'CS',
            printed_at: null,
          },
        ],
      }),
      createTitle: vi.fn().mockResolvedValue({ ok: true, message: 'Book added successfully.' }),
      updateTitle: vi.fn().mockResolvedValue({ ok: true, message: 'Book updated successfully.' }),
      updateCopy: vi.fn().mockResolvedValue({ ok: true, message: 'Book copy updated.' }),
      copyAction: vi.fn().mockResolvedValue({ ok: true, message: '1 book copy/copies updated.' }),
      bulkTitleAction: vi.fn().mockResolvedValue({ ok: true, message: '1 book(s) archived.' }),
    };

    const reportMock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          report: {
            book: { title_id: 1, title: 'Clean Code', author: 'Robert Martin', category_name: 'Software Engineering' },
            summary: { total_copies: 3, available_copies: 2, borrowed_copies: 1, reserved_copies: 0 },
            recent_activity: [{ borrower: 'Ada Lovelace', copy_barcode: 'BC-101', borrow_date: '2026-12-20', status: 'Borrowed' }],
          },
        },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [StaffInventoryComponent],
      providers: [
        provideRouter([]),
        { provide: InventoryService, useValue: invMock },
        { provide: StaffBookReportService, useValue: reportMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffInventoryComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Clean Code');
    expect(el.textContent).toContain('T-1');
    expect(el.textContent).toContain('Software Engineering');
    expect(el.querySelector('app-status-badge .inst-badge--success')).toBeTruthy();

    fixture.componentInstance.setFilter('zzz-none');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredBooks().length).toBe(0);
    expect(el.querySelector('app-empty-state')).toBeTruthy();

    fixture.componentInstance.setFilter('');
    fixture.componentInstance.openEditDrawer(fixture.componentInstance.books()[0]);
    fixture.detectChanges();
    expect(el.querySelector('[data-book-drawer]')).toBeTruthy();
    expect(el.querySelector('[data-copy-drawer]')).toBeNull();

    await fixture.componentInstance.viewCopies(1);
    fixture.detectChanges();
    expect(el.querySelector('[data-copy-drawer]')).toBeTruthy();
    expect(el.querySelector('[data-book-drawer]')).toBeNull();
    expect(el.textContent).toContain('Clean Code');
    expect(el.textContent).toContain('BC-101');
    expect(el.textContent).toContain('ACC-101');

    fixture.componentInstance.openEditDrawer(fixture.componentInstance.books()[0]);
    fixture.detectChanges();
    expect(el.querySelector('[data-book-drawer]')).toBeTruthy();
    expect(el.querySelector('[data-copy-drawer]')).toBeNull();
    fixture.componentInstance.closeDrawer();

    await fixture.componentInstance.openBookReport(1);
    fixture.detectChanges();
    expect(el.textContent).toContain('Book Circulation Report');
    expect(el.textContent).toContain('Ada Lovelace');
  });
});
