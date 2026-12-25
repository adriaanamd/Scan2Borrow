import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffReportService } from '../../services/staff-admin.services';
import { ReportsComponent } from './reports.component';

describe('ReportsComponent', () => {
  it('loads report rows and computes CSV export URL', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { rows: [{ title: 'Algorithms', borrower: 'Ada', status: 'Borrowed' }] },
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

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Algorithms');
    expect(fixture.componentInstance.exportUrl()).toBe('/scan2borrow/api/staff/reports/export?type=borrowed');
  });
});
