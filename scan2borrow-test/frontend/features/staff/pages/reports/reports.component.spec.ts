import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StaffReportService } from '@app/features/staff/services/staff-admin.services';
import { ReportsComponent } from '@app/features/staff/pages/reports/reports.component';

describe('ReportsComponent', () => {
  it('renders live report headers, rows, categories, pagination, and CSV export URL', async () => {
    const sampleRows = Array.from({ length: 12 }, (_, index) => [
      `TX-${index + 1}`,
      `Borrower ${index + 1}`,
      `STU-${index + 1}`,
      index === 0 ? 'Algorithms' : `Book ${index + 1}`,
      1,
      '2026-12-01',
      '2026-12-08',
      '',
      'Borrowed',
      '0.00',
    ]);
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          report: {
            label: 'Borrowed Books',
            headers: ['Code', 'Borrower', 'ID', 'Book', 'Quantity', 'Borrowed', 'Due', 'Returned', 'Status', 'Fine'],
            data: sampleRows,
          },
          categories: ['Computer Science', 'Mathematics'],
        },
      }),
      exportUrl: vi.fn(() => '/scan2borrow/api/staff/reports/export?type=borrowed'),
      printUrl: vi.fn(() => '/scan2borrow/staff/reports?type=borrowed&print=1'),
    };
    await TestBed.configureTestingModule({
      imports: [ReportsComponent],
      providers: [
        provideRouter([]),
        { provide: StaffReportService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReportsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Borrowed Books');
    expect(el.textContent).toContain('Algorithms');
    expect(el.textContent).toContain('Computer Science');
    expect(el.textContent).toContain('12 records');
    expect(el.textContent).toContain('1–10 of 12');
    expect(el.querySelectorAll('#staff-report-table tbody tr').length).toBe(10);

    fixture.componentInstance.goToPage(2);
    fixture.detectChanges();
    expect(el.textContent).toContain('11–12 of 12');
    expect(el.querySelectorAll('#staff-report-table tbody tr').length).toBe(2);
    expect(fixture.componentInstance.exportUrl()).toBe('/scan2borrow/api/staff/reports/export?type=borrowed');
  });
});
