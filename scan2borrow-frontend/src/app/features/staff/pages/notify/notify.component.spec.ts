import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { StaffNotificationService } from '../../services/staff-admin.services';
import { NotifyComponent } from './notify.component';

describe('NotifyComponent', () => {
  it('loads pending staff notifications and marks items viewed', async () => {
    const mock = {
      load: vi.fn().mockResolvedValue({
        ok: true,
        data: { notifications: [{ id: 1, type: 'borrow', title: 'New borrow request', message: 'Ada requested Clean Code' }] },
      }),
      markViewed: vi.fn().mockResolvedValue({ ok: true }),
      send: vi.fn().mockResolvedValue({ ok: true }),
    };
    await TestBed.configureTestingModule({
      imports: [NotifyComponent],
      providers: [
        provideRouter([]),
        { provide: StaffNotificationService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(NotifyComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('New borrow request');
    await fixture.componentInstance.markViewed(1, 'borrow');
    expect(mock.markViewed).toHaveBeenCalledWith(1, 'borrow');
  });
});
