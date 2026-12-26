import { TestBed } from '@angular/core/testing';
import { RenewalService } from '@app/core/services/renewal.service';
import { RenewalModalComponent } from '@app/shared/components/renewal-modal/renewal-modal.component';

describe('RenewalModalComponent', () => {
  it('opens for a loan and submits a renewal request through RenewalService', async () => {
    const renewalMock = { request: vi.fn().mockResolvedValue({ ok: true }) };
    await TestBed.configureTestingModule({
      imports: [RenewalModalComponent],
      providers: [{ provide: RenewalService, useValue: renewalMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(RenewalModalComponent);
    const changed = vi.fn();
    fixture.componentInstance.changed.subscribe(changed);
    fixture.componentRef.setInput('role', 'student');
    fixture.componentInstance.open({ id: 7, title: 'Algorithms', due_date: '2026-12-30' });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Algorithms');
    expect(el.textContent).toContain('Due 2026-12-30');

    fixture.componentInstance.reason = 'Exam prep';
    await fixture.componentInstance.submit();
    expect(renewalMock.request).toHaveBeenCalledWith('student', 7, 'Exam prep');
    expect(changed).toHaveBeenCalledTimes(1);
    expect(fixture.componentInstance.activeLoan()).toBeNull();
  });
});
