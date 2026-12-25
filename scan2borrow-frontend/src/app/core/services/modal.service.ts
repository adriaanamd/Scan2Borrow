import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';

interface BootstrapModalInstance {
  show(): void;
  hide(): void;
}

interface BootstrapGlobal {
  Modal?: {
    getOrCreateInstance(el: Element): BootstrapModalInstance;
  };
}

@Injectable({ providedIn: 'root' })
export class ModalService {
  private readonly document = inject(DOCUMENT);

  instance(id: string): BootstrapModalInstance | null {
    const element = this.document.getElementById(id);
    const modal = (globalThis as unknown as { bootstrap?: BootstrapGlobal }).bootstrap?.Modal;
    return element && modal ? modal.getOrCreateInstance(element) : null;
  }

  show(id: string): void {
    this.instance(id)?.show();
  }

  hide(id: string): void {
    this.instance(id)?.hide();
  }

  reset(id: string): void {
    const element = this.document.getElementById(id) as HTMLFormElement | null;
    element?.reset?.();
  }
}
