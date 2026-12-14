import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { EvidenceItem } from '../core/models';
import { Brick, BrickStack } from '../shared/brick';
import { Tabs, TabItem } from '../shared/tabs';
import { IsoScene } from '../shared/iso-scene';

/** Ficha integral de obra: Cronograma, Avance, Parte diario, Evidencias e Historial. */
@Component({
  selector: 'app-obra-detail',
  imports: [CurrencyPipe, FormsModule, RouterLink, Brick, BrickStack, Tabs, IsoScene],
  template: `
    @if (project(); as p) {
      @let pct = store.projectProgress(p);
      @let costs = store.projectCosts(p.id);
      @let budgetSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
      <div class="stack">
        <div class="page-head">
          <div>
            <a routerLink="/obras" class="back-link">← Volver a Obras</a>
            <h1 class="page-title">{{ p.code }} · {{ p.name }}</h1>
            <p class="page-sub">{{ p.location }} · Residente: {{ p.resident }} · Supervisión: {{ p.supervisor }}</p>
          </div>
          <div class="row">
            <span class="tag" [class.yellow]="p.state === 'Con atraso'" [class.blue]="p.state === 'Iniciado'" [class.green]="p.state === 'En curso'">
              {{ p.state }}
            </span>
          </div>
        </div>

        <!-- Separación explícita: Avance físico vs Costo financiero -->
        <section class="metrics-strip">
          <div class="metric-cell">
            <span class="eyebrow">Avance físico</span>
            <span class="metric-val num">{{ pct }}%</span>
            <span class="metric-meta">{{ doneStages() }} de {{ p.stages.length }} etapas terminadas</span>
          </div>
          <div class="metric-cell">
            <span class="eyebrow">Tareas completadas</span>
            <span class="metric-val num">{{ doneTasks() }} / {{ p.tasks.length }}</span>
            <span class="metric-meta">Seguimiento en campo</span>
          </div>
          @if (canSeeMoney()) {
            <div class="metric-cell">
              <span class="eyebrow">Ejecutado financiero</span>
              <span class="metric-val num">{{ costs.total | currency:'USD':'symbol':'1.0-0' }}</span>
              <span class="metric-meta">Presupuesto: {{ budgetSum | currency:'USD':'symbol':'1.0-0' }}</span>
            </div>
          }
          <div class="metric-cell">
            <span class="eyebrow">Partes y evidencias</span>
            <span class="metric-val num">{{ p.reports.length }} · {{ p.evidences.length }}</span>
            <span class="metric-meta">Último registro: {{ p.reports[0]?.date ?? 'Sin partes' }}</span>
          </div>
        </section>

        <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de obra" />

        <!-- PESTAÑA 1: CRONOGRAMA Y TAREAS -->
        @if (tab() === 'cronograma') {
          <div class="grid-asymmetric">
            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Cronograma de etapas</h2>
                <span class="eyebrow">{{ p.startDate }} → {{ p.endDate }}</span>
              </div>
              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Etapa</th>
                      <th>Plazo</th>
                      <th>Estado</th>
                      <th class="r">Avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (s of p.stages; track s.id) {
                      <tr>
                        <td><strong>{{ s.name }}</strong></td>
                        <td class="num muted">{{ s.plannedStart }} · {{ s.plannedEnd }}</td>
                        <td>
                          <span class="tag"
                            [class.green]="s.status === 'Terminada'"
                            [class.blue]="s.status === 'En curso'"
                            [class.yellow]="s.status === 'Con atraso'">
                            {{ s.status }}
                          </span>
                        </td>
                        <td class="r num"><strong>{{ s.progress }}%</strong></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Tareas activas</h2>
              </div>
              <div class="panel-pad stack-sm">
                <form class="task-add" (ngSubmit)="createTask()">
                  <input class="input" name="taskTitle" [(ngModel)]="newTaskTitle" placeholder="Nueva tarea en frente..." required>
                  <input class="input" name="taskResp" [(ngModel)]="newTaskResp" placeholder="Responsable" required>
                  <button type="submit" class="btn btn-primary">Agregar</button>
                </form>

                @if (p.tasks.length === 0) {
                  <div class="empty-state">
                    <app-iso-scene variant="empty" />
                    <p>No hay tareas registradas en esta obra.</p>
                  </div>
                } @else {
                  <ul class="task-list">
                    @for (t of p.tasks; track t.id) {
                      <li>
                        <label class="chk-row">
                          <input type="checkbox" [checked]="t.done" (change)="store.toggleTask(p.id, t.id)">
                          <span [class.done]="t.done">{{ t.title }}</span>
                        </label>
                        <span class="t-meta">{{ t.responsible }} · {{ t.dueDate }}</span>
                      </li>
                    }
                  </ul>
                }
              </div>
            </section>
          </div>
        }

        <!-- PESTAÑA 2: AVANCE FÍSICO POR BLOQUES -->
        @if (tab() === 'avance') {
          <section class="panel panel-pad stack">
            <div class="row-between">
              <div>
                <h2 class="section-title">Control de avance físico por etapa</h2>
                <p class="page-sub">Ajuste el porcentaje real medido en campo. Este avance se mantiene separado de los costos.</p>
              </div>
              <app-brick-stack [percent]="pct" [color]="p.color" [levels]="5" [width]="62" />
            </div>

            <div class="stage-bars">
              @for (s of p.stages; track s.id) {
                <div class="stage-row">
                  <div class="row-between">
                    <strong>{{ s.name }}</strong>
                    <span class="num"><strong>{{ s.progress }}%</strong></span>
                  </div>
                  <div class="bar-track" aria-hidden="true">
                    <div class="bar-fill" [style.width.%]="s.progress" [class]="p.color"></div>
                  </div>
                  <div class="row">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      [value]="s.progress"
                      (change)="onSlide(p.id, s.id, $event)"
                      [attr.aria-label]="'Porcentaje de avance para ' + s.name">
                    <button type="button" class="btn btn-sm" (click)="store.updateStageProgress(p.id, s.id, Math.min(100, s.progress + 10))">+10%</button>
                  </div>
                </div>
              }
            </div>
          </section>
        }

        <!-- PESTAÑA 3: PARTE DIARIO -->
        @if (tab() === 'parte') {
          <div class="grid-asymmetric">
            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Registrar parte diario</h2>
              </div>
              <form class="panel-pad stack-sm" (ngSubmit)="saveReport()">
                <div class="form-grid">
                  <div class="field">
                    <label for="pd-date">Fecha</label>
                    <input id="pd-date" type="date" class="input" name="date" [(ngModel)]="reportForm.date" required>
                  </div>
                  <div class="field">
                    <label for="pd-workers">Trabajadores en frente</label>
                    <input id="pd-workers" type="number" class="input" name="workersPresent" [(ngModel)]="reportForm.workersPresent" min="0" required>
                  </div>
                  <div class="field full">
                    <label for="pd-sum">Resumen de trabajos realizados</label>
                    <textarea id="pd-sum" class="textarea" name="summary" [(ngModel)]="reportForm.summary" required placeholder="Detalle actividades completadas hoy..."></textarea>
                  </div>
                  <div class="field">
                    <label for="pd-delta">Incremento de avance de etapa (%)</label>
                    <input id="pd-delta" type="number" class="input" name="progressDelta" [(ngModel)]="reportForm.progressDelta" min="0" max="25">
                  </div>
                  <div class="field">
                    <label for="pd-inc">Novedad o incidente (opcional)</label>
                    <input id="pd-inc" class="input" name="incident" [(ngModel)]="reportForm.incident" placeholder="Ej. lluvia, falta de material">
                  </div>
                </div>
                <div class="row">
                  <button type="submit" class="btn btn-primary">Guardar parte diario</button>
                </div>
              </form>
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Partes registrados</h2>
              </div>
              @if (p.reports.length === 0) {
                <div class="empty-state">
                  <app-iso-scene variant="empty" />
                  <p>Aún no existen partes diarios en esta obra.</p>
                </div>
              } @else {
                <ul class="report-list">
                  @for (r of p.reports; track r.id) {
                    <li>
                      <div class="row-between">
                        <strong class="num">{{ r.date }}</strong>
                        <span class="tag green">+{{ r.progressDelta }}% avance</span>
                      </div>
                      <p class="rep-txt">{{ r.summary }}</p>
                      <div class="rep-meta">{{ r.author }} · {{ r.workersPresent }} trabajadores</div>
                      @if (r.incident) {
                        <div class="rep-inc">Novedad: {{ r.incident }}</div>
                      }
                    </li>
                  }
                </ul>
              }
            </section>
          </div>
        }

        <!-- PESTAÑA 4: EVIDENCIAS (Drive simulado) -->
        @if (tab() === 'evidencias') {
          <section class="panel">
            <div class="panel-head">
              <div class="row">
                <h2 class="section-title">Evidencias fotográficas</h2>
                <span class="sim-badge">Google Drive · Simulado</span>
              </div>
            </div>
            <div class="panel-pad stack">
              <form class="ev-form" (ngSubmit)="saveEvidence()">
                <input class="input" name="evTitle" [(ngModel)]="evTitle" placeholder="Descripción de la evidencia..." required>
                <select class="select" name="evStage" [(ngModel)]="evStage">
                  @for (s of p.stages; track s.id) {
                    <option [value]="s.name">{{ s.name }}</option>
                  }
                </select>
                <label class="btn" style="cursor: pointer;">
                  <span>{{ evImageName() ? evImageName() : 'Adjuntar foto' }}</span>
                  <input type="file" accept="image/*" (change)="onEvidenceFile($event)" hidden>
                </label>
                <button type="submit" class="btn btn-primary">Subir evidencia</button>
              </form>

              <div class="grid-2">
                @for (ev of p.evidences; track ev.id) {
                  <div class="ev-card">
                    <div class="ev-thumb">
                      @if (ev.imageData) {
                        <img [src]="ev.imageData" [alt]="ev.title" class="ev-img" />
                      } @else {
                        <app-brick [color]="ev.color" [w]="64" [h]="22" />
                      }
                    </div>
                    <div class="ev-info">
                      <strong>{{ ev.title }}</strong>
                      <span>{{ ev.stage }}</span>
                      <div class="row-between">
                        <span class="num">{{ ev.date }} · {{ ev.author }}</span>
                        <span class="tag green">{{ ev.driveStatus }}</span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </section>
        }

        <!-- PESTAÑA 5: HISTORIAL DE LA OBRA -->
        @if (tab() === 'historial') {
          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Historial de cambios de la obra</h2>
            </div>
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Fecha y hora</th>
                    <th>Módulo</th>
                    <th>Responsable</th>
                    <th>Detalle</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of projectHistory(); track a.id) {
                    <tr>
                      <td class="num muted">{{ a.at }}</td>
                      <td><span class="tag">{{ a.module }}</span></td>
                      <td>{{ a.actor }}</td>
                      <td>{{ a.summary }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="panel empty-state">
        <app-iso-scene variant="empty" />
        <p>No se encontró la obra solicitada o su perfil no tiene acceso a ella.</p>
        <a routerLink="/obras" class="btn btn-primary">Volver a Obras</a>
      </div>
    }
  `,
  styles: `
    .back-link { display: inline-block; font-size: 13px; color: var(--ink-2); text-decoration: none; margin-bottom: 6px; }
    .back-link:hover { color: var(--ink); }
    .muted { color: var(--ink-2); font-size: 12.5px; }

    .task-add { display: grid; grid-template-columns: 1.3fr 1fr auto; gap: 8px; }
    .task-list { list-style: none; margin: 0; padding: 0; }
    .task-list li {
      display: flex; flex-direction: column; gap: 2px;
      padding: 10px 0; border-bottom: 1px solid var(--line);
    }
    .task-list li:last-child { border-bottom: 0; }
    .chk-row { display: flex; align-items: center; gap: 10px; cursor: pointer; font-weight: 500; }
    .chk-row .done { text-decoration: line-through; color: var(--ink-2); }
    .t-meta { font-size: 12px; color: var(--ink-2); padding-left: 24px; }

    .stage-bars { display: flex; flex-direction: column; gap: 18px; }
    .stage-row { display: flex; flex-direction: column; gap: 8px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
    .stage-row:last-child { border-bottom: 0; padding-bottom: 0; }
    .bar-track { height: 10px; background: var(--bg); border-radius: 4px; overflow: hidden; border: 1px solid var(--line); }
    .bar-fill { height: 100%; border-radius: 3px; transition: width 220ms var(--ease); }
    .bar-fill.blue { background: var(--blue); }
    .bar-fill.green { background: var(--green); }
    .bar-fill.yellow { background: var(--yellow); }
    .bar-fill.red { background: var(--red); }

    .report-list { list-style: none; margin: 0; padding: 0; }
    .report-list li { padding: 16px 20px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 6px; }
    .report-list li:last-child { border-bottom: 0; }
    .rep-txt { margin: 0; font-size: 13.5px; }
    .rep-meta { font-size: 12px; color: var(--ink-2); }
    .rep-inc { font-size: 12.5px; color: #961E18; background: var(--red-soft); padding: 6px 10px; border-radius: 6px; }

    .ev-form { display: grid; grid-template-columns: 1.4fr 1fr auto auto; gap: 10px; }
    .ev-card {
      display: flex; gap: 14px; align-items: center;
      padding: 14px 16px; border: 1px solid var(--line); border-radius: var(--radius-sm); background: var(--surface-alt);
    }
    .ev-thumb {
      width: 92px; height: 70px; flex: none; overflow: hidden;
      display: grid; place-items: center;
      background: var(--bg); border: 1px solid var(--line); border-radius: 6px;
    }
    .ev-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .ev-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
    .ev-info span { color: var(--ink-2); font-size: 12px; }

    @media (max-width: 720px) {
      .task-add, .ev-form { grid-template-columns: 1fr; }
    }
  `,
})
export class ObraDetailPage {
  protected store = inject(Store);
  private session = inject(Session);
  /** Recibe el parámetro :id de la ruta; se reactiva si cambia sin recrear el componente. */
  readonly id = input('');
  protected Math = Math;

