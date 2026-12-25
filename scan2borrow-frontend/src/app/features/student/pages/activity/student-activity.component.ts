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
    <div [class]="role() === 'teacher' ? 'teacher-activity-page' : 'student-activity-page'">
      <app-shell title="Activity Logs" [role]="role()">
        <div class="student-library-page">
          <div class="student-library-masthead">
            <div>
              <div class="student-library-eyebrow">{{ role() === 'teacher' ? 'Faculty account' : 'Student account' }}</div>
              <h2 class="mb-1">Activity Logs</h2>
              <p class="text-muted mb-0">Recent borrowing, return, reservation, and account events.</p>
            </div>
          </div>
          <section class="student-library-panel">
            <app-activity-timeline
              [rows]="rows()"
              [error]="error()"
              classPrefix="borrower-activity"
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
