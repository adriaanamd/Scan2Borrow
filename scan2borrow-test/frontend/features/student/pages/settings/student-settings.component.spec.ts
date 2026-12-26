import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StudentSettingsService } from '@app/features/student/services/student.services';
import { StudentSettingsComponent } from '@app/features/student/pages/settings/student-settings.component';

describe('StudentSettingsComponent', () => {
  it('loads profile and submits profile change approval request', async () => {
    const settingsMock = {
      profile: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          user: { firstname: 'Ada', lastname: 'Lovelace', email: 'ada@example.com', contact_no: '09170000001', course: 'BSIT', year_level: 3 },
          pending_requests: [{ id: 3, status: 'pending', submitted_at: '2026-12-24' }],
        },
      }),
      submitProfile: vi.fn().mockResolvedValue({ ok: true, message: 'Change request submitted for approval.' }),
    };

    await TestBed.configureTestingModule({
      imports: [StudentSettingsComponent],
      providers: [
        provideRouter([]),
        { provide: StudentSettingsService, useValue: settingsMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada Lovelace' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StudentSettingsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-page="student-settings"]')).not.toBeNull();
    expect(host.querySelector('.student-library-page .student-library-masthead')).not.toBeNull();
    expect(host.querySelector('.profile-request-card')).not.toBeNull();
    expect(host.querySelector('.profile-request-status .inst-badge--warning')).not.toBeNull();

    expect(fixture.componentInstance.form.firstname).toBe('Ada');
    expect(host.textContent).toContain('pending');

    await fixture.componentInstance.submit();
    fixture.detectChanges();
    expect(settingsMock.submitProfile).toHaveBeenCalled();
    expect(host.textContent).toContain('submitted for approval');
  });
});
