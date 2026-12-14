import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Expense } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';

/** Costos: Presupuesto vs. ejecutado por categoría, gastos de oficina separados y alertas de sobrecosto. */
@Component({
  selector: 'app-costos',
  imports: [CurrencyPipe, FormsModule, Tabs],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Control financiero</span>
          <h1 class="page-title">Costos</h1>
          <p class="page-sub">Presupuesto frente a costo ejecutado por obra y gastos de oficina por separado.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Registrar gasto</button>
      </div>

      <section class="metrics-strip">
        <div class="metric-cell">
          <span class="eyebrow">Presupuesto total obras</span>
          <span class="metric-val num">{{ totalBudget() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">{{ store.visibleProjects().length }} obras activas</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Ejecutado en obras</span>
          <span class="metric-val num">{{ totalExecuted() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Materiales, jornadas, maquinaria y servicios</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Gastos de oficina</span>
          <span class="metric-val num">{{ store.officeExpensesTotal() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Separados de los costos de obra</span>
        </div>
      </section>

      <app-tabs [items]="tabs" [(active)]="tab" ariaLabel="Secciones de costos" />

      <!-- PESTAÑA 1: POR PROYECTO -->
      @if (tab() === 'proyecto') {
        <div class="stack">
          @for (p of store.visibleProjects(); track p.id) {
            @let c = store.projectCosts(p.id);
            @let bSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
            <section class="panel">
              <div class="panel-head">
                <div>
                  <h2 class="section-title">{{ p.code }} · {{ p.name }}</h2>
                </div>
                <div class="row">
                  <span class="eyebrow">Avance físico: {{ store.projectProgress(p) }}%</span>
                  <span class="tag blue">Ejecutado {{ pct(c.total, bSum) }}%</span>
                </div>
              </div>
              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Categoría</th>
                      <th class="r">Presupuesto</th>
                      <th class="r">Ejecutado</th>
                      <th class="r">Disponible</th>
                      <th style="width: 220px;">Uso</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of categoryRows(p.budget, c); track row.label) {
                      @let ratio = pct(row.executed, row.budget);
                      <tr>
                        <td><strong>{{ row.label }}</strong></td>
                        <td class="r num">{{ row.budget | currency:'USD':'symbol':'1.0-0' }}</td>
                        <td class="r num"><strong>{{ row.executed | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                        <td class="r num" [class.over]="row.executed > row.budget">
                          {{ (row.budget - row.executed) | currency:'USD':'symbol':'1.0-0' }}
                        </td>
                        <td>
                          <div class="bar-wrap">
                            <div class="bar-track">
                              <div class="bar-fill" [style.width.%]="Math.min(100, ratio)" [class.red]="ratio > 95" [class.yellow]="ratio > 80 && ratio <= 95" [class.blue]="ratio <= 80"></div>
                            </div>
                            <span class="num muted">{{ ratio }}%</span>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          }
        </div>
      }

      <!-- PESTAÑA 2: GASTOS DE OFICINA -->
      @if (tab() === 'oficina') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Gastos administrativos y de oficina</h2>
            <span class="eyebrow">No se mezclan con el costo de obra</span>
          </div>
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
        </section>
      }

      <!-- PESTAÑA 3: SOBRECOSTOS / DESVÍOS -->
      @if (tab() === 'sobrecostos') {
        <section class="panel panel-pad stack-sm">
          <h2 class="section-title">Seguimiento de desvíos y gastos directos</h2>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Alcance</th>
                  <th>Descripción</th>
                  <th>Proveedor</th>
                  <th class="r">Monto</th>
                </tr>
              </thead>
              <tbody>
                @for (g of store.expenses(); track g.id) {
                  <tr>
                    <td class="num muted">{{ g.date }}</td>
                    <td><span class="tag" [class.blue]="g.scope === 'Obra'" [class.yellow]="g.scope === 'Oficina'">{{ g.scope }} {{ g.projectId ? '· ' + projectCode(g.projectId) : '' }}</span></td>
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
                  <input id="g-desc" class="input" name="description" [(ngModel)]="form.description" required>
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
    .bar-wrap { display: flex; align-items: center; gap: 10px; }
    .bar-track { flex: 1; height: 8px; background: var(--bg); border-radius: 4px; overflow: hidden; border: 1px solid var(--line); }
    .bar-fill { height: 100%; border-radius: 3px; }
    .bar-fill.blue { background: var(--blue); }
    .bar-fill.yellow { background: var(--yellow); }
    .bar-fill.red { background: var(--red); }
  `,
})
export class CostosPage {
  protected store = inject(Store);
  protected Math = Math;
  protected tab = signal('proyecto');
  protected showModal = signal(false);

  protected tabs: TabItem[] = [
    { key: 'proyecto', label: 'Por proyecto', color: 'blue' },
    { key: 'oficina', label: 'Oficina', color: 'yellow' },
    { key: 'sobrecostos', label: 'Registro de gastos', color: 'red' },
  ];

  protected totalBudget = computed(() =>
    this.store.visibleProjects().reduce((acc, p) => acc + p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios, 0)
  );
  protected totalExecuted = computed(() =>
    this.store.visibleProjects().reduce((acc, p) => acc + this.store.projectCosts(p.id).total, 0)
  );
  protected officeExpenses = computed(() =>
    this.store.expenses().filter(e => e.scope === 'Oficina')
  );

  protected form: { scope: Expense['scope']; projectId: string; category: Expense['category']; date: string; description: string; amount: number; supplier: string } = {
    scope: 'Obra',
    projectId: 'PA',
    category: 'materiales',
    date: new Date().toISOString().slice(0, 10),
    description: '',
    amount: 450,
    supplier: '',
  };

  protected pct(exec: number, bud: number) {
    return bud > 0 ? Math.round((exec / bud) * 100) : 0;
  }

  protected categoryRows(b: { materiales: number; manoObra: number; maquinaria: number; servicios: number }, c: { materiales: number; manoObra: number; maquinaria: number; servicios: number }) {
    return [
      { label: 'Materiales', budget: b.materiales, executed: c.materiales },
      { label: 'Mano de obra', budget: b.manoObra, executed: c.manoObra },
      { label: 'Maquinaria', budget: b.maquinaria, executed: c.maquinaria },
      { label: 'Servicios', budget: b.servicios, executed: c.servicios },
    ];
  }

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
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
