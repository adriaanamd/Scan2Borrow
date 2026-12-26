import { TestBed } from '@angular/core/testing';
import { ToastService } from '@app/core/services/toast.service';
import { BarcodeScannerComponent } from '@app/shared/components/barcode-scanner/barcode-scanner.component';

describe('BarcodeScannerComponent', () => {
  it('renders scan trigger and native fallback input and emits decoded barcode', () => {
    TestBed.configureTestingModule({ imports: [BarcodeScannerComponent] });
    const toast = TestBed.inject(ToastService);
    const showSpy = vi.spyOn(toast, 'show');
    const fixture = TestBed.createComponent(BarcodeScannerComponent);
    const emitted: string[] = [];
    fixture.componentInstance.decoded.subscribe((value) => emitted.push(value));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('button')?.textContent).toContain('Scan with Camera');
    expect(el.querySelector('input[type="file"]')).toBeTruthy();

    fixture.componentInstance.emitDecoded('  BC-555  ');
    expect(emitted).toEqual(['BC-555']);

    fixture.componentInstance.emitDecoded('   ');
    expect(emitted.length).toBe(1);

    fixture.componentInstance.reportError('Camera denied');
    expect(showSpy).toHaveBeenCalledWith('Camera denied', 'danger');
  });
});
