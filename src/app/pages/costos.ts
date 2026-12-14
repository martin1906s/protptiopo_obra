import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Expense, ProjectBudget } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';
import { IsoScene } from '../shared/iso-scene';

type CostCat = 'materiales' | 'manoObra' | 'maquinaria' | 'servicios';

interface CostLineItem {
  id: string;
  date: string;
  source: 'Bodega' | 'Jornadas' | 'Compra' | 'Gasto directo';
  category: CostCat;
  categoryLabel: string;
  description: string;
  ref: string;
  amount: number;
}

const CAT_LABELS: Record<CostCat, string> = {
  materiales: 'Materiales',
  manoObra: 'Mano de obra',
  maquinaria: 'Maquinaria',
  servicios: 'Servicios',
};

/** Costos: Presupuesto, comprometido, ejecutado y desglose por partida de cada obra; oficina separada. */
@Component({
  selector: 'app-costos',
  imports: [CurrencyPipe, DecimalPipe, FormsModule, Tabs, IsoScene],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Control financiero</span>
          <h1 class="page-title">Costos</h1>
          <p class="page-sub">Presupuesto, comprometido y ejecutado por obra con desglose por partida. Oficina por separado.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Registrar gasto</button>
      </div>

      <!-- Cinta consolidada de indicadores -->
      <section class="metrics-strip brick-enter" aria-label="Resumen financiero">
        <div class="metric-cell">
          <span class="eyebrow">Presupuesto obras</span>
          <span class="metric-val num">{{ totalBudget() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">{{ store.visibleProjects().length }} obras activas</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Ejecutado real</span>
          <span class="metric-val num">{{ totalExecuted() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">{{ pct(totalExecuted(), totalBudget()) }}% del presupuesto total</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Comprometido en compras</span>
          <span class="metric-val num">{{ totalCommitted() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Órdenes aprobadas o en curso</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Saldo disponible</span>
          <span class="metric-val num">{{ totalAvailable() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Oficina aparte: {{ store.officeExpensesTotal() | currency:'USD':'symbol':'1.0-0' }}</span>
        </div>
      </section>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de costos" />

      <!-- PESTAÑA 1: POR PROYECTO CON DESGLOSE DETALLADO -->
      @if (tab() === 'proyecto') {
        <div class="stack">
          @for (p of store.visibleProjects(); track p.id) {
            @let c = store.projectCosts(p.id);
            @let comm = committedByProject(p.id);
            @let bSum = budgetTotal(p.budget);
            @let avail = bSum - c.total - comm.total;
            @let execPct = pct(c.total, bSum);
            @let projPct = pct(c.total + comm.total, bSum);
            @let area = projectArea(p.id);
            @let expanded = expandedProject() === p.id;
            @let activeCat = expandedCategory();

            <section class="panel brick-enter">
              <div class="panel-head">
                <div>
                  <h2 class="section-title">{{ p.code }} · {{ p.name }}</h2>
                  <div class="sub-line">
                    <span>Avance físico: <strong class="num">{{ store.projectProgress(p) }}%</strong></span>
                    <span>·</span>
                    <span>Ejecutado financiero: <strong class="num">{{ execPct }}%</strong></span>
                    @if (area > 0) {
                      <span>·</span>
                      <span>Costo actual / m²: <strong class="num">{{ (c.total / area) | currency:'USD':'symbol':'1.0-0' }}</strong> ({{ area | number:'1.0-0' }} m²)</span>
                    }
                  </div>
                </div>
                <div class="row">
                  <span class="tag"
                    [class.red]="projPct > 95"
                    [class.yellow]="projPct > 80 && projPct <= 95"
                    [class.green]="projPct <= 80">
                    {{ projPct > 95 ? 'Riesgo sobrecosto' : projPct > 80 ? 'Atención' : 'En presupuesto' }}
                  </span>
                  <button type="button" class="btn btn-sm" (click)="toggleProjectDetail(p.id)">
                    {{ expanded ? 'Ocultar desglose' : 'Ver desglose (' + projectLineItems(p.id).length + ')' }}
                  </button>
                </div>
              </div>

              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Categoría</th>
                      <th class="r">Presupuesto</th>
                      <th class="r">Comprometido</th>
                      <th class="r">Ejecutado</th>
                      <th class="r">Disponible</th>
                      <th style="width: 210px;">Uso (real + comp.)</th>
                      <th class="r">Partidas</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of categoryRows(p.budget, c, comm); track row.key) {
                      @let rExec = pct(row.executed, row.budget);
                      @let rTotal = pct(row.executed + row.committed, row.budget);
                      @let rowAvail = row.budget - row.executed - row.committed;
                      @let count = projectLineItems(p.id, row.key).length;
                      <tr class="clickable" [class.row-on]="expanded && activeCat === row.key" (click)="openCategory(p.id, row.key)">
                        <td>
                          <div class="cat-cell">
                            <span class="cat-dot" [class]="row.dotClass" aria-hidden="true"></span>
                            <strong>{{ row.label }}</strong>
                          </div>
                        </td>
                        <td class="r num">{{ row.budget | currency:'USD':'symbol':'1.0-0' }}</td>
                        <td class="r num muted">{{ row.committed | currency:'USD':'symbol':'1.0-0' }}</td>
                        <td class="r num"><strong>{{ row.executed | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                        <td class="r num" [class.over]="rowAvail < 0">
                          {{ rowAvail | currency:'USD':'symbol':'1.0-0' }}
                        </td>
                        <td>
                          <div class="bar-wrap">
                            <div class="bar-track" [attr.title]="'Ejecutado ' + rExec + '% · Proyectado ' + rTotal + '%'">
                              <div class="bar-comm" [style.width.%]="Math.min(100, rTotal)"></div>
                              <div class="bar-fill"
                                [style.width.%]="Math.min(100, rExec)"
                                [class.red]="rTotal > 95"
                                [class.yellow]="rTotal > 80 && rTotal <= 95"
                                [class.blue]="rTotal <= 80">
                              </div>
                            </div>
                            <span class="num muted" style="min-width: 34px; text-align: right;">{{ rExec }}%</span>
                          </div>
                        </td>
                        <td class="r num muted">{{ count }}</td>
                      </tr>
                    }
                  </tbody>
                  <tfoot>
                    <tr class="tfoot-row">
                      <td><strong>Total obra</strong></td>
                      <td class="r num"><strong>{{ bSum | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      <td class="r num"><strong>{{ comm.total | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      <td class="r num"><strong>{{ c.total | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      <td class="r num" [class.over]="avail < 0"><strong>{{ avail | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                      <td>
                        <div class="bar-wrap">
                          <div class="bar-track">
                            <div class="bar-comm" [style.width.%]="Math.min(100, projPct)"></div>
                            <div class="bar-fill blue" [style.width.%]="Math.min(100, execPct)"></div>
                          </div>
                          <span class="num" style="min-width: 34px; text-align: right;"><strong>{{ execPct }}%</strong></span>
                        </div>
                      </td>
                      <td class="r num"><strong>{{ projectLineItems(p.id).length }}</strong></td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              <!-- DESGLOSE LINEA A LINEA DEL PROYECTO -->
              @if (expanded) {
                <div class="drilldown">
                  <div class="drill-head">
                    <div class="row">
                      <span class="eyebrow">Desglose de partidas ejecutadas</span>
                      <div class="row" style="gap: 4px;">
                        <button type="button" class="btn btn-sm" [class.btn-ink]="activeCat === 'ALL'" (click)="expandedCategory.set('ALL')">Todas</button>
                        <button type="button" class="btn btn-sm" [class.btn-ink]="activeCat === 'materiales'" (click)="expandedCategory.set('materiales')">Materiales</button>
                        <button type="button" class="btn btn-sm" [class.btn-ink]="activeCat === 'manoObra'" (click)="expandedCategory.set('manoObra')">Mano de obra</button>
                        <button type="button" class="btn btn-sm" [class.btn-ink]="activeCat === 'maquinaria'" (click)="expandedCategory.set('maquinaria')">Maquinaria</button>
                        <button type="button" class="btn btn-sm" [class.btn-ink]="activeCat === 'servicios'" (click)="expandedCategory.set('servicios')">Servicios</button>
                      </div>
                    </div>
                    <span class="num muted">
                      Subtotal visible: <strong>{{ sumItems(projectLineItems(p.id, activeCat === 'ALL' ? undefined : activeCat)) | currency:'USD':'symbol':'1.0-0' }}</strong>
                    </span>
                  </div>

                  @let items = projectLineItems(p.id, activeCat === 'ALL' ? undefined : activeCat);
                  @if (items.length === 0) {
                    <div class="empty-inline">No hay partidas registradas en esta categoría todavía.</div>
                  } @else {
                    <div class="table-wrap">
                      <table class="tbl tbl-sub">
                        <thead>
                          <tr>
                            <th>Fecha</th>
                            <th>Origen</th>
                            <th>Categoría</th>
                            <th>Concepto</th>
                            <th>Referencia</th>
                            <th class="r">Monto</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (it of items; track it.id) {
                            <tr>
                              <td class="num muted">{{ it.date }}</td>
                              <td>
                                <span class="tag"
                                  [class.green]="it.source === 'Bodega'"
                                  [class.blue]="it.source === 'Jornadas'"
                                  [class.yellow]="it.source === 'Compra'">
                                  {{ it.source }}
                                </span>
                              </td>
                              <td class="muted">{{ it.categoryLabel }}</td>
                              <td><strong>{{ it.description }}</strong></td>
                              <td class="muted">{{ it.ref }}</td>
                              <td class="r num"><strong>{{ it.amount | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  }
                </div>
              }
            </section>
          }
        </div>
      }

      <!-- PESTAÑA 2: GASTOS DE OFICINA -->
      @if (tab() === 'oficina') {
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="section-title">Gastos administrativos y de oficina</h2>
              <div class="sub-line">Se registran por separado para no distorsionar el costo real de cada obra.</div>
            </div>
            <span class="tag yellow num">Total: {{ store.officeExpensesTotal() | currency:'USD':'symbol':'1.0-0' }}</span>
          </div>
          @if (officeExpenses().length === 0) {
            <div class="empty-state">
              <app-iso-scene variant="empty" />
              <p>No hay gastos de oficina registrados.</p>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Concepto</th>
                    <th>Proveedor</th>
                    <th class="r">Monto</th>
                  </tr>
                </thead>
                <tbody>
                  @for (g of officeExpenses(); track g.id) {
                    <tr>
                      <td class="num muted">{{ g.date }}</td>
                      <td><strong>{{ g.description }}</strong></td>
                      <td>{{ g.supplier }}</td>
                      <td class="r num"><strong>{{ g.amount | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }

      <!-- PESTAÑA 3: REGISTRO COMPLETO DE GASTOS -->
      @if (tab() === 'sobrecostos') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Registro de gastos directos</h2>
            <div class="row">
              <select class="select filter-sel" [ngModel]="filterScope()" (ngModelChange)="filterScope.set($event)" aria-label="Filtrar alcance">
                <option value="ALL">Obra y oficina</option>
                <option value="Obra">Solo gastos de obra</option>
                <option value="Oficina">Solo oficina</option>
              </select>
              <span class="num muted">Total filtrado: <strong>{{ filteredExpensesTotal() | currency:'USD':'symbol':'1.0-0' }}</strong></span>
            </div>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Alcance</th>
                  <th>Categoría</th>
                  <th>Descripción</th>
                  <th>Proveedor</th>
                  <th class="r">Monto</th>
                </tr>
              </thead>
              <tbody>
                @for (g of filteredExpenses(); track g.id) {
                  <tr>
                    <td class="num muted">{{ g.date }}</td>
                    <td>
                      <span class="tag" [class.blue]="g.scope === 'Obra'" [class.yellow]="g.scope === 'Oficina'">
                        {{ g.scope }} {{ g.projectId ? '· ' + projectCode(g.projectId) : '' }}
                      </span>
                    </td>
                    <td class="muted">{{ categoryLabel(g.category) }}</td>
                    <td><strong>{{ g.description }}</strong></td>
                    <td>{{ g.supplier }}</td>
                    <td class="r num"><strong>{{ g.amount | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                  </tr>
                }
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
            <h2 class="section-title">Registrar gasto</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field">
                  <label for="g-scope">Tipo de gasto</label>
                  <select id="g-scope" class="select" name="scope" [(ngModel)]="form.scope">
                    <option value="Obra">Costo de obra</option>
                    <option value="Oficina">Gasto de oficina</option>
                  </select>
                </div>
                <div class="field">
                  <label for="g-date">Fecha</label>
                  <input id="g-date" type="date" class="input" name="date" [(ngModel)]="form.date" required>
                </div>
                @if (form.scope === 'Obra') {
                  <div class="field">
                    <label for="g-proj">Obra</label>
                    <select id="g-proj" class="select" name="projectId" [(ngModel)]="form.projectId">
                      @for (p of store.visibleProjects(); track p.id) {
                        <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="field">
                    <label for="g-cat">Categoría</label>
                    <select id="g-cat" class="select" name="category" [(ngModel)]="form.category">
                      <option value="materiales">Materiales</option>
                      <option value="manoObra">Mano de obra</option>
                      <option value="maquinaria">Maquinaria</option>
                      <option value="servicios">Servicios</option>
                    </select>
                  </div>
                }
                <div class="field full">
                  <label for="g-desc">Descripción</label>
                  <input id="g-desc" class="input" name="description" [(ngModel)]="form.description" required placeholder="Ej. Hormigón premezclado, transporte, arriendo...">
                </div>
                <div class="field">
                  <label for="g-amt">Monto (USD)</label>
                  <input id="g-amt" type="number" class="input" name="amount" [(ngModel)]="form.amount" min="1" required>
                </div>
                <div class="field">
                  <label for="g-sup">Proveedor</label>
                  <input id="g-sup" class="input" name="supplier" [(ngModel)]="form.supplier" required>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar gasto</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .muted { color: var(--ink-2); font-size: 12.5px; }
    .over { color: var(--red); font-weight: 600; }
    .sub-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--ink-2); margin-top: 3px; }
    .sub-line strong { color: var(--ink); }
    .filter-sel { width: auto; min-width: 170px; }

    .cat-cell { display: flex; align-items: center; gap: 9px; }
    .cat-dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }
    .cat-dot.blue { background: var(--blue); }
    .cat-dot.green { background: var(--green); }
    .cat-dot.yellow { background: var(--yellow); }
    .cat-dot.red { background: var(--red); }

    .row-on td { background: var(--surface-alt); }
    .tfoot-row td {
      background: var(--surface-alt);
      border-top: 1px solid var(--line-strong);
      border-bottom: 0;
    }

    .bar-wrap { display: flex; align-items: center; gap: 10px; }
    .bar-track {
      position: relative;
      flex: 1;
      height: 8px;
      background: var(--bg);
      border-radius: 4px;
      overflow: hidden;
      border: 1px solid var(--line);
    }
    .bar-comm {
      position: absolute;
      inset: 0 auto 0 0;
      background: var(--line-strong);
      border-radius: 3px;
    }
    .bar-fill {
      position: relative;
      height: 100%;
      border-radius: 3px;
      transition: width 220ms var(--ease);
    }
    .bar-fill.blue { background: var(--blue); }
    .bar-fill.yellow { background: var(--yellow); }
    .bar-fill.red { background: var(--red); }

    .drilldown {
      border-top: 1px solid var(--line);
      background: var(--surface-alt);
    }
    .drill-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      padding: 12px 24px;
      border-bottom: 1px solid var(--line);
    }
    .tbl-sub th { background: transparent; }
    .tbl-sub tbody tr:hover { background: var(--surface); }
    .empty-inline {
      padding: 20px 24px;
      font-size: 13px;
      color: var(--ink-2);
    }
  `,
})
export class CostosPage {
  protected store = inject(Store);
  protected Math = Math;

  protected tab = signal('proyecto');
  protected showModal = signal(false);
  protected expandedProject = signal<string | null>(this.store.visibleProjects()[0]?.id ?? null);
  protected expandedCategory = signal<CostCat | 'ALL'>('ALL');
  protected filterScope = signal<'ALL' | 'Obra' | 'Oficina'>('ALL');

  protected tabs = computed<TabItem[]>(() => [
    { key: 'proyecto', label: 'Por proyecto', count: this.store.visibleProjects().length, color: 'blue' },
    { key: 'oficina', label: 'Oficina', count: this.officeExpenses().length, color: 'yellow' },
    { key: 'sobrecostos', label: 'Registro de gastos', count: this.store.expenses().length, color: 'red' },
  ]);

  protected totalBudget = computed(() =>
    this.store.visibleProjects().reduce((acc, p) => acc + this.budgetTotal(p.budget), 0)
  );
  protected totalExecuted = computed(() =>
    this.store.visibleProjects().reduce((acc, p) => acc + this.store.projectCosts(p.id).total, 0)
  );
  protected totalCommitted = computed(() =>
    this.store.visibleProjects().reduce((acc, p) => acc + this.committedByProject(p.id).total, 0)
  );
  protected totalAvailable = computed(() =>
    this.totalBudget() - this.totalExecuted() - this.totalCommitted()
  );

  protected officeExpenses = computed(() =>
    this.store.expenses().filter(e => e.scope === 'Oficina')
  );

  protected filteredExpenses = computed(() => {
    const sc = this.filterScope();
    return this.store.expenses().filter(e => sc === 'ALL' || e.scope === sc);
  });

  protected filteredExpensesTotal = computed(() =>
    this.filteredExpenses().reduce((acc, e) => acc + e.amount, 0)
  );

  protected form: {
    scope: Expense['scope'];
    projectId: string;
    category: Expense['category'];
    date: string;
    description: string;
    amount: number;
    supplier: string;
  } = {
    scope: 'Obra',
    projectId: this.store.visibleProjects()[0]?.id ?? 'PA',
    category: 'materiales',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    amount: 450,
    supplier: '',
  };

  protected budgetTotal(b: ProjectBudget) {
    return b.materiales + b.manoObra + b.maquinaria + b.servicios;
  }

  protected pct(part: number, whole: number) {
    return whole > 0 ? Math.round((part / whole) * 100) : 0;
  }

  protected projectArea(projectId: string) {
    return this.store.units().filter(u => u.projectId === projectId).reduce((acc, u) => acc + u.areaM2, 0);
  }

  /** Compras aprobadas o en curso (comprometidas, aún no ejecutadas). */
  protected committedByProject(projectId: string) {
    let materiales = 0;
    let maquinaria = 0;
    let servicios = 0;
    for (const p of this.store.purchases()) {
      if (p.projectId !== projectId) continue;
      if (p.status !== 'Aprobada' && p.status !== 'En compra') continue;
      if (p.category === 'materiales') materiales += p.estimatedCost;
      else if (p.category === 'maquinaria') maquinaria += p.estimatedCost;
      else servicios += p.estimatedCost;
    }
    return { materiales, manoObra: 0, maquinaria, servicios, total: materiales + maquinaria + servicios };
  }

  protected categoryRows(
    b: ProjectBudget,
    c: { materiales: number; manoObra: number; maquinaria: number; servicios: number },
    comm: { materiales: number; manoObra: number; maquinaria: number; servicios: number },
  ) {
    return [
      { key: 'materiales' as CostCat, label: 'Materiales', dotClass: 'blue', budget: b.materiales, committed: comm.materiales, executed: c.materiales },
      { key: 'manoObra' as CostCat, label: 'Mano de obra', dotClass: 'green', budget: b.manoObra, committed: comm.manoObra, executed: c.manoObra },
      { key: 'maquinaria' as CostCat, label: 'Maquinaria', dotClass: 'yellow', budget: b.maquinaria, committed: comm.maquinaria, executed: c.maquinaria },
      { key: 'servicios' as CostCat, label: 'Servicios', dotClass: 'red', budget: b.servicios, committed: comm.servicios, executed: c.servicios },
    ];
  }

  /** Desglose exacto de todas las partidas que componen el costo ejecutado de una obra. */
  protected projectLineItems(projectId: string, filterCat?: CostCat): CostLineItem[] {
    const items: CostLineItem[] = [];
    const supplyMap = new Map(this.store.supplies().map(s => [s.id, s]));
    const workerMap = new Map(this.store.workers().map(w => [w.id, w]));

    // 1. Consumos de bodega
    for (const m of this.store.movements()) {
      if (m.type !== 'Consumo' || m.projectId !== projectId) continue;
      const sup = supplyMap.get(m.supplyId);
      if (!sup) continue;
      items.push({
        id: `m-${m.id}`,
        date: m.date,
        source: 'Bodega',
        category: 'materiales',
        categoryLabel: CAT_LABELS.materiales,
        description: `${sup.name}`,
        ref: `${m.quantity} ${sup.unit} · ${m.note}`,
        amount: Math.round(m.quantity * sup.unitCost),
      });
    }

    // 2. Jornadas de cuadrilla
    for (const wd of this.store.workdays()) {
      if (wd.projectId !== projectId) continue;
      let dayTotal = 0;
      let present = 0;
      for (const e of wd.entries) {
        const w = workerMap.get(e.workerId);
        if (!w || e.status === 'Ausente') continue;
        present++;
        dayTotal += w.dailyRate * (e.status === 'Medio día' ? 0.5 : 1);
      }
      if (dayTotal > 0) {
        items.push({
          id: `wd-${wd.id}`,
          date: wd.date,
          source: 'Jornadas',
          category: 'manoObra',
          categoryLabel: CAT_LABELS.manoObra,
          description: `Jornada de cuadrilla (${present} trabajadores)`,
          ref: `Registró: ${wd.recordedBy}`,
          amount: Math.round(dayTotal),
        });
      }
    }

    // 3. Compras recibidas
    for (const p of this.store.purchases()) {
      if (p.projectId !== projectId || p.status !== 'Recibida') continue;
      const cat: CostCat = p.category;
      items.push({
        id: `p-${p.id}`,
        date: p.date,
        source: 'Compra',
        category: cat,
        categoryLabel: CAT_LABELS[cat],
        description: p.itemName,
        ref: `${p.id} · ${p.supplier}`,
        amount: Math.round(p.executedCost ?? p.estimatedCost),
      });
    }

    // 4. Gastos directos de obra
    for (const g of this.store.expenses()) {
      if (g.scope !== 'Obra' || g.projectId !== projectId || g.category === 'oficina') continue;
      const cat = g.category as CostCat;
      items.push({
        id: `g-${g.id}`,
        date: g.date,
        source: 'Gasto directo',
        category: cat,
        categoryLabel: CAT_LABELS[cat],
        description: g.description,
        ref: g.supplier,
        amount: Math.round(g.amount),
      });
    }

    const filtered = filterCat ? items.filter(i => i.category === filterCat) : items;
    return filtered.sort((a, b) => b.date.localeCompare(a.date));
  }

  protected sumItems(items: CostLineItem[]) {
    return items.reduce((acc, i) => acc + i.amount, 0);
  }

  protected toggleProjectDetail(projectId: string) {
    if (this.expandedProject() === projectId) {
      this.expandedProject.set(null);
    } else {
      this.expandedProject.set(projectId);
      this.expandedCategory.set('ALL');
    }
  }

  protected openCategory(projectId: string, cat: CostCat) {
    this.expandedProject.set(projectId);
    this.expandedCategory.set(cat);
  }

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
  }

  protected categoryLabel(cat: Expense['category']) {
    if (cat === 'oficina') return 'Oficina';
    return CAT_LABELS[cat];
  }

  protected save() {
    if (!this.form.description.trim() || !this.form.amount) return;
    this.store.addExpense({
      date: this.form.date,
      scope: this.form.scope,
      projectId: this.form.scope === 'Obra' ? this.form.projectId : undefined,
      category: this.form.scope === 'Oficina' ? 'oficina' : this.form.category,
      description: this.form.description.trim(),
      amount: Number(this.form.amount),
      supplier: this.form.supplier.trim() || 'Proveedor general',
    });
    this.form.description = '';
    this.showModal.set(false);
  }
}
