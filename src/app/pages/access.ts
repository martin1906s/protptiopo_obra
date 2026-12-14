import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PROFILES, Profile, SCREENS } from '../core/access';
import { Session } from '../core/session';
import { Store } from '../core/store';
import { Blueprint } from '../shared/blueprint';
import { Brick } from '../shared/brick';
import { MonumentScene } from '../shared/monument-scene';

/**
 * Cuentas de demostración (datos ficticios, sin valor real).
 * Usuario = id del perfil o correo del usuario registrado. Contraseña común: obra2026.
 */
const DEMO_PASSWORD = 'obra2026';

/** Acceso: formulario de usuario y contraseña sobre la escena 3D. */
@Component({
  selector: 'app-access',
  imports: [MonumentScene, Brick, Blueprint],
  templateUrl: './access.html',
  styleUrl: './access.css',
})
export class AccessPage {
  private session = inject(Session);
  private store = inject(Store);
  private router = inject(Router);

  protected profiles = PROFILES;
  protected user = signal('');
  protected pass = signal('');
  protected error = signal('');
  protected showPass = signal(false);

  /** Rellena usuario y contraseña con el perfil elegido y enfoca el botón Entrar. */
  protected pick(p: Profile) {
    this.user.set(p.id);
    this.pass.set(DEMO_PASSWORD);
    this.error.set('');
    const goBtn = document.querySelector<HTMLButtonElement>('.go');
    goBtn?.scrollIntoView({ block: 'center' });
    goBtn?.focus();
  }

  protected submit(e: Event) {
    e.preventDefault();
    const u = this.user().trim().toLowerCase();
    const matchedUser = this.store.users().find(
      usr => usr.active && (usr.email.toLowerCase() === u || usr.name.toLowerCase() === u),
    );
    const profile =
      PROFILES.find(p => p.id === u || p.name.toLowerCase() === u) ??
      (matchedUser ? PROFILES.find(p => p.id === matchedUser.profileId) : undefined);

    if (!profile || this.pass().trim() !== DEMO_PASSWORD) {
      this.error.set('Usuario o contraseña incorrectos.');
      return;
    }
    this.session.login(profile.id);
    const first = SCREENS.find(s => s.key === profile.screens[0]);
    void this.router.navigateByUrl(first?.route ?? '/panorama');
  }
}
