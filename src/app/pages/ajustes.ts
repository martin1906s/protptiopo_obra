import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { PROFILES, SCREENS } from '../core/access';
import { Store } from '../core/store';
import { Tabs, TabItem } from '../shared/tabs';

/** Ajustes: Usuarios, matriz de permisos por perfil y estado de conexiones simuladas. */
@Component({
  selector: 'app-ajustes',
  imports: [FormsModule, Tabs],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Seguridad y configuración</span>
          <h1 class="page-title">Ajustes</h1>
          <p class="page-sub">Usuarios activos, alcance por perfil y estado de enlaces externos.</p>
        </div>
        <div class="row">
          <button type="button" class="btn" (click)="store.resetDemoData()">Restaurar datos iniciales</button>
          <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Nuevo usuario</button>
        </div>
      </div>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de ajustes" />

      <!-- USUARIOS -->
      @if (tab() === 'usuarios') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Usuarios registrados</h2>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Correo</th>
                  <th>Perfil</th>
                  <th>Estado</th>
                  <th class="r">Acción</th>
                </tr>
              </thead>
              <tbody>
                @for (u of store.users(); track u.id) {
                  <tr>
                    <td><strong>{{ u.name }}</strong></td>
                    <td class="muted">{{ u.email }}</td>
                    <td><span class="tag blue">{{ profileName(u.profileId) }}</span></td>
                    <td>
                      <span class="tag" [class.green]="u.active" [class.red]="!u.active">
                        {{ u.active ? 'Activo' : 'Inactivo' }}
                      </span>
                    </td>
                    <td class="r">
                      <button type="button" class="btn btn-sm" (click)="store.toggleUserActive(u.id)">
                        {{ u.active ? 'Desactivar' : 'Activar' }}
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- PERMISOS POR PERFIL -->
      @if (tab() === 'permisos') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Permisos por perfil</h2>
            <span class="eyebrow">Cada perfil ve solo sus pantallas y obras autorizadas</span>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Perfil</th>
                  <th>Obras visibles</th>
                  <th>Importes</th>
                  <th>Pantallas habilitadas</th>
                </tr>
              </thead>
              <tbody>
                @for (p of profiles; track p.id) {
                  <tr>
                    <td><strong>{{ p.name }}</strong></td>
                    <td>{{ p.projects === 'todas' ? 'Todas' : 'Solo obra asignada' }}</td>
                    <td>
                      <span class="tag" [class.green]="p.money" [class.yellow]="!p.money">
                        {{ p.money ? 'Visibles' : 'Ocultos' }}
                      </span>
                    </td>
                    <td>
                      <div class="row" style="gap: 6px;">
                        @for (sk of p.screens; track sk) {
                          <span class="tag">{{ screenLabel(sk) }}</span>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- INTEGRACIONES SIMULADAS -->
      @if (tab() === 'enlaces') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Enlaces externos</h2>
            <span class="sim-badge">Simulado</span>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Servicio</th>
                  <th>Uso en la plataforma</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Google Drive</strong></td>
                  <td class="muted">Respaldo de evidencias fotográficas y documentos de compradores</td>
                  <td><span class="sim-badge">Conectado · Simulado</span></td>
                </tr>
                <tr>
                  <td><strong>CRM Comercial</strong></td>
                  <td class="muted">Recepción de reservas confirmadas para abrir expedientes</td>
                  <td><span class="sim-badge">Enlace activo · Simulado</span></td>
                </tr>
                <tr>
                  <td><strong>Entidades bancarias</strong></td>
                  <td class="muted">Seguimiento manual de calificación crediticia y desembolso</td>
                  <td><span class="sim-badge">Consulta manual · Simulado</span></td>
                </tr>
                <tr>
                  <td><strong>GPS y cámara móvil</strong></td>
                  <td class="muted">Marcación de llegada de cuadrillas dentro de la geocerca de obra</td>
                  <td><span class="sim-badge">Activo · Simulado</span></td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      }
    </div>

    @if (showModal()) {
      <div class="modal-backdrop" (click)="showModal.set(false)">
        <div class="modal-box" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h2 class="section-title">Nuevo usuario</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="u-name">Nombre completo</label>
                  <input id="u-name" class="input" name="name" [(ngModel)]="form.name" required>
                </div>
                <div class="field">
                  <label for="u-mail">Correo electrónico</label>
                  <input id="u-mail" type="email" class="input" name="email" [(ngModel)]="form.email" required>
                </div>
                <div class="field">
                  <label for="u-prof">Perfil asignado</label>
                  <select id="u-prof" class="select" name="profileId" [(ngModel)]="form.profileId">
                    @for (p of profiles; track p.id) {
                      <option [value]="p.id">{{ p.name }}</option>
                    }
                  </select>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Crear usuario</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `.muted { color: var(--ink-2); font-size: 12.5px; }`,
})
export class AjustesPage {
  protected store = inject(Store);
  protected profiles = PROFILES;
  protected tab = signal('usuarios');
  protected showModal = signal(false);

  protected tabs = computed<TabItem[]>(() => [
    { key: 'usuarios', label: 'Usuarios', count: this.store.users().length, color: 'blue' },
    { key: 'permisos', label: 'Permisos por perfil', count: this.profiles.length, color: 'green' },
    { key: 'enlaces', label: 'Enlaces externos', color: 'yellow' },
  ]);

  protected form = { name: '', email: '', profileId: 'residente' };

  protected profileName(id: string) {
    return this.profiles.find(p => p.id === id)?.name ?? id;
  }

  protected screenLabel(key: string) {
    return SCREENS.find(s => s.key === key)?.label ?? key;
  }

  protected save() {
    if (!this.form.name.trim() || !this.form.email.trim()) return;
    this.store.addUser({ name: this.form.name.trim(), email: this.form.email.trim(), profileId: this.form.profileId });
    this.form = { name: '', email: '', profileId: 'residente' };
    this.showModal.set(false);
  }
}
