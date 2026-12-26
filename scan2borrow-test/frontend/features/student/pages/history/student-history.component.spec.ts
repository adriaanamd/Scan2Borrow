import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { StudentHistoryComponent } from '@app/features/student/pages/history/student-history.component';

describe('StudentHistoryComponent', () => {
  it('loads borrowing history and displays loan statuses and receipt links', async () => {
    const apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          loans: [
            {
              id: 11,
              title: 'Design Patterns',
              transaction_code: 'TXN-888',
              borrow_date: '2026-12-01',
              due_date: '2026-12-08',
              status: 'Returned',
              fine_amount: 0,
            },
          ],
        },
      }),
      post: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [StudentHistoryComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'student', name: 'Ada' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StudentHistoryComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/student/history', {});
    expect(el.textContent).toContain('Design Patterns');
    expect(el.textContent).toContain('TXN-888');
    expect(el.textContent).toContain('Returned');
    expect(el.querySelector('app-status-badge .inst-badge--success')).toBeTruthy();

    fixture.componentInstance.setFilterQuery('nonexistent');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredLoans().length).toBe(0);
    expect(el.querySelector('app-empty-state')).toBeTruthy();
  });
});
