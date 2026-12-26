import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StudentActivityComponent } from '@app/features/student/pages/activity/student-activity.component';

describe('StudentActivityComponent', () => {
  it('loads borrower activity logs and renders the activity timeline', async () => {
    const apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          activities: [
            { type: 'borrow', label: 'Borrowed book', details: 'Clean Code', occurred_at: '2026-12-20T10:00:00Z', status: 'Borrowed' },
          ],
        },
      }),
      post: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [StudentActivityComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StudentActivityComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/activity', {});
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Borrowed book');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Clean Code');
  });
});
