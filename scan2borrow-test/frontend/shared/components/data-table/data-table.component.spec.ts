import { TestBed } from '@angular/core/testing';
import { DataTableComponent } from '@app/shared/components/data-table/data-table.component';

describe('DataTableComponent', () => {
  it('renders column headers and rows, and shows empty message when empty', () => {
    TestBed.configureTestingModule({ imports: [DataTableComponent] });
    const fixture = TestBed.createComponent(DataTableComponent);
    fixture.componentRef.setInput('columns', [
      { key: 'title', label: 'Title' },
      { key: 'author', label: 'Author' },
    ]);
    fixture.componentRef.setInput('rows', []);
    fixture.componentRef.setInput('emptyMessage', 'No books yet.');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No books yet.');

    fixture.componentRef.setInput('rows', [{ title: 'Refactoring', author: 'Martin Fowler' }]);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Refactoring');
    expect(el.textContent).toContain('Martin Fowler');
  });
});
