import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { CopyHistoryComponent } from '@app/features/staff/pages/copy-history/copy-history.component';

describe('CopyHistoryComponent', () => {
  it('renders live copy metadata and audit event timeline with transitions and reasons', async () => {
    const apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          copy: {
            copy_id: 4,
            barcode: 'BC-1',
            accession_no: 'ACC-004',
            title: 'Clean Architecture',
            author: 'Robert Martin',
            status: 'Borrowed',
            location: '2 / CS / S1 / R2',
          },
          events: [
            {
              id: 1,
              type: 'status_changed',
              label: 'Status changed',
              actor: 'Librarian One',
              from_status: 'Available',
              to_status: 'Borrowed',
              reason: 'Desk checkout',
              occurred_at: '2026-12-20 10:15:00',
            },
          ],
        },
      }),
      post: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [CopyHistoryComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CopyHistoryComponent);
    fixture.componentInstance.barcode = 'BC-1';
    await fixture.componentInstance.lookup(false);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/copy-history', { barcode: 'BC-1' });
    expect(text).toContain('Clean Architecture');
    expect(text).toContain('ACC-004');
    expect(text).toContain('2 / CS / S1 / R2');
    expect(text).toContain('Status changed');
    expect(text).toContain('Librarian One');
    expect(text).toContain('Available → Borrowed');
    expect(text).toContain('Reason: Desk checkout');
    expect(text).toContain('1 recorded event.');
  });

  it('surfaces backend errors clearly when copy history lookup fails', async () => {
    const apiMock = {
      get: vi.fn().mockRejectedValue(new Error('Copy history not found.')),
      post: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [CopyHistoryComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: apiMock },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(CopyHistoryComponent);
    fixture.componentInstance.barcode = 'MISSING';
    await fixture.componentInstance.lookup(false);
    fixture.detectChanges();

    expect(fixture.componentInstance.statusState()).toBe('error');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Copy history not found.');
  });
});
