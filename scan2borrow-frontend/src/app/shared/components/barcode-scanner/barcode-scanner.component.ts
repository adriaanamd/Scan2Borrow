import { DOCUMENT } from '@angular/common';
import { Component, ElementRef, inject, input, OnDestroy, output, signal, viewChild } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { normalizeBarcode, SCANNER_LIBRARY_URL } from '../../../core/utils/scanner';

interface Html5QrcodeInstance {
  start(
    config: { facingMode: string },
    opts: { fps: number; qrbox: { width: number; height: number } },
    onSuccess: (text: string) => void,
    onError: () => void,
  ): Promise<void>;
  scanFile(file: File, showImage: boolean): Promise<string>;
  stop(): Promise<void>;
}

@Component({
  selector: 'app-barcode-scanner',
  template: `
    <div class="barcode-scanner">
      <button
        type="button"
        class="btn btn-outline-primary btn-sm"
        [disabled]="busy()"
        (click)="startScan()"
      >
        {{ buttonLabel() }}
      </button>
      <input
        #nativeInput
        type="file"
        accept="image/*"
        capture="environment"
        class="d-none"
        aria-label="Take a barcode photo"
        (change)="onFileSelected($event)"
      />
      <button
        type="button"
        class="btn btn-outline-secondary btn-sm ms-2"
        [hidden]="!showNativeFallback()"
        (click)="nativeInput.click()"
      >
        Take photo instead
      </button>
      <div [id]="viewId()" class="mt-2"></div>
    </div>
  `,
})
export class BarcodeScannerComponent implements OnDestroy {
  private readonly document = inject(DOCUMENT);
  private readonly toast = inject(ToastService);
  private readonly nativeInput = viewChild<ElementRef<HTMLInputElement>>('nativeInput');

  readonly viewId = input<string>('scanner-view');
  readonly decoded = output<string>();

  readonly busy = signal(false);
  readonly buttonLabel = signal('Scan with Camera');
  readonly showNativeFallback = signal(false);

  private scanner: Html5QrcodeInstance | null = null;
  private libraryPromise: Promise<void> | null = null;

  emitDecoded(raw: string): void {
    const value = normalizeBarcode(raw);
    if (!value) return;
    this.decoded.emit(value);
  }

  reportError(message: string): void {
    this.toast.show(message, 'danger');
  }

  loadLibrary(): Promise<void> {
    const win = globalThis as unknown as { Html5Qrcode?: new (id: string) => Html5QrcodeInstance };
    if (win.Html5Qrcode) return Promise.resolve();
    if (this.libraryPromise) return this.libraryPromise;

    this.libraryPromise = new Promise((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = SCANNER_LIBRARY_URL;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load scanner library'));
      this.document.head.appendChild(script);
    });
    return this.libraryPromise;
  }

  async startScan(): Promise<void> {
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      this.showNativeFallback.set(true);
      this.nativeInput()?.nativeElement.click();
      return;
    }

    try {
      await this.loadLibrary();
      const win = globalThis as unknown as { Html5Qrcode: new (id: string) => Html5QrcodeInstance };
      const scanner = new win.Html5Qrcode(this.viewId());
      this.scanner = scanner;
      this.busy.set(true);
      this.buttonLabel.set('Starting camera...');

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 280, height: 140 } },
        (text) => {
          void scanner.stop().finally(() => {
            this.finishScan();
            this.emitDecoded(text);
          });
        },
        () => {},
      );
      this.buttonLabel.set('Scanning for barcode...');
    } catch (error) {
      this.finishScan(true);
      this.reportError('Unable to access camera: ' + String(error));
    }
  }

  async onFileSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    try {
      await this.loadLibrary();
      const win = globalThis as unknown as { Html5Qrcode: new (id: string) => Html5QrcodeInstance };
      const scanner = new win.Html5Qrcode(this.viewId());
      this.busy.set(true);
      this.buttonLabel.set('Reading barcode...');
      const text = await scanner.scanFile(file, true);
      this.finishScan();
      this.emitDecoded(text);
    } catch (error) {
      this.finishScan(true);
      this.reportError(error instanceof Error ? error.message : 'No barcode found. Try another photo.');
    } finally {
      inputEl.value = '';
    }
  }

  private finishScan(keepFallback = false): void {
    this.scanner = null;
    this.busy.set(false);
    this.buttonLabel.set('Scan with Camera');
    if (!keepFallback) {
      this.showNativeFallback.set(false);
    }
  }

  ngOnDestroy(): void {
    void this.scanner?.stop().catch(() => {});
    this.scanner = null;
  }
}
