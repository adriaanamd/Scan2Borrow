import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '../../../../core/api/api-client';
import { SessionService } from '../../../../core/auth/session.service';
import { GuestCatalogService } from '../../services/guest.services';
import { GuestBrowseComponent } from './guest-browse.component';

describe('GuestBrowseComponent', () => {
  it('searches and renders guest catalog titles', async () => {
    const catalogMock = {
      browse: vi.fn().mockResolvedValue({
        ok: true,
        data: { books: [{ id: 1, title: 'World History', author: 'Durant', available_quantity: 2 }] },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [GuestBrowseComponent],
      providers: [
        provideRouter([]),
        { provide: GuestCatalogService, useValue: catalogMock },
        { provide: ApiClient, useValue: { get: vi.fn(), post: vi.fn() } },
        { provide: SessionService, useValue: { identity: () => ({ role: 'guest', name: 'Guest' }) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(GuestBrowseComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('World History');
  });
});
