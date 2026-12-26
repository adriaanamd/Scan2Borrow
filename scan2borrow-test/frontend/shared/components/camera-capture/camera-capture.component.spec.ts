import { TestBed } from '@angular/core/testing';
import { CameraCaptureComponent } from '@app/shared/components/camera-capture/camera-capture.component';

describe('CameraCaptureComponent', () => {
  it('applies captured photo data URL, emits change, and resets on retake', () => {
    TestBed.configureTestingModule({ imports: [CameraCaptureComponent] });
    const fixture = TestBed.createComponent(CameraCaptureComponent);
    const emitted: string[] = [];
    fixture.componentInstance.photoChange.subscribe((val) => emitted.push(val));
    fixture.detectChanges();

    fixture.componentInstance.applyPhoto('data:image/jpeg;base64,abc123');
    fixture.detectChanges();
    expect(fixture.componentInstance.photoData()).toBe('data:image/jpeg;base64,abc123');
    expect(emitted).toEqual(['data:image/jpeg;base64,abc123']);
    expect((fixture.nativeElement as HTMLElement).querySelector('#preview')?.classList.contains('d-none')).toBe(false);

    fixture.componentInstance.reset();
    fixture.detectChanges();
    expect(fixture.componentInstance.photoData()).toBe('');
    expect(emitted).toEqual(['data:image/jpeg;base64,abc123', '']);
  });
});
