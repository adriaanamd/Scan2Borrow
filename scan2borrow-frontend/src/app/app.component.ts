import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmModalComponent } from './shared/components/confirm-modal/confirm-modal.component';
import { ToastHostComponent } from './shared/components/toast-host/toast-host.component';

@Component({
  imports: [RouterOutlet, ToastHostComponent, ConfirmModalComponent],
  selector: 'app-root',
  styleUrl: './app.component.css',
  templateUrl: './app.component.html',
})
export class App {
  protected readonly title = signal('Scan2Borrow');
}
