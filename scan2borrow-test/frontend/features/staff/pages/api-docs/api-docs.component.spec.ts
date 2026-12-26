import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { SessionService } from '@app/core/auth/session.service';
import { ApiDocsComponent } from '@app/features/staff/pages/api-docs/api-docs.component';

describe('ApiDocsComponent', () => {
  it('renders documented Scan2Borrow API endpoints for administrators', async () => {
    await TestBed.configureTestingModule({
      imports: [ApiDocsComponent],
      providers: [
        provideRouter([]),
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'admin', name: 'Admin', access_profile: 'system_admin' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ApiDocsComponent);
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('/scan2borrow/api/auth/session');
    expect(text).toContain('/scan2borrow/api/books');
    expect(text).toContain('/scan2borrow/api/staff/book-report');
  });
});
