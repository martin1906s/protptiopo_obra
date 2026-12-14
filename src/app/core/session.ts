import { Injectable, computed, signal } from '@angular/core';
import { Profile, ScreenKey, profileById } from './access';

const KEY = 'obra-session';

/** Perfil activo. Se guarda en localStorage para sobrevivir a recargas. */
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly profileId = signal<string | null>(localStorage.getItem(KEY));

  readonly profile = computed<Profile | undefined>(() => profileById(this.profileId()));

  login(id: string) {
    this.profileId.set(id);
    localStorage.setItem(KEY, id);
  }

  logout() {
    this.profileId.set(null);
    localStorage.removeItem(KEY);
  }

  sees(screen: ScreenKey): boolean {
    return !!this.profile()?.screens.includes(screen);
  }
}
