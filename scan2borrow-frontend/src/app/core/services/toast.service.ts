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
  readonly toasts = signal<ToastItem[]>([]);

  show(message: unknown, type: ToastType = 'info'): ToastItem {
    const item: ToastItem = {
      id: this.nextId++,
      message: String(message ?? ''),
      type,
    };
    this.toasts.update((list) => [...list, item]);
    return item;
  }

  dismiss(id: number): void {
    this.toasts.update((list) => list.filter((item) => item.id !== id));
  }

  hideAll(): void {
    this.toasts.set([]);
  }
}
