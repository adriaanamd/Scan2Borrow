import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffOverdueService } from '../../services/staff-admin.services';
import { OverdueComponent } from './overdue.component';

describe('OverdueComponent', () => {
  it('loads and displays overdue loans with peso fines', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { overdue: [{ id: 9, borrower_name: 'Ana Reyes', title: 'Biology', due_date: '2026-12-01', fine_amount: 45 }] },
      }),
    };
    await TestBed.configureTestingModule({
      imports: [OverdueComponent],
      providers: [
        provideRouter([]),
        { provide: StaffOverdueService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(OverdueComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('Ana Reyes');
    expect(text).toContain('\u20B145.00');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-status-badge .inst-badge--danger')).toBeTruthy();
  });
});
