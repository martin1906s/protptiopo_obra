import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { AttendanceStatus, WorkdayEntry } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';
import { Brick } from '../shared/brick';

/** Personal: Trabajadores, Asistencia por obra, Consolidado de jornadas y Marcación móvil simulada. */
@Component({
  selector: 'app-personal',
  imports: [CurrencyPipe, FormsModule, Tabs, Brick],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Fuerza laboral y cuadrillas</span>
          <h1 class="page-title">Personal</h1>
          <p class="page-sub">Registro diario de asistencia, jornadas confirmadas y consolidado referencial.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showWorkerModal.set(true)">+ Nuevo trabajador</button>
      </div>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de personal" />

      <!-- PESTAÑA 1: TRABAJADORES -->
      @if (tab() === 'trabajadores') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Listado de trabajadores</h2>
            <select class="select filter-sel" [ngModel]="filterProject()" (ngModelChange)="filterProject.set($event)" aria-label="Filtrar por obra">
              <option value="ALL">Todas las obras visibles</option>
              @for (p of store.visibleProjects(); track p.id) {
                <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
              }
            </select>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Trabajador</th>
                  <th>Oficio</th>
                  <th>Cuadrilla</th>
                  <th>Obra</th>
                  @if (canSeeMoney()) {
                    <th class="r">Jornal ref.</th>
                  }
                  <th>Teléfono</th>
                </tr>
              </thead>
              <tbody>
                @for (w of filteredWorkers(); track w.id) {
                  <tr>
                    <td><strong>{{ w.name }}</strong></td>
                    <td>{{ w.role }}</td>
                    <td class="muted">{{ w.crew }}</td>
                    <td><span class="tag blue">{{ projectCode(w.projectId) }}</span></td>
                    @if (canSeeMoney()) {
                      <td class="r num">{{ w.dailyRate | currency:'USD':'symbol':'1.0-0' }}</td>
                    }
                    <td class="num muted">{{ w.phone }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- PESTAÑA 2: ASISTENCIA / REGISTRO DE JORNADA -->
      @if (tab() === 'asistencia') {
        <div class="grid-asymmetric">
          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Registrar jornada diaria</h2>
            </div>
            <div class="panel-pad stack-sm">
              <div class="form-grid">
                <div class="field">
                  <label for="j-obra">Obra</label>
                  <select id="j-obra" class="select" [ngModel]="dayProject()" (ngModelChange)="onProjectChange($event)">
                    @for (p of store.visibleProjects(); track p.id) {
                      <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label for="j-fecha">Fecha</label>
                  <input id="j-fecha" type="date" class="input" [(ngModel)]="dayDate">
                </div>
              </div>

              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Trabajador</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (w of workersInSelectedProject(); track w.id) {
                      <tr>
                        <td>
                          <strong>{{ w.name }}</strong>
                          <div class="muted">{{ w.role }}</div>
                        </td>
                        <td>
                          <div class="row">
                            @for (st of statuses; track st) {
                              <button
                                type="button"
                                class="btn btn-sm"
                                [class.btn-ink]="statusOf(w.id) === st"
                                (click)="setStatus(w.id, st)">
                                {{ st }}
                              </button>
                            }
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <div class="row">
                <button type="button" class="btn btn-primary" (click)="saveWorkday()">Confirmar jornada</button>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Jornadas registradas</h2>
            </div>
            <ul class="wd-list">
              @for (wd of store.visibleWorkdays(); track wd.id) {
                <li>
                  <div class="row-between">
                    <strong class="num">{{ wd.date }} · {{ projectCode(wd.projectId) }}</strong>
                    <span class="tag green">{{ countPresent(wd.entries) }}/{{ wd.entries.length }} presentes</span>
                  </div>
                  <div class="muted">Registró: {{ wd.recordedBy }} · Ausencias: {{ countAbsent(wd.entries) }}</div>
                </li>
              }
            </ul>
          </section>
        </div>
      }

      <!-- PESTAÑA 3: CONSOLIDADO DE JORNADAS -->
      @if (tab() === 'consolidado') {
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="section-title">Consolidado por trabajador</h2>
            </div>
            @if (canSeeMoney()) {
              <span class="eyebrow">Total referencial: {{ totalConsolidated() | currency:'USD':'symbol':'1.0-0' }}</span>
            }
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Trabajador</th>
                  <th>Obra</th>
                  <th class="r">Jornadas</th>
                  <th class="r">Horas</th>
                  <th class="r">Ausencias</th>
                  @if (canSeeMoney()) {
                    <th class="r">Total ilustrativo</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (w of store.visibleWorkers(); track w.id) {
                  @let s = store.workerSummary(w.id);
                  <tr>
                    <td><strong>{{ w.name }}</strong></td>
                    <td><span class="tag blue">{{ projectCode(w.projectId) }}</span></td>
                    <td class="r num">{{ s.days }}</td>
                    <td class="r num">{{ s.hours }} h</td>
                    <td class="r num">{{ s.absences }}</td>
                    @if (canSeeMoney()) {
                      <td class="r num"><strong>{{ s.totalPay | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- PESTAÑA 4: MARCACIÓN MÓVIL (SIMULADA) -->
      @if (tab() === 'movil') {
        <section class="panel panel-pad stack">
          <div class="row-between">
            <div>
              <h2 class="section-title">Marcación móvil en obra</h2>
              <p class="page-sub">Captura de llegada con validación de ubicación en frente de trabajo.</p>
            </div>
            <span class="sim-badge">GPS y cámara · Simulado</span>
          </div>

          <div class="grid-2">
            <div class="mobile-mock">
              <div class="geo-box">
                <app-brick color="green" [w]="60" [h]="20" />
                <div>
                  <strong>Geocerca activa · Carapungo</strong>
                  <div class="muted">Radio 80 m · Coordenadas validadas (Simulado)</div>
                </div>
              </div>
              <div class="field">
                <label for="m-worker">Trabajador</label>
                <select id="m-worker" class="select" [(ngModel)]="mobileWorkerId">
                  @for (w of store.visibleWorkers(); track w.id) {
                    <option [value]="w.id">{{ w.name }} ({{ projectCode(w.projectId) }})</option>
                  }
                </select>
              </div>
              <button type="button" class="btn btn-primary" (click)="markArrival()">Marcar llegada</button>
            </div>

            <div class="stack-sm">
              <span class="eyebrow">Marcaciones de hoy</span>
              @if (mobileLogs().length === 0) {
                <p class="muted">Presione "Marcar llegada" para registrar una entrada con geocerca simulada.</p>
              } @else {
                <ul class="wd-list">
                  @for (m of mobileLogs(); track m.at) {
                    <li>
                      <div class="row-between">
                        <strong>{{ m.name }}</strong>
                        <span class="tag green">Dentro de obra</span>
                      </div>
                      <div class="muted num">{{ m.at }} · Foto verificada · Simulado</div>
                    </li>
                  }
                </ul>
              }
            </div>
          </div>
        </section>
      }
    </div>

    @if (showWorkerModal()) {
      <div class="modal-backdrop" (click)="showWorkerModal.set(false)">
        <div class="modal-box" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h2 class="section-title">Nuevo trabajador</h2>
            <button type="button" class="btn btn-sm" (click)="showWorkerModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="createWorker()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="w-name">Nombre completo</label>
                  <input id="w-name" class="input" name="name" [(ngModel)]="workerForm.name" required>
                </div>
                <div class="field">
                  <label for="w-role">Oficio</label>
                  <input id="w-role" class="input" name="role" [(ngModel)]="workerForm.role" required placeholder="Albañil, Fierrero...">
                </div>
                <div class="field">
                  <label for="w-crew">Cuadrilla</label>
                  <input id="w-crew" class="input" name="crew" [(ngModel)]="workerForm.crew" required>
                </div>
                <div class="field">
                  <label for="w-proj">Obra asignada</label>
                  <select id="w-proj" class="select" name="projectId" [(ngModel)]="workerForm.projectId">
                    @for (p of store.visibleProjects(); track p.id) {
                      <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label for="w-rate">Jornal diario ref. (USD)</label>
                  <input id="w-rate" type="number" class="input" name="dailyRate" [(ngModel)]="workerForm.dailyRate" min="15" required>
                </div>
                <div class="field full">
                  <label for="w-phone">Teléfono</label>
                  <input id="w-phone" class="input" name="phone" [(ngModel)]="workerForm.phone">
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showWorkerModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .filter-sel { width: auto; min-width: 210px; }
    .muted { color: var(--ink-2); font-size: 12.5px; }
    .wd-list { list-style: none; margin: 0; padding: 0; }
    .wd-list li { padding: 13px 20px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 3px; }
    .wd-list li:last-child { border-bottom: 0; }
    .mobile-mock { display: flex; flex-direction: column; gap: 14px; padding: 18px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface-alt); }
    .geo-box { display: flex; align-items: center; gap: 14px; }
  `,
})
export class PersonalPage {
  protected store = inject(Store);
  private session = inject(Session);

  protected tab = signal('trabajadores');
  protected filterProject = signal('ALL');
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);

  protected tabs = computed<TabItem[]>(() => [
    { key: 'trabajadores', label: 'Trabajadores', count: this.store.visibleWorkers().length, color: 'blue' },
    { key: 'asistencia', label: 'Asistencia', count: this.store.visibleWorkdays().length, color: 'green' },
    { key: 'consolidado', label: 'Consolidado', color: 'yellow' },
    { key: 'movil', label: 'Marcación móvil', color: 'red' },
  ]);

  protected filteredWorkers = computed(() => {
    const fp = this.filterProject();
    return this.store.visibleWorkers().filter(w => fp === 'ALL' || w.projectId === fp);
  });

  protected dayProject = signal(this.store.visibleProjects()[0]?.id ?? 'PA');
  protected dayDate = new Date().toISOString().slice(0, 10);
  protected statuses: AttendanceStatus[] = ['Presente', 'Medio día', 'Ausente'];
  private draftStatus = signal<Record<string, AttendanceStatus>>({});

  protected workersInSelectedProject = computed(() =>
    this.store.visibleWorkers().filter(w => w.projectId === this.dayProject())
  );

  protected totalConsolidated = computed(() =>
    this.store.visibleWorkers().reduce((acc, w) => acc + this.store.workerSummary(w.id).totalPay, 0)
  );

  protected mobileWorkerId = this.store.visibleWorkers()[0]?.id ?? 'TR-01';
  protected mobileLogs = signal<{ name: string; at: string }[]>([]);

  protected showWorkerModal = signal(false);
  protected workerForm = {
    name: '',
    role: 'Albañil',
    crew: 'Cuadrilla A · Estructura',
    projectId: this.store.visibleProjects()[0]?.id ?? 'PA',
    dailyRate: 28,
    phone: '099-000-0000',
  };

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
  }

  protected onProjectChange(id: string) {
    this.dayProject.set(id);
    this.draftStatus.set({});
  }

  protected statusOf(workerId: string): AttendanceStatus {
    return this.draftStatus()[workerId] ?? 'Presente';
  }

  protected setStatus(workerId: string, st: AttendanceStatus) {
    this.draftStatus.update(m => ({ ...m, [workerId]: st }));
  }

  protected saveWorkday() {
    const entries: WorkdayEntry[] = this.workersInSelectedProject().map(w => {
      const st = this.statusOf(w.id);
      return { workerId: w.id, status: st, hours: st === 'Presente' ? 8 : st === 'Medio día' ? 4 : 0 };
    });
    if (!entries.length) return;
    this.store.addWorkday(this.dayDate, this.dayProject(), entries);
  }

  protected countPresent(entries: WorkdayEntry[]) {
    return entries.filter(e => e.status !== 'Ausente').length;
  }

  protected countAbsent(entries: WorkdayEntry[]) {
    return entries.filter(e => e.status === 'Ausente').length;
  }

  protected markArrival() {
    const w = this.store.workers().find(x => x.id === this.mobileWorkerId);
    if (!w) return;
    const now = new Date().toTimeString().slice(0, 5);
    this.mobileLogs.update(list => [{ name: w.name, at: `${this.dayDate} ${now}` }, ...list]);
    this.store.addWorkday(this.dayDate, w.projectId, [{ workerId: w.id, status: 'Presente', hours: 8, note: 'Marcación móvil simulada' }]);
  }

  protected createWorker() {
    if (!this.workerForm.name.trim()) return;
    this.store.addWorker({ ...this.workerForm, name: this.workerForm.name.trim() });
    this.workerForm.name = '';
    this.showWorkerModal.set(false);
  }
}
