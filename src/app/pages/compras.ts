import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { PurchaseRequest, PurchaseStatus } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';

/** Compras: Requerimientos de obra, seguimiento de órdenes y alquiler de maquinaria/servicios. */
@Component({
  selector: 'app-compras',
  imports: [CurrencyPipe, FormsModule, Tabs],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Abastecimiento y proveedores</span>
          <h1 class="page-title">Compras</h1>
          <p class="page-sub">Solicitudes desde obra, aprobación y recepción conectada con bodega y costos.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Nueva solicitud</button>
      </div>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de compras" />

      <section class="panel">
        <div class="panel-head">
          <h2 class="section-title">{{ currentTitle() }}</h2>
          <span class="eyebrow">Flujo: Solicitada → Aprobada → En compra → Recibida</span>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>Código</th>
                <th>Obra</th>
                <th>Detalle</th>
                <th class="r">Cant.</th>
                <th>Proveedor</th>
                @if (canSeeMoney()) {
                  <th class="r">Monto ref.</th>
                }
                <th>Estado</th>
                <th class="r">Siguiente paso</th>
              </tr>
            </thead>
            <tbody>
              @for (p of filtered(); track p.id) {
                <tr>
                  <td class="num muted">{{ p.id }}</td>
                  <td><span class="tag blue">{{ projectCode(p.projectId) }}</span></td>
                  <td>
                    <strong>{{ p.itemName }}</strong>
                    <div class="muted">{{ p.date }} · {{ p.requestedBy }}</div>
                  </td>
                  <td class="r num">{{ p.quantity }} {{ p.unit }}</td>
                  <td>{{ p.supplier }}</td>
                  @if (canSeeMoney()) {
                    <td class="r num"><strong>{{ p.estimatedCost | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                  }
                  <td>
                    <span class="tag"
                      [class.yellow]="p.status === 'Solicitada'"
                      [class.blue]="p.status === 'Aprobada' || p.status === 'En compra'"
                      [class.green]="p.status === 'Recibida'">
                      {{ p.status }}
                    </span>
                  </td>
                  <td class="r">
                    @if (nextStep(p.status); as ns) {
                      <button type="button" class="btn btn-sm btn-ink" (click)="store.advancePurchaseStatus(p.id, ns)">
                        Pasar a {{ ns }}
                      </button>
                    } @else {
                      <span class="muted">En costos</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    </div>

    @if (showModal()) {
      <div class="modal-backdrop" (click)="showModal.set(false)">
        <div class="modal-box" (click)="$event.stopPropagation()" role="dialog" aria-modal="true">
          <div class="modal-head">
            <h2 class="section-title">Nueva solicitud de compra</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field">
                  <label for="c-proj">Obra</label>
                  <select id="c-proj" class="select" name="projectId" [(ngModel)]="form.projectId">
                    @for (p of store.visibleProjects(); track p.id) {
                      <option [value]="p.id">{{ p.code }} · {{ p.name }}</option>
                    }
                  </select>
                </div>
                <div class="field">
                  <label for="c-cat">Categoría</label>
                  <select id="c-cat" class="select" name="category" [(ngModel)]="form.category">
                    <option value="materiales">Materiales</option>
                    <option value="maquinaria">Maquinaria</option>
                    <option value="servicios">Servicios</option>
                  </select>
                </div>
                <div class="field full">
                  <label for="c-item">Descripción del bien o servicio</label>
                  <input id="c-item" class="input" name="itemName" [(ngModel)]="form.itemName" required placeholder="Ej. Cemento Portland saco 50 kg o alquiler volqueta">
                </div>
                <div class="field">
                  <label for="c-qty">Cantidad</label>
                  <input id="c-qty" type="number" class="input" name="quantity" [(ngModel)]="form.quantity" min="1" required>
                </div>
                <div class="field">
                  <label for="c-unit">Unidad</label>
                  <input id="c-unit" class="input" name="unit" [(ngModel)]="form.unit" required placeholder="Saco, Día, m³">
                </div>
                <div class="field">
                  <label for="c-cost">Monto estimado (USD)</label>
                  <input id="c-cost" type="number" class="input" name="estimatedCost" [(ngModel)]="form.estimatedCost" min="1" required>
                </div>
                <div class="field">
                  <label for="c-sup">Proveedor sugerido</label>
                  <input id="c-sup" class="input" name="supplier" [(ngModel)]="form.supplier" required>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Registrar solicitud</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `.muted { color: var(--ink-2); font-size: 12px; }`,
})
export class ComprasPage {
  protected store = inject(Store);
  private session = inject(Session);

  protected tab = signal('requerimientos');
  protected showModal = signal(false);
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);

  protected tabs = computed<TabItem[]>(() => [
    { key: 'requerimientos', label: 'Requerimientos', count: this.store.purchases().filter(p => p.status === 'Solicitada' || p.status === 'Aprobada').length, color: 'yellow' },
    { key: 'compras', label: 'Compras', count: this.store.purchases().length, color: 'blue' },
    { key: 'maquinaria', label: 'Maquinaria y servicios', count: this.store.purchases().filter(p => p.category !== 'materiales').length, color: 'green' },
  ]);

  protected currentTitle = computed(() => {
    if (this.tab() === 'requerimientos') return 'Requerimientos pendientes de atención';
    if (this.tab() === 'maquinaria') return 'Maquinaria y servicios contratados';
    return 'Todas las solicitudes y órdenes';
  });

  protected filtered = computed(() => {
    const all = this.store.purchases();
    if (this.tab() === 'requerimientos') return all.filter(p => p.status === 'Solicitada' || p.status === 'Aprobada');
    if (this.tab() === 'maquinaria') return all.filter(p => p.category !== 'materiales');
    return all;
  });

  protected form: { projectId: string; category: PurchaseRequest['category']; itemName: string; quantity: number; unit: string; estimatedCost: number; supplier: string } = {
    projectId: 'PA',
    category: 'materiales',
    itemName: '',
    quantity: 50,
    unit: 'Saco',
    estimatedCost: 420,
    supplier: 'Distribuidora El Constructor',
  };

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
  }

  protected nextStep(status: PurchaseStatus): PurchaseStatus | null {
    if (status === 'Solicitada') return 'Aprobada';
    if (status === 'Aprobada') return 'En compra';
    if (status === 'En compra') return 'Recibida';
    return null;
  }

  protected save() {
    if (!this.form.itemName.trim()) return;
    this.store.addPurchaseRequest({
      ...this.form,
      itemName: this.form.itemName.trim(),
      quantity: Number(this.form.quantity),
      estimatedCost: Number(this.form.estimatedCost),
    });
    this.form.itemName = '';
    this.showModal.set(false);
  }
}
