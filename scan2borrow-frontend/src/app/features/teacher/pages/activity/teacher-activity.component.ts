import { Component } from '@angular/core';
import { StudentActivityComponent } from '../../../student/pages/activity/student-activity.component';

@Component({
  selector: 'app-teacher-activity-page',
  imports: [StudentActivityComponent],
  template: `<app-student-activity-page role="teacher" />`,
})
export class TeacherActivityComponent {}
