import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { AdminStaffService, ProfileChangeRequestService } from '../../services/staff-admin.services';
import { AdminStaffComponent } from './admin-staff.component';

describe('AdminStaffComponent', () => {
  it('lists staff accounts, courses, and profile change requests', async () => {
    const adminMock = {
      list: vi.fn().mockResolvedValue({ ok: true, data: { staff: [{ id: 1, full_name: 'ADMIN001', role: 'admin' }] } }),
      courses: vi.fn().mockResolvedValue({ ok: true, data: { courses: [{ id: 1, name: 'BSIT' }] } }),
      addCourse: vi.fn().mockResolvedValue({ ok: true, message: 'Course added.' }),
      action: vi.fn().mockResolvedValue({ ok: true }),
    };
    const changeMock = {
      list: vi.fn().mockResolvedValue({ ok: true, data: { requests: [{ id: 2, borrower_name: 'Ada', status: 'pending' }] } }),
      action: vi.fn().mockResolvedValue({ ok: true }),
    };
    await TestBed.configureTestingModule({
      imports: [AdminStaffComponent],
      providers: [
        provideRouter([]),
        { provide: AdminStaffService, useValue: adminMock },
        { provide: ProfileChangeRequestService, useValue: changeMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(AdminStaffComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('ADMIN001');
    expect(text).toContain('BSIT');
    expect(text).toContain('Ada');
  });
});
