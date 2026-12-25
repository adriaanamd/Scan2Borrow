import { Component, ElementRef, input, OnDestroy, output, signal, viewChild } from '@angular/core';

@Component({
  selector: 'app-camera-capture',
  template: `
    <div class="photo-capture mx-auto text-center">
      <video #video id="cam" autoplay playsinline muted [class.d-none]="!!photoData()"></video>
      <canvas #canvas id="snap" class="d-none"></canvas>
      <img
        id="preview"
        class="img-fluid"
        [class.d-none]="!photoData()"
        [src]="photoData() || null"
        [alt]="previewAlt()"
      />
      <div id="cam-msg" class="text-muted small mt-2">{{ message() }}</div>
      <div class="d-flex flex-wrap gap-2 mt-3 justify-content-center">
        <input
          #fileInput
          id="camera-file"
          type="file"
          accept="image/*"
          capture="user"
          class="d-none"
          aria-label="Take photo with phone camera"
          (change)="onFileChange($event)"
        />
        @if (!streaming() && !photoData()) {
          <button type="button" id="btn-start" class="btn btn-outline-primary btn-sm" (click)="start()">
            Start Camera
          </button>
        }
        @if (streaming() && !photoData()) {
          <button type="button" id="btn-capture" class="btn btn-accent btn-sm" (click)="capture()">
            Capture
          </button>
        }
        @if (photoData()) {
          <button type="button" id="btn-retake" class="btn btn-outline-secondary btn-sm" (click)="retake()">
            Retake
          </button>
        }
        <button
          type="button"
          id="btn-native-camera"
          class="btn btn-outline-secondary btn-sm"
          (click)="fileInput.click()"
        >
          Use phone camera
        </button>
      </div>
    </div>
  `,
})
export class CameraCaptureComponent implements OnDestroy {
  private readonly videoRef = viewChild<ElementRef<HTMLVideoElement>>('video');
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly fileInputRef = viewChild<ElementRef<HTMLInputElement>>('fileInput');

  readonly previewAlt = input<string>('Captured photo');
  readonly photoChange = output<string>();

  readonly photoData = signal('');
  readonly message = signal('');
  readonly streaming = signal(false);

  private stream: MediaStream | null = null;

  async start(): Promise<void> {
    if (!globalThis.navigator?.mediaDevices?.getUserMedia) {
      this.message.set('Live camera unavailable. Use the phone camera instead.');
      this.fileInputRef()?.nativeElement.click();
      return;
    }

    try {
      const stream = await globalThis.navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      });
      this.stop();
      this.stream = stream;
      const video = this.videoRef()?.nativeElement;
      if (video) {
        video.srcObject = stream;
        await video.play?.().catch(() => {});
      }
      this.streaming.set(true);
      this.message.set('Position yourself, then capture.');
    } catch {
      this.message.set('Could not access live camera. Use the phone camera instead.');
    }
  }

  capture(): void {
    const video = this.videoRef()?.nativeElement;
    const canvas = this.canvasRef()?.nativeElement;
    if (!this.stream || !video || !canvas) {
      this.message.set('Camera is not active. Please start the camera first.');
      return;
    }
    const width = video.videoWidth || 320;
    const height = video.videoHeight || 240;
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.drawImage(video, 0, 0, width, height);
    this.applyPhoto(canvas.toDataURL('image/jpeg', 0.85));
  }

  applyPhoto(dataUrl: string, msg = 'Photo captured.'): void {
    if (!dataUrl) return;
    this.stop();
    this.photoData.set(dataUrl);
    this.message.set(msg);
    this.photoChange.emit(dataUrl);
  }

  onFileChange(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result) {
        this.applyPhoto(reader.result);
      } else {
        this.message.set('Unable to read the photo. Try again.');
      }
      inputEl.value = '';
    };
    reader.onerror = () => {
      this.message.set('Unable to read the photo. Try again.');
      inputEl.value = '';
    };
    reader.readAsDataURL(file);
  }

  reset(): void {
    this.stop();
    this.photoData.set('');
    this.message.set('');
    this.photoChange.emit('');
  }

  retake(): Promise<void> {
    this.reset();
    return this.start();
  }

  stop(): void {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.streaming.set(false);
    const video = this.videoRef()?.nativeElement;
    if (video) video.srcObject = null;
  }

  ngOnDestroy(): void {
    this.stop();
  }
}