  private projectId = computed(() => this.id());
  protected tab = signal('cronograma');

  protected project = computed(() =>
    this.store.visibleProjects().find(p => p.id === this.projectId())
  );
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);
  protected doneStages = computed(() => this.project()?.stages.filter(s => s.status === 'Terminada').length ?? 0);
  protected doneTasks = computed(() => this.project()?.tasks.filter(t => t.done).length ?? 0);
  protected projectHistory = computed(() =>
    this.store.activity().filter(a => a.projectId === this.projectId())
  );

  protected tabs = computed<TabItem[]>(() => {
    const p = this.project();
    return [
      { key: 'cronograma', label: 'Cronograma', count: p?.stages.length, color: 'blue' },
      { key: 'avance', label: 'Avance físico', color: 'green' },
      { key: 'parte', label: 'Parte diario', count: p?.reports.length, color: 'yellow' },
      { key: 'evidencias', label: 'Evidencias', count: p?.evidences.length, color: 'red' },
      { key: 'historial', label: 'Historial', count: this.projectHistory().length },
    ];
  });

  protected newTaskTitle = '';
  protected newTaskResp = '';
  protected reportForm = {
    date: new Date().toISOString().slice(0, 10),
    workersPresent: 7,
    summary: '',
    progressDelta: 3,
    incident: '',
  };
  protected evTitle = '';
  protected evStage = '';
  protected evImageData = signal<string | undefined>(undefined);
  protected evImageName = signal<string>('');

  constructor() {
    const firstStage = this.project()?.stages[0]?.name ?? '';
    this.evStage = firstStage;
  }

  protected onSlide(projectId: string, stageId: string, event: Event) {
    const val = Number((event.target as HTMLInputElement).value);
    this.store.updateStageProgress(projectId, stageId, val);
  }

  protected createTask() {
    const p = this.project();
    if (!p || !this.newTaskTitle.trim() || !this.newTaskResp.trim()) return;
    this.store.addTask(p.id, p.stages[0]?.id ?? '', this.newTaskTitle, this.newTaskResp, new Date().toISOString().slice(0, 10));
    this.newTaskTitle = '';
    this.newTaskResp = '';
  }

  protected saveReport() {
    const p = this.project();
    if (!p || !this.reportForm.summary.trim()) return;
    this.store.addDailyReport(p.id, {
      date: this.reportForm.date,
      workersPresent: Number(this.reportForm.workersPresent) || 0,
      summary: this.reportForm.summary.trim(),
      progressDelta: Number(this.reportForm.progressDelta) || 0,
      incident: this.reportForm.incident.trim() || undefined,
    });
    this.reportForm.summary = '';
    this.reportForm.incident = '';
  }

  protected onEvidenceFile(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.evImageName.set(file.name.slice(0, 18));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        this.evImageData.set(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  protected saveEvidence() {
    const p = this.project();
    if (!p || !this.evTitle.trim()) return;
    const colors: EvidenceItem['color'][] = ['blue', 'green', 'yellow', 'red'];
    const c = colors[p.evidences.length % colors.length];
    this.store.addEvidence(p.id, this.evTitle, this.evStage || p.stages[0]?.name || 'General', c, this.evImageData());
    this.evTitle = '';
    this.evImageData.set(undefined);
    this.evImageName.set('');
  }
}
