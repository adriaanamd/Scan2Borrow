import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ApiClient } from '@app/core/api/api-client';
import { BarcodesComponent } from '@app/features/staff/pages/barcodes/barcodes.component';

describe('BarcodesComponent', () => {
  it('renders printable barcode labels for exported batch copies', async () => {
    const apiMock = {
      get: vi.fn().mockResolvedValue({
        ok: true,
        data: { labels: [{ barcode: 'BC-LABEL-1', title: 'Linear Algebra' }] },
      }),
      post: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [BarcodesComponent],
      providers: [provideRouter([]), { provide: ApiClient, useValue: apiMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(BarcodesComponent);
    await fixture.componentInstance.loadBatch('7');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('BC-LABEL-1');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Linear Algebra');
  });
});
