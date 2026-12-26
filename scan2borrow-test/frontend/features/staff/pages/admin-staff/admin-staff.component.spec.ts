import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { AdminStaffService, ProfileChangeRequestService } from '@app/features/staff/services/staff-admin.services';
import { AdminStaffComponent } from '@app/features/staff/pages/admin-staff/admin-staff.component';

describe('AdminStaffComponent', () => {
  it('renders live staff accounts, borrower promotion candidates, profile change requests, and college settings', async () => {
    const adminMock = {
      list: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          staff: [
            { id: 1, barcode: 'ADM-001', name: 'Head Librarian', role: 'admin', email: 'admin@bcc.edu', status: 'active' },
          ],
          borrowers: [
            { id: 22, barcode: 'STU-022', name: 'Grace Hopper', course: 'BSIT' },
          ],
        },
      }),
      courses: vi.fn().mockResolvedValue({ ok: true, data: { courses: [{ id: 1, name: 'BSIT', created_at: '2026-01-01' }] } }),
      addCourse: vi.fn().mockResolvedValue({ ok: true, message: 'Course added.' }),
      action: vi.fn().mockResolvedValue({ ok: true, message: 'Updated.' }),
    };
    const changeMock = {
      list: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          requests: [
            {
              id: 2,
              user_name: 'Ada Lovelace',
              barcode: 'STU-002',
              role: 'student',
              requested_at: '2026-12-25',
              original_values: { course: 'BSA' },
              requested_values: { course: 'BSIT' },
            },
          ],
        },
      }),
      action: vi.fn().mockResolvedValue({ ok: true, message: 'Approved.' }),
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
    await fixture.componentInstance.load();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Head Librarian');
    expect(el.textContent).toContain('ADM-001');
    expect(el.textContent).toContain('Grace Hopper');
    expect(el.textContent).toContain('Ada Lovelace');
    expect(el.textContent).toContain('course');

    // Review profile change modal
    fixture.componentInstance.openProfileChangeModal(fixture.componentInstance.requests()[0]);
    fixture.detectChanges();
    expect(el.textContent).toContain('BSA');
    expect(el.textContent).toContain('BSIT');

    // Switch to College Settings tab
    fixture.componentInstance.activeTab.set('college-settings');
    fixture.detectChanges();
    expect(el.textContent).toContain('BSIT');
    expect(el.textContent).toContain('Add course');
  });
});
