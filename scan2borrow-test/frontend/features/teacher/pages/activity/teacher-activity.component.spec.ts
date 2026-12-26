import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { TeacherActivityComponent } from '@app/features/teacher/pages/activity/teacher-activity.component';

describe('TeacherActivityComponent', () => {
  it('loads teacher activity logs', async () => {
    const apiMock = { get: vi.fn().mockResolvedValue({ ok: true, data: { activities: [] } }), post: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [TeacherActivityComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Dr. Turing' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherActivityComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/activity', {});
    expect(el.querySelector('.teacher-activity-page')).toBeTruthy();
    expect(el.querySelector('.teacher-activity-page__content')).toBeTruthy();
    expect(el.querySelector('.teacher-activity-masthead')).toBeTruthy();
    expect(el.querySelector('.teacher-activity-panel')).toBeTruthy();
    expect(el.querySelector('.student-library-page')).toBeNull();
    expect(el.querySelector('.student-library-masthead')).toBeNull();
  });
});
