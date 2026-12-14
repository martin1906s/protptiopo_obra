import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { ToastService } from '../core/toast';
import { Tabs, TabItem } from '../shared/tabs';
import { BrickStack } from '../shared/brick';

/** Reportes: Informe de obra imprimible, reporte administrativo exportable a CSV e historial general. */
@Component({
  selector: 'app-reportes',
  imports: [CurrencyPipe, FormsModule, Tabs, BrickStack],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Informes y trazabilidad</span>
          <h1 class="page-title">Reportes</h1>
          <p class="page-sub">Resúmenes imprimibles de obra, indicadores administrativos y bitácora de cambios.</p>
        </div>
        <div class="row no-print">
          <button type="button" class="btn" (click)="exportCsv()">Exportar CSV</button>
          <button type="button" class="btn btn-primary" (click)="printReport()">Imprimir</button>
        </div>
      </div>

      <div class="no-print">
        <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de reportes" />
      </div>

      <!-- PESTAÑA 1: REPORTE DE OBRA (IMPRIMIBLE) -->
      @if (tab() === 'obra') {
        <section class="panel panel-pad stack">
          <div class="row-between">
            <div>
              <span class="eyebrow">Informe ejecutivo de obra</span>
              <h2 class="section-title">{{ selectedProject()?.code }} · {{ selectedProject()?.name }}</h2>
            </div>
            <select class="select no-print" style="width: auto; min-width: 240px;" [ngModel]="projectId()" (ngModelChange)="projectId.set($event)" aria-label="Seleccionar obra">
              @for (p of store.visibleProjects(); track p.id) {
                <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
              }
            </select>
          </div>

          @if (selectedProject(); as p) {
            @let pct = store.projectProgress(p);
            @let c = store.projectCosts(p.id);
            @let bSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
            <div class="grid-asymmetric">
              <div class="stack-sm">
                <div class="row">
                  <app-brick-stack [percent]="pct" [color]="p.color" [levels]="5" [width]="54" />
                  <div class="stack-sm" style="gap: 4px;">
                    <strong>Ubicación: {{ p.location }}</strong>
                    <span class="muted">Residente: {{ p.resident }} · Supervisión: {{ p.supervisor }}</span>
                    <span class="muted num">Plazo: {{ p.startDate }} → {{ p.endDate }}</span>
                  </div>
                </div>
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Etapa</th>
                      <th>Estado</th>
                      <th class="r">Avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (s of p.stages; track s.id) {
                      <tr>
                        <td>{{ s.name }}</td>
                        <td>{{ s.status }}</td>
                        <td class="r num"><strong>{{ s.progress }}%</strong></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              @if (canSeeMoney()) {
                <div class="stack-sm">
                  <span class="eyebrow">Resumen financiero de la obra</span>
                  <table class="tbl">
                    <thead>
                      <tr>
                        <th>Categoría</th>
                        <th class="r">Presupuesto</th>
                        <th class="r">Ejecutado</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr><td>Materiales</td><td class="r num">{{ p.budget.materiales | currency:'USD':'symbol':'1.0-0' }}</td><td class="r num">{{ c.materiales | currency:'USD':'symbol':'1.0-0' }}</td></tr>
                      <tr><td>Mano de obra</td><td class="r num">{{ p.budget.manoObra | currency:'USD':'symbol':'1.0-0' }}</td><td class="r num">{{ c.manoObra | currency:'USD':'symbol':'1.0-0' }}</td></tr>
                      <tr><td>Maquinaria</td><td class="r num">{{ p.budget.maquinaria | currency:'USD':'symbol':'1.0-0' }}</td><td class="r num">{{ c.maquinaria | currency:'USD':'symbol':'1.0-0' }}</td></tr>
                      <tr><td>Servicios</td><td class="r num">{{ p.budget.servicios | currency:'USD':'symbol':'1.0-0' }}</td><td class="r num">{{ c.servicios | currency:'USD':'symbol':'1.0-0' }}</td></tr>
                      <tr>
                        <td><strong>Total obra</strong></td>
                        <td class="r num"><strong>{{ bSum | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                        <td class="r num"><strong>{{ c.total | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              }
            </div>
          }
        </section>
      }

      <!-- PESTAÑA 2: REPORTE ADMINISTRATIVO -->
      @if (tab() === 'admin') {
        <div class="stack">
          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Consolidado de obras y cartera</h2>
            </div>
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Obra</th>
                    <th>Estado</th>
                    <th class="r">Avance físico</th>
                    @if (canSeeMoney()) {
                      <th class="r">Presupuesto</th>
                      <th class="r">Ejecutado</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (p of store.visibleProjects(); track p.id) {
                    @let bSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
                    <tr>
                      <td><strong>{{ p.code }} · {{ p.name }}</strong></td>
                      <td><span class="tag">{{ p.state }}</span></td>
                      <td class="r num"><strong>{{ store.projectProgress(p) }}%</strong></td>
                      @if (canSeeMoney()) {
                        <td class="r num">{{ bSum | currency:'USD':'symbol':'1.0-0' }}</td>
                        <td class="r num"><strong>{{ store.projectCosts(p.id).total | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Estado de cartera de compradores</h2>
            </div>
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Comprador</th>
                    <th class="r">Valor vigente</th>
                    <th class="r">Abonado</th>
                    <th class="r">Saldo</th>
                    <th>Crédito</th>
                    <th>Escritura</th>
                  </tr>
                </thead>
                <tbody>
                  @for (b of store.buyers(); track b.id) {
                    @let t = store.buyerTotals(b);
                    <tr>
                      <td><strong>{{ b.name }}</strong></td>
                      <td class="r num">{{ t.totalPrice | currency:'USD':'symbol':'1.0-0' }}</td>
                      <td class="r num">{{ t.totalPaid | currency:'USD':'symbol':'1.0-0' }}</td>
                      <td class="r num"><strong>{{ t.balance | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      <td>{{ b.procedure.creditStatus }}</td>
                      <td>{{ b.procedure.deedStatus }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        </div>
      }

      <!-- PESTAÑA 3: HISTORIAL GENERAL -->
      @if (tab() === 'historial') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Historial de actividad</h2>
            <input class="input no-print" style="width: auto; min-width: 220px;" [ngModel]="historyQuery()" (ngModelChange)="historyQuery.set($event)" placeholder="Filtrar por módulo o texto...">
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha y hora</th>
                  <th>Módulo</th>
                  <th>Usuario / Perfil</th>
                  <th>Acción registrada</th>
                </tr>
              </thead>
              <tbody>
                @for (a of filteredHistory(); track a.id) {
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
  `,
  styles: `.muted { color: var(--ink-2); font-size: 12.5px; }`,
})
export class ReportesPage {
  protected store = inject(Store);
  private session = inject(Session);
  private toast = inject(ToastService);

  protected tab = signal('obra');
  protected projectId = signal(this.store.visibleProjects()[0]?.id ?? 'PA');
  protected historyQuery = signal('');
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);

  protected selectedProject = computed(() =>
    this.store.visibleProjects().find(p => p.id === this.projectId()) ?? this.store.visibleProjects()[0]
  );

  protected filteredHistory = computed(() => {
    const q = this.historyQuery().trim().toLowerCase();
    if (!q) return this.store.activity();
    return this.store.activity().filter(a =>
      a.module.toLowerCase().includes(q) || a.actor.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)
    );
  });

  protected tabs = computed<TabItem[]>(() => [
    { key: 'obra', label: 'Obra (imprimible)', color: 'blue' },
    { key: 'admin', label: 'Administrativo', color: 'green' },
    { key: 'historial', label: 'Historial', count: this.store.activity().length, color: 'yellow' },
  ]);

  protected printReport() {
    window.print();
  }

  protected exportCsv() {
    const rows = [
      ['Codigo', 'Obra', 'Estado', 'Avance_%', 'Presupuesto_USD', 'Ejecutado_USD'],
      ...this.store.visibleProjects().map(p => {
        const b = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
        return [p.code, `"${p.name}"`, p.state, String(this.store.projectProgress(p)), String(b), String(this.store.projectCosts(p.id).total)];
      }),
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-obras-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    this.toast.show('Archivo CSV descargado');
  }
}
