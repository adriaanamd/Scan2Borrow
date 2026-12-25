import { inject, Injectable } from '@angular/core';
import { ApiClient } from '../api/api-client';
import { ApiPayload } from '../api/api-error';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = inject(ApiClient);
  private timer: ReturnType<typeof setInterval> | null = null;

  poll(): Promise<ApiPayload> {
    return this.api.get('/scan2borrow/api/staff/notifications');
  }

  start(onUpdate: (payload: ApiPayload) => void, interval = 5000): ReturnType<typeof setInterval> {
    this.stop();
    this.timer = globalThis.setInterval(async () => {
      const payload = await this.poll();
      onUpdate(payload);
    }, interval);
    return this.timer;
  }

  stop(): void {
    if (this.timer !== null) {
      globalThis.clearInterval(this.timer);
      this.timer = null;
    }
  }
}
