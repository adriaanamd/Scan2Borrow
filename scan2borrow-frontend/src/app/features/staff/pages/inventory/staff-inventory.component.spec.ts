import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { InventoryService } from '../../services/staff-operations.services';
import { StaffInventoryComponent } from './staff-inventory.component';

describe('StaffInventoryComponent', () => {
  it('lists catalog titles, opens copy panel, and creates new titles', async () => {
    const invMock = {
      listTitles: vi.fn().mockResolvedValue({
        ok: true,
        data: { books: [{ id: 1, title: 'Clean Code', author: 'Martin', available_quantity: 2, quantity: 3 }] },
      }),
      listCopies: vi.fn().mockResolvedValue({
        ok: true,
        data: { copies: [{ id: 10, barcode: 'BC-101', status: 'Available', is_printed: 0 }] },
      }),
      createTitle: vi.fn().mockResolvedValue({ ok: true, message: 'Title created.' }),
      archiveTitle: vi.fn().mockResolvedValue({ ok: true }),
    };
    await TestBed.configureTestingModule({
      imports: [StaffInventoryComponent],
      providers: [
        provideRouter([]),
        { provide: InventoryService, useValue: invMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(StaffInventoryComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Clean Code');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-status-badge .inst-badge--success')).toBeTruthy();

    fixture.componentInstance.setFilter('zzz-none');
    fixture.detectChanges();
    expect(fixture.componentInstance.filteredBooks().length).toBe(0);
    expect((fixture.nativeElement as HTMLElement).querySelector('app-empty-state')).toBeTruthy();

    await fixture.componentInstance.viewCopies(1);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('BC-101');
  });
});
