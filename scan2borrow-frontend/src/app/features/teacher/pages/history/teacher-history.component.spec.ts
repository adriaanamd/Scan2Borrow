import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { TeacherHistoryComponent } from './teacher-history.component';

describe('TeacherHistoryComponent', () => {
  it('loads teacher borrowing history', async () => {
    const apiMock = { get: vi.fn().mockResolvedValue({ ok: true, data: { loans: [] } }), post: vi.fn() };
    await TestBed.configureTestingModule({
      imports: [TeacherHistoryComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'teacher', name: 'Dr. Turing' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherHistoryComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/teacher/history', {});
    expect(el.querySelector('.teacher-history-page')).toBeTruthy();
    expect(el.querySelector('.teacher-history-page__content')).toBeTruthy();
    expect(el.querySelector('.teacher-history-masthead')).toBeTruthy();
    expect(el.querySelector('.teacher-history-ledger')).toBeTruthy();
    expect(el.querySelector('.student-library-page')).toBeNull();
    expect(el.querySelector('.student-library-masthead')).toBeNull();
  });
});
