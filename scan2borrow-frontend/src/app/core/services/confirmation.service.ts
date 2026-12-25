import { Injectable, signal } from '@angular/core';

export interface ConfirmationOptions {
  title?: string;
  message?: string;
  confirmLabel?: string;
  confirmClass?: string;
  onConfirm?: () => void | Promise<void>;
}

export interface ConfirmationState {
  title: string;
  message: string;
  confirmLabel: string;
  confirmClass: string;
  processing: boolean;
}

const DEFAULTS = {
  title: 'Confirm action',
  message: 'Are you sure you want to continue?',
  confirmLabel: 'Confirm',
  confirmClass: 'btn-danger',
};

@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  readonly state = signal<ConfirmationState | null>(null);
  private pending: {
    options: ConfirmationOptions;
    promise: Promise<boolean>;
    resolve: (value: boolean) => void;
    reject: (reason?: unknown) => void;
    settling: boolean;
  } | null = null;

  confirm(options: ConfirmationOptions = {}): Promise<boolean> {
    if (this.pending) return this.pending.promise;

    let resolvePromise!: (value: boolean) => void;
    let rejectPromise!: (reason?: unknown) => void;
    const promise = new Promise<boolean>((resolve, reject) => {
      resolvePromise = resolve;
      rejectPromise = reject;
    });

    this.pending = {
      options,
      promise,
      resolve: resolvePromise,
      reject: rejectPromise,
      settling: false,
    };

    this.state.set({
      title: options.title ?? DEFAULTS.title,
      message: options.message ?? DEFAULTS.message,
      confirmLabel: options.confirmLabel ?? DEFAULTS.confirmLabel,
      confirmClass: options.confirmClass ?? DEFAULTS.confirmClass,
      processing: false,
    });
    return promise;
  }

  async accept(): Promise<void> {
    const pending = this.pending;
    if (!pending || pending.settling) return;
    pending.settling = true;
    this.state.update((s) => (s ? { ...s, processing: true } : null));
    try {
      await pending.options.onConfirm?.();
      this.finish(true);
    } catch (error) {
      this.finish(false, error);
    }
  }

  cancel(): void {
    if (!this.pending || this.pending.settling) return;
    this.finish(false);
  }

  private finish(result: boolean, error: unknown = null): void {
    const pending = this.pending;
    if (!pending) return;
    this.pending = null;
    this.state.set(null);
    if (error) pending.reject(error);
    else pending.resolve(result);
  }
}
