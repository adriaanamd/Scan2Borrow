import { TestBed } from '@angular/core/testing';
import { LoadingStateComponent } from '@app/shared/components/loading-state/loading-state.component';

describe('LoadingStateComponent', () => {
  it('renders default and custom loading messages', () => {
    TestBed.configureTestingModule({ imports: [LoadingStateComponent] });
    const fixture = TestBed.createComponent(LoadingStateComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Loading...');

    fixture.componentRef.setInput('message', 'Fetching catalog...');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Fetching catalog...');
    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-live="polite"]')).toBeTruthy();
  });
});
