import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { SCREENS, PROFILES } from '../core/access';
import { Session } from '../core/session';

/** Estructura de navegación: barra lateral contraíble y un solo scroll de página. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
})
export class Shell {
  protected session = inject(Session);
  private router = inject(Router);

  protected collapsed = signal(localStorage.getItem('obra-nav') === 'closed');
  protected menuOpen = signal(false);

  protected items = computed(() => {
    const profile = this.session.profile();
    if (!profile) return [];
    return SCREENS.filter(s => profile.screens.includes(s.key));
  });

  protected toggle() {
    this.collapsed.update(v => !v);
    localStorage.setItem('obra-nav', this.collapsed() ? 'closed' : 'open');
  }

  protected logout() {
    this.session.logout();
    this.router.navigateByUrl('/acceso');
  }

  protected profileColor = computed(() => PROFILES.find(p => p.id === this.session.profile()?.id)?.color ?? 'blue');
}
