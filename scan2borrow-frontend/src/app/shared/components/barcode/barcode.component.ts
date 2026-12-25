import { Component, effect, ElementRef, input, viewChild } from '@angular/core';
import JsBarcode from 'jsbarcode';

@Component({
  selector: 'app-barcode',
  template: `
    <svg
      #svg
      class="barcode-svg"
      role="img"
      [attr.id]="elementId() || null"
      [attr.aria-label]="value() ? 'Barcode ' + value() : null"
    ></svg>
  `,
})
export class BarcodeComponent {
  private readonly svgRef = viewChild<ElementRef<SVGSVGElement>>('svg');

  readonly value = input<string>('');
  readonly elementId = input<string>('');
  readonly format = input<string>('CODE128');
  readonly height = input<number>(60);
  readonly width = input<number>(2);
  readonly lineColor = input<string>('#102f52');
  readonly displayValue = input<boolean>(false);

  constructor() {
    effect(() => {
      const svg = this.svgRef()?.nativeElement;
      const code = String(this.value() || '').trim();
      if (!svg) return;

      while (svg.firstChild) {
        svg.removeChild(svg.firstChild);
      }

      if (!code) return;

      try {
        JsBarcode(svg, code, {
          format: this.format(),
          displayValue: this.displayValue(),
          margin: 0,
          height: this.height(),
          width: this.width(),
          lineColor: this.lineColor(),
        });
      } catch {
        // Invalid barcode input characters are safely ignored without crashing the view.
      }
    });
  }
}
