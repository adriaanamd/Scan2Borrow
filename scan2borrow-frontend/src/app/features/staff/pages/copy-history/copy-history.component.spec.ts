import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { CopyHistoryComponent } from './copy-history.component';

describe('CopyHistoryComponent', () => {
  it('queries copy audit history by barcode', async () => {
    const apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: { events: [{ id: 1, event_type: 'BORROWED', barcode: 'BC-1', occurred_at: '2026-12-20' }] },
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
    await fixture.componentInstance.lookup();
    fixture.detectChanges();

    expect(apiMock.get).toHaveBeenCalledWith('/scan2borrow/api/staff/copy-history', { barcode: 'BC-1' });
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('BORROWED');
  });
});
