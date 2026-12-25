import { Component } from '@angular/core';
import { StudentSearchComponent } from '../../../student/pages/search/student-search.component';

@Component({
  selector: 'app-teacher-borrow-page',
  imports: [StudentSearchComponent],
  template: `<app-student-search-page role="teacher" />`,
})
export class TeacherBorrowComponent {}
