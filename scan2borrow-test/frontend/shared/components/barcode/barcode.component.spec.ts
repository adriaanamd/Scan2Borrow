import { TestBed } from '@angular/core/testing';
import { BarcodeComponent } from '@app/shared/components/barcode/barcode.component';

describe('BarcodeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BarcodeComponent] }).compileComponents();
  });

  it('renders a scannable SVG barcode with bars when given a value', () => {
    const fixture = TestBed.createComponent(BarcodeComponent);
    fixture.componentRef.setInput('value', '230418');
    fixture.detectChanges();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg).toBeTruthy();
    expect(svg?.querySelectorAll('rect').length).toBeGreaterThan(5);
    expect(svg?.getAttribute('aria-label')).toContain('230418');
  });

  it('clears the SVG when value is empty', () => {
    const fixture = TestBed.createComponent(BarcodeComponent);
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();

    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg?.querySelectorAll('rect').length).toBe(0);
  });
});
