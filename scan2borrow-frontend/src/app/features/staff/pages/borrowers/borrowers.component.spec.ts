import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { BorrowerService } from '../../services/staff-operations.services';
import { BorrowersComponent } from './borrowers.component';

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
