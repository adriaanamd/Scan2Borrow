import { Component } from '@angular/core';
import { StudentHistoryComponent } from '../../../student/pages/history/student-history.component';

@Component({
  selector: 'app-teacher-history-page',
  imports: [StudentHistoryComponent],
  template: `<app-student-history-page role="teacher" />`,
})
export class TeacherHistoryComponent {}
