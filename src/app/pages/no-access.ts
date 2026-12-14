import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Session } from '../core/session';

@Component({
  selector: 'app-no-access',
  imports: [RouterLink],
  template: `
    <section class="empty">
      <h1>Sin acceso</h1>
      <p>Este perfil no tiene permiso para ver esta sección.</p>
      <a routerLink="/acceso" (click)="session.logout()">Cambiar perfil</a>
    </section>
  `,
  styles: `
    .empty { max-width: 420px; padding: 48px 0; }
    h1 { font-family: var(--font-title); font-weight: 500; font-size: 32px; margin: 0 0 8px; }
    p { color: var(--ink-2); }
  `,
})
export class NoAccessPage {
  protected session = inject(Session);
}
