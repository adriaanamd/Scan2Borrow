import { TestBed } from '@angular/core/testing';
import { ActivityTimelineComponent } from '@app/shared/components/activity-timeline/activity-timeline.component';

describe('ActivityTimelineComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ActivityTimelineComponent],
    }).compileComponents();
  });

  it('shows empty state and error message appropriately', () => {
    const fixture = TestBed.createComponent(ActivityTimelineComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No account activity yet.');

    fixture.componentRef.setInput('error', 'Unable to load activity.');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Unable to load activity.');
  });

  it('renders activity rows with marker, label, details, time, and status badge', () => {
    const fixture = TestBed.createComponent(ActivityTimelineComponent);
    fixture.componentRef.setInput('rows', [
      {
        type: 'borrow',
        label: 'Borrowed book',
        details: 'Clean Code',
        occurred_at: '2026-12-20T09:30:00Z',
        status: 'Borrowed',
      },
    ]);
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.borrower-activity__list')?.classList.contains('is-compact')).toBe(true);
    expect(el.querySelector('.activity-rec-cover')?.textContent?.trim()).toBe('B');
    expect(el.textContent).toContain('Borrowed book');
    expect(el.textContent).toContain('Clean Code');
    expect(el.querySelector('.activity-rec-status')?.textContent?.trim()).toBe('Borrowed');
  });
});
