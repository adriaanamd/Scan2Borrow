import { Injectable, signal } from '@angular/core';

export type ToastType = 'info' | 'success' | 'warning' | 'danger' | 'primary' | 'secondary';

export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  readonly toasts = signal<ToastItem[]>([]);

  show(message: unknown, type: ToastType = 'info', durationMs = 0): ToastItem {
    const item: ToastItem = {
      id: this.nextId++,
      message: String(message ?? ''),
      type,
    };
    this.toasts.update((list) => [...list, item]);
    if (durationMs > 0) {
      const timer = globalThis.setTimeout(() => this.dismiss(item.id), durationMs);
      this.timers.set(item.id, timer);
    }
    return item;
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      globalThis.clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toasts.update((list) => list.filter((item) => item.id !== id));
  }

  hideAll(): void {
    this.timers.forEach((timer) => globalThis.clearTimeout(timer));
    this.timers.clear();
    this.toasts.set([]);
  }
}
