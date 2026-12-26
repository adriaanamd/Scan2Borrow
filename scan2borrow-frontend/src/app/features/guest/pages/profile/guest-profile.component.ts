import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AppShellComponent } from '../../../../core/layout/app-shell.component';
import { ThemeToggleCardComponent } from '../../../../shared/components/theme-toggle-card/theme-toggle-card.component';
import { GuestVisitor } from '../../models/guest.models';
import { GuestProfileService } from '../../services/guest.services';

@Component({
  selector: 'app-guest-profile-page',
  imports: [FormsModule, AppShellComponent, ThemeToggleCardComponent],
  template: `
    <app-shell title="Settings" role="guest">
      <div class="page-head">
        <div><h2>Guest Profile</h2><p>Update your visitor contact details.</p></div>
      </div>

      @if (feedback()) {
        <div class="alert" [class.alert-success]="!errorState()" [class.alert-danger]="errorState()" role="status">
          {{ feedback() }}
        </div>
      }

      <div style="max-width: 640px">
        <app-theme-toggle-card
          description="Saved to your visitor account so dark mode stays active whenever you sign in with your pass."
        />
      </div>

      <form class="soft-card" style="max-width: 640px" (ngSubmit)="submit()">
        <div class="row g-3">
          <div class="col-md-6"><label class="form-label" for="g-first">First Name</label><input id="g-first" name="firstname" class="form-control" [(ngModel)]="form.firstname" /></div>
          <div class="col-md-6"><label class="form-label" for="g-last">Last Name</label><input id="g-last" name="lastname" class="form-control" [(ngModel)]="form.lastname" /></div>
          <div class="col-md-6"><label class="form-label" for="g-email">Email</label><input id="g-email" type="email" name="email" class="form-control" [(ngModel)]="form.email" /></div>
          <div class="col-md-6"><label class="form-label" for="g-phone">Mobile Number</label><input id="g-phone" name="contact_no" class="form-control" [(ngModel)]="form.contact_no" /></div>
        </div>
        <button type="submit" class="btn btn-primary mt-4">Save Changes</button>
      </form>
    </app-shell>
  `,
})
export class GuestProfileComponent implements OnInit {
  private readonly service = inject(GuestProfileService);
  readonly feedback = signal('');
  readonly errorState = signal(false);

  form = { firstname: '', lastname: '', email: '', contact_no: '' };

  ngOnInit(): void {
    void this.load();
  }

  async load(): Promise<void> {
    try {
      const response = await this.service.load();
      const data = (response.data || {}) as { visitor?: GuestVisitor; user?: GuestVisitor };
      const v = data.visitor || data.user;
      if (v) {
        this.form.firstname = v.firstname || '';
        this.form.lastname = v.lastname || '';
        this.form.email = v.email || '';
        this.form.contact_no = v.contact_no || '';
      }
    } catch {
      // ignore
    }
  }

  async submit(): Promise<void> {
    try {
      const response = await this.service.update({ ...this.form });
      this.errorState.set(false);
      this.feedback.set(response.message || 'Profile updated.');
    } catch (error) {
      this.errorState.set(true);
      this.feedback.set(error instanceof Error ? error.message : 'Unable to save profile.');
    }
  }
}
