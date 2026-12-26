import { TestBed } from '@angular/core/testing';
import { EmptyStateComponent } from '@app/shared/components/empty-state/empty-state.component';

describe('EmptyStateComponent', () => {
  it('renders title and message for empty views', () => {
    TestBed.configureTestingModule({ imports: [EmptyStateComponent] });
    const fixture = TestBed.createComponent(EmptyStateComponent);
    fixture.componentRef.setInput('title', 'No results');
    fixture.componentRef.setInput('message', 'Try adjusting your search.');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent || '';
    expect(text).toContain('No results');
    expect(text).toContain('Try adjusting your search.');
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-state')).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-ui-icon svg')).toBeTruthy();
  });
});
