import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { BorrowerService } from '@app/features/staff/services/staff-operations.services';
import { BorrowerDetailComponent } from '@app/features/staff/pages/borrower-detail/borrower-detail.component';

describe('BorrowerDetailComponent', () => {
  it('loads borrower profile and sends email/SMS notifications', async () => {
    const mock = {
      details: vi.fn().mockResolvedValue({
        ok: true,
        data: {
          borrower: { id: 1, full_name: 'Grace Hopper', barcode: 'STU-101', email: 'g@navy.mil' },
          loans: [{ id: 5, title: 'COBOL', status: 'Borrowed' }],
        },
      }),
      notify: vi.fn().mockResolvedValue({ ok: true, message: 'Email sent.' }),
    };
    await TestBed.configureTestingModule({
      imports: [BorrowerDetailComponent],
      providers: [
        provideRouter([]),
        { provide: BorrowerService, useValue: mock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(BorrowerDetailComponent);
    await fixture.componentInstance.load('1');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Grace Hopper');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('COBOL');

    await fixture.componentInstance.sendNotification('email');
    expect(mock.notify).toHaveBeenCalledWith(1, 'email');
  });
});
