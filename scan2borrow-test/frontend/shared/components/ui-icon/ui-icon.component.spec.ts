import { TestBed } from '@angular/core/testing';
import { UiIconComponent } from '@app/shared/components/ui-icon/ui-icon.component';

describe('UiIconComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [UiIconComponent] }).compileComponents();
  });

  it('renders an accessible inline SVG icon with requested size modifier', () => {
    const fixture = TestBed.createComponent(UiIconComponent);
    fixture.componentRef.setInput('name', 'books');
    fixture.componentRef.setInput('size', 'sm');
    fixture.detectChanges();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.classList.contains('ui-icon')).toBe(true);
    expect(svg?.classList.contains('ui-icon--sm')).toBe(true);
    expect(svg?.innerHTML).toContain('path');
  });

  it('falls back cleanly to dashboard icon for unknown names', () => {
    const fixture = TestBed.createComponent(UiIconComponent);
    fixture.componentRef.setInput('name', 'non-existent-icon');
    fixture.detectChanges();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg?.innerHTML).toContain('rect');
  });
});
