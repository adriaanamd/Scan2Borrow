import { Component } from '@angular/core';

@Component({
  selector: 'app-auth-brand',
  host: {
    class: 'auth-brand-panel',
    'aria-label': 'Scan2Borrow brand',
  },
  template: `
    <img
      class="auth-brand-logo"
      src="/scan2borrow/public/logo.png"
      alt="Binalbagan Catholic College seal"
    />
    <div class="auth-brand-wordmark">Scan2Borrow</div>
    <p>School Library</p>
  `,
})
export class AuthBrandComponent {}
