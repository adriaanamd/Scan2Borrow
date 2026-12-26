import { TestBed } from '@angular/core/testing';
import { StatusBadgeComponent } from '@app/shared/components/status-badge/status-badge.component';

describe('StatusBadgeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [StatusBadgeComponent] }).compileComponents();
  });

  it('maps library statuses to accessible semantic badge variants', () => {
    const fixture = TestBed.createComponent(StatusBadgeComponent);

    fixture.componentRef.setInput('status', 'Available');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-badge--success')).toBeTruthy();

    fixture.componentRef.setInput('status', 'Overdue');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-badge--danger')).toBeTruthy();

    fixture.componentRef.setInput('status', 'Pending');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-badge--warning')).toBeTruthy();

    fixture.componentRef.setInput('status', 'Borrowed');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-badge--primary')).toBeTruthy();

    fixture.componentRef.setInput('status', 'Archived');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('.inst-badge--neutral')).toBeTruthy();
  });
});
