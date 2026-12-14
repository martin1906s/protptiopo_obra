import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { MovementType } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';

/** Bodega: Catálogo de insumos, Movimientos (entradas/consumos/ajustes) y Saldos actuales. */
@Component({
  selector: 'app-bodega',
  imports: [FormsModule, Tabs],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Inventario y despachos</span>
          <h1 class="page-title">Bodega</h1>
          <p class="page-sub">Existencias por insumo, entradas de compra y consumos asignados a cada obra.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Registrar movimiento</button>
      </div>

      <section class="metrics-strip">
        <div class="metric-cell">
          <span class="eyebrow">Insumos en catálogo</span>
          <span class="metric-val num">{{ store.supplies().length }}</span>
          <span class="metric-meta">5 categorías de obra</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Bajo mínimo</span>
          <span class="metric-val num">{{ store.lowStockSupplies().length }}</span>
          <span class="metric-meta">Requieren reposición</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Movimientos registrados</span>
          <span class="metric-val num">{{ store.movements().length }}</span>
          <span class="metric-meta">Entradas, consumos y ajustes</span>
        </div>
      </section>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de bodega" />

      <!-- PESTAÑA 1: SALDOS -->
      @if (tab() === 'saldos') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Saldos actuales</h2>
            <input class="input search-in" [ngModel]="query()" (ngModelChange)="query.set($event)" placeholder="Buscar insumo o código...">
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Insumo</th>
                  <th>Categoría</th>
                  <th class="r">Stock actual</th>
                  <th class="r">Mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                @for (s of filteredSupplies(); track s.id) {
                  @let stock = store.stockBySupply()[s.id] ?? 0;
                  @let low = stock < s.minStock;
                  <tr>
                    <td class="num muted">{{ s.code }}</td>
                    <td><strong>{{ s.name }}</strong></td>
                    <td class="muted">{{ s.category }}</td>
                    <td class="r num"><strong>{{ stock }}</strong> {{ s.unit }}</td>
                    <td class="r num muted">{{ s.minStock }} {{ s.unit }}</td>
                    <td>
                      <span class="tag" [class.red]="low" [class.green]="!low">
                        {{ low ? 'Bajo mínimo' : 'Disponible' }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- PESTAÑA 2: MOVIMIENTOS -->
      @if (tab() === 'movimientos') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Historial de movimientos</h2>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Tipo</th>
                  <th>Insumo</th>
                  <th class="r">Cantidad</th>
                  <th>Obra destino</th>
                  <th>Observación</th>
                </tr>
              </thead>
              <tbody>
                @for (m of store.movements(); track m.id) {
                  <tr>
                    <td class="num muted">{{ m.date }}</td>
                    <td>
                      <span class="tag"
                        [class.green]="m.type === 'Entrada'"
                        [class.blue]="m.type === 'Consumo'"
                        [class.yellow]="m.type === 'Ajuste'">
                        {{ m.type }}
                      </span>
                    </td>
                    <td><strong>{{ supplyName(m.supplyId) }}</strong></td>
                    <td class="r num">
                      <strong>{{ m.type === 'Consumo' ? '-' : '+' }}{{ m.quantity }}</strong>
                    </td>
                    <td>{{ m.projectId ? projectCode(m.projectId) : 'Bodega central' }}</td>
                    <td class="muted">{{ m.note }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      <!-- PESTAÑA 3: CATÁLOGO -->
      @if (tab() === 'catalogo') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Catálogo de insumos</h2>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Categoría</th>
                  <th>Unidad</th>
                  <th class="r">Stock mínimo</th>
                </tr>
              </thead>
              <tbody>
                @for (s of store.supplies(); track s.id) {
                  <tr>
                    <td class="num muted">{{ s.code }}</td>
                    <td><strong>{{ s.name }}</strong></td>
                    <td>{{ s.category }}</td>
                    <td>{{ s.unit }}</td>
                    <td class="r num">{{ s.minStock }}</td>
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
            <h2 class="section-title">Registrar movimiento de bodega</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="m-sup">Insumo</label>
                  <select id="m-sup" class="select" name="supplyId" [(ngModel)]="form.supplyId">
                    @for (s of store.supplies(); track s.id) {
                      <option [value]="s.id">{{ s.code }} · {{ s.name }} (Stock: {{ store.stockBySupply()[s.id] ?? 0 }})</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label for="m-type">Tipo de movimiento</label>
                  <select id="m-type" class="select" name="type" [(ngModel)]="form.type">
                    <option value="Entrada">Entrada</option>
                    <option value="Consumo">Consumo en obra</option>
                    <option value="Ajuste">Ajuste aprobado</option>
                  </select>
                </div>
                <div class="field">
                  <label for="m-qty">Cantidad</label>
                  <input id="m-qty" type="number" class="input" name="quantity" [(ngModel)]="form.quantity" required>
                </div>
                @if (form.type === 'Consumo') {
                  <div class="field full">
                    <label for="m-proj">Obra destino</label>
                    <select id="m-proj" class="select" name="projectId" [(ngModel)]="form.projectId">
                      @for (p of store.visibleProjects(); track p.id) {
                        <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
                      }
                    </select>
                  </div>
                }
                <div class="field full">
                  <label for="m-note">Observación</label>
                  <input id="m-note" class="input" name="note" [(ngModel)]="form.note" required placeholder="Ej. Despacho para mampostería Casa 1">
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar movimiento</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .search-in { width: auto; min-width: 240px; }
    .muted { color: var(--ink-2); font-size: 12.5px; }
  `,
})
export class BodegaPage {
  protected store = inject(Store);
  protected tab = signal('saldos');
  protected query = signal('');
  protected showModal = signal(false);

  protected tabs = computed<TabItem[]>(() => [
    { key: 'saldos', label: 'Saldos', count: this.store.supplies().length, color: 'green' },
    { key: 'movimientos', label: 'Movimientos', count: this.store.movements().length, color: 'blue' },
    { key: 'catalogo', label: 'Catálogo', color: 'yellow' },
  ]);

  protected filteredSupplies = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.store.supplies();
    return this.store.supplies().filter(s =>
      s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  });

  protected form: { supplyId: string; type: MovementType; quantity: number; projectId: string; note: string } = {
    supplyId: 'IN-01',
    type: 'Consumo',
    quantity: 15,
    projectId: 'PA',
    note: '',
  };

  protected supplyName(id: string) {
    return this.store.supplies().find(s => s.id === id)?.name ?? id;
  }

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
  }

  protected save() {
    if (!this.form.note.trim() || !this.form.quantity) return;
    this.store.addInventoryMovement({
      supplyId: this.form.supplyId,
      type: this.form.type,
      quantity: Number(this.form.quantity),
      projectId: this.form.type === 'Consumo' ? this.form.projectId : undefined,
      note: this.form.note.trim(),
    });
    this.form.note = '';
    this.showModal.set(false);
  }
}
