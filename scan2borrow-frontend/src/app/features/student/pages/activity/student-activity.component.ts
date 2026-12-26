import { Component, inject, input, OnInit, signal } from '@angular/core';
import { ApiClient } from '../../../../core/api/api-client';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import {
  ActivityRow,
  ActivityTimelineComponent,
} from '../../../../shared/components/activity-timeline/activity-timeline.component';

@Component({
  selector: 'app-student-activity-page',
  imports: [AppShellComponent, ActivityTimelineComponent],
  template: `
    <div [class]="isTeacher() ? 'teacher-activity-page' : 'student-activity-page'">
      <app-shell title="Activity Logs" [role]="role()">
        <div [class]="isTeacher() ? 'teacher-activity-page__content' : 'student-library-page'">
          <div [class]="isTeacher() ? 'teacher-activity-masthead' : 'student-library-masthead'">
            <div>
              <div [class]="isTeacher() ? 'teacher-activity-eyebrow' : 'student-library-eyebrow'">
                {{ isTeacher() ? 'Faculty account' : 'Student account' }}
              </div>
              <h2 [class]="isTeacher() ? 'teacher-activity-masthead__title' : 'mb-1'">Activity Logs</h2>
              <p [class]="isTeacher() ? 'teacher-activity-masthead__description' : 'text-muted mb-0'">
                Recent borrowing, return, reservation, and account events.
              </p>
            </div>
            @if (isTeacher()) {
              <span class="teacher-activity-masthead__folio" aria-hidden="true">FACULTY</span>
            }
          </div>
          <section [class]="isTeacher() ? 'teacher-activity-panel' : 'student-library-panel'">
            <app-activity-timeline
              [rows]="rows()"
              [error]="error()"
              [classPrefix]="isTeacher() ? 'teacher-activity' : 'borrower-activity'"
            />
          </section>
        </div>
      </app-shell>
    </div>
  `,
})
export class StudentActivityComponent implements OnInit {
  private readonly api = inject(ApiClient);

  readonly role = input<'student' | 'teacher'>('student');
  readonly isTeacher = () => this.role() === 'teacher';
  readonly rows = signal<ActivityRow[]>([]);
  readonly error = signal('');

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    this.error.set('');
    try {
      const response = await this.api.get<{ activities?: ActivityRow[]; activity?: ActivityRow[] }>(
        `/scan2borrow/api/${this.role()}/activity`,
        {},
      );
      const data = response.data ?? {};
      const list = data.activities ?? data.activity ?? [];
      this.rows.set(Array.isArray(list) ? list : []);
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'Unable to load activity.');
    }
  }
}
