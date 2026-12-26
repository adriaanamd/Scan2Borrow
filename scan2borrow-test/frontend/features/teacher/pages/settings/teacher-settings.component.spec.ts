import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { TeacherSettingsService } from '@app/features/teacher/services/teacher.services';
import { TeacherSettingsComponent } from '@app/features/teacher/pages/settings/teacher-settings.component';

describe('TeacherSettingsComponent', () => {
  it('loads faculty profile and submits profile change requests', async () => {
    const settingsMock = {
      profile: vi.fn().mockResolvedValue({
        ok: true,
        data: { user: { firstname: 'Alan', lastname: 'Turing', department: 'CABAIT', position: 'College Dean' } },
      }),
      submitProfile: vi.fn().mockResolvedValue({ ok: true, message: 'Submitted for approval.' }),
    };

    await TestBed.configureTestingModule({
      imports: [TeacherSettingsComponent],
      providers: [
        provideRouter([]),
        { provide: TeacherSettingsService, useValue: settingsMock },
        { provide: ApiClient, useValue: { get: vi.fn().mockResolvedValue({ ok: true, data: {} }), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Alan Turing' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherSettingsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.form.department).toBe('CABAIT');
    await fixture.componentInstance.submit();
    expect(settingsMock.submitProfile).toHaveBeenCalled();
  });
});
