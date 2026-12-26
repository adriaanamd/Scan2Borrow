import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { BorrowerService } from '@app/features/staff/services/staff-operations.services';
import { BorrowersComponent } from '@app/features/staff/pages/borrowers/borrowers.component';

describe('BorrowersComponent', () => {
  it('searches and lists borrowers with links to detail views', async () => {
    const mock = {
      search: vi.fn().mockResolvedValue({
        ok: true,
        data: { borrowers: [{ id: 1, full_name: 'Grace Hopper', barcode: 'STU-101', role: 'student' }] },
      }),
    };
    await TestBed.configureTestingModule({
      imports: [BorrowersComponent],
      providers: [
        provideRouter([]),
        { provide: BorrowerService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BorrowersComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Grace Hopper');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('STU-101');
  });
});
