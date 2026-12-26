import { TestBed } from '@angular/core/testing';
import { AuthBrandComponent } from '@app/shared/components/auth-brand/auth-brand.component';

describe('AuthBrandComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuthBrandComponent],
    }).compileComponents();
  });

  it('renders the BCC seal logo, wordmark, and School Library caption', () => {
    const fixture = TestBed.createComponent(AuthBrandComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const img = el.querySelector('img.auth-brand-logo') as HTMLImageElement | null;
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toBe('/logo.png');
    expect(img?.getAttribute('alt')).toBe('Binalbagan Catholic College seal');
    expect(el.querySelector('.auth-brand-wordmark')?.textContent?.trim()).toBe('Scan2Borrow');
    expect(el.querySelector('p')?.textContent?.trim()).toBe('School Library');
  });
});
