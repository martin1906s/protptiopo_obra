import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { PROFILES, Profile, SCREENS } from '../core/access';
import { Session } from '../core/session';
import { Blueprint } from '../shared/blueprint';
import { Brick } from '../shared/brick';
import { MonumentScene } from '../shared/monument-scene';

/**
 * Cuentas de demostración (datos ficticios, sin valor real).
 * Usuario = id del perfil. Contraseña común de la demo.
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
  private router = inject(Router);

  protected profiles = PROFILES;
  protected user = signal('');
  protected pass = signal('');
  protected error = signal('');
  protected showPass = signal(false);

  /** Rellena usuario y contraseña con el perfil elegido (sin iniciar sesión). */
  protected pick(p: Profile) {
    this.user.set(p.id);
    this.pass.set(DEMO_PASSWORD);
    this.error.set('');
  }

  protected submit(e: Event) {
    e.preventDefault();
    const u = this.user().trim().toLowerCase();
    const profile = PROFILES.find(p => p.id === u);
    if (!profile || this.pass() !== DEMO_PASSWORD) {
      this.error.set('Usuario o contraseña incorrectos.');
      return;
    }
    this.session.login(profile.id);
    const first = SCREENS.find(s => s.key === profile.screens[0]);
    this.router.navigateByUrl(first?.route ?? '/panorama');
  }
}
