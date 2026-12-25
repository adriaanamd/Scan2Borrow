import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { TeacherActivityComponent } from './teacher-activity.component';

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
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/activity', {});
  });
});
