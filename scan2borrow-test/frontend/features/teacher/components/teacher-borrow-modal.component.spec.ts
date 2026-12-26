import { TestBed } from '@angular/core/testing';
import { TeacherDashboardService } from '@app/features/teacher/services/teacher.services';
import { TeacherBorrowModalComponent } from '@app/features/teacher/components/teacher-borrow-modal.component';

describe('TeacherBorrowModalComponent', () => {
  it('supports adding titles to bulk cart and submitting bulk borrow', async () => {
    const dashMock = { borrowBulk: vi.fn().mockResolvedValue({ ok: true, message: 'Bulk borrow submitted.' }) };
    await TestBed.configureTestingModule({
      imports: [TeacherBorrowModalComponent],
      providers: [{ provide: TeacherDashboardService, useValue: dashMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(TeacherBorrowModalComponent);
    fixture.componentInstance.open();
    fixture.componentInstance.addBook({ id: 10, title: 'Calculus', available_quantity: 5 });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Calculus');
    await fixture.componentInstance.submit();
    expect(dashMock.borrowBulk).toHaveBeenCalledWith([{ title_id: 10, quantity: 1, barcodes: [] }], '');
  });
});
