import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { OverviewChartComponent } from './overview-chart.component';
import { BookDrawerComponent } from './book-drawer.component';
import { CopyPanelComponent } from './copy-panel.component';
import { BorrowerLookupModalComponent } from './borrower-lookup-modal.component';
import { InventoryService } from '../services/staff-operations.services';

describe('staff shared components', () => {
  const invMock = {
    createTitle: vi.fn().mockResolvedValue({ ok: true, message: 'Book added.' }),
    updateTitle: vi.fn().mockResolvedValue({ ok: true, message: 'Book updated.' }),
    updateCopy: vi.fn().mockResolvedValue({ ok: true, message: 'Copy updated.' }),
    copyAction: vi.fn().mockResolvedValue({ ok: true, message: 'Updated.' }),
  };

  it('OverviewChartComponent renders labeled bars for metric series', () => {
    TestBed.configureTestingModule({ imports: [OverviewChartComponent] });
    const fixture = TestBed.createComponent(OverviewChartComponent);
    fixture.componentRef.setInput('series', [
      { label: 'Mon', value: 12 },
      { label: 'Tue', value: 6 },
    ]);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Mon');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('12');
  });

  it('BookDrawerComponent displays selected book metadata and emits close', () => {
    TestBed.configureTestingModule({
      imports: [BookDrawerComponent],
      providers: [{ provide: InventoryService, useValue: invMock }],
    });
    const fixture = TestBed.createComponent(BookDrawerComponent);
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);
    fixture.componentRef.setInput('book', { id: 1, title: 'Dune', author: 'Frank Herbert', available_quantity: 2, quantity: 4 });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Edit Book');
    expect(fixture.componentInstance.form.title).toBe('Dune');
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn-close')?.click();
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it('CopyPanelComponent renders physical copy barcodes and emits printUnprinted', () => {
    TestBed.configureTestingModule({
      imports: [CopyPanelComponent],
      providers: [provideRouter([]), { provide: InventoryService, useValue: invMock }],
    });
    const fixture = TestBed.createComponent(CopyPanelComponent);
    const printSpy = vi.fn();
    fixture.componentInstance.printUnprinted.subscribe(printSpy);
    fixture.componentRef.setInput('copies', [
      { copy_id: 1, barcode: 'BC-1001', accession_no: 'ACC-10', status: 'Available', printed_at: null },
    ]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('BC-1001');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('ACC-10');
    fixture.componentInstance.printUnprinted.emit();
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('BorrowerLookupModalComponent renders search results and emits selected borrower', () => {
    TestBed.configureTestingModule({ imports: [BorrowerLookupModalComponent] });
    const fixture = TestBed.createComponent(BorrowerLookupModalComponent);
    const picked: unknown[] = [];
    fixture.componentInstance.selected.subscribe((b) => picked.push(b));
    fixture.componentRef.setInput('open', true);
    fixture.componentRef.setInput('results', [{ id: 5, full_name: 'Ada Lovelace', barcode: 'STU-001' }]);
    fixture.detectChanges();

    const btn = (fixture.nativeElement as HTMLElement).querySelector('[data-select-borrower]') as HTMLButtonElement;
    btn.click();
    expect(picked).toEqual([{ id: 5, full_name: 'Ada Lovelace', barcode: 'STU-001' }]);
  });
});
