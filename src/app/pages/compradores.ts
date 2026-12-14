import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';

/** Compradores: expedientes independientes iniciados desde reserva (CRM externo simulado). */
@Component({
  selector: 'app-compradores',
  imports: [CurrencyPipe, FormsModule, RouterLink],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <div class="row">
            <span class="eyebrow">Cartera inmobiliaria</span>
            <span class="sim-badge">CRM Ventas · Simulado</span>
          </div>
          <h1 class="page-title">Compradores</h1>
          <p class="page-sub">Expedientes individuales desde la reserva: condiciones, abonos, documentos, crédito y escritura.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="openModal()" [disabled]="availableUnits().length === 0">
          + Abrir desde reserva
        </button>
      </div>

      <section class="metrics-strip">
        <div class="metric-cell">
          <span class="eyebrow">Expedientes activos</span>
          <span class="metric-val num">{{ store.buyers().length }}</span>
          <span class="metric-meta">Unidades reservadas o prometidas</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Abonos verificados</span>
          <span class="metric-val num">{{ totalVerified() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Comprobantes conciliados</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Saldo por cobrar</span>
          <span class="metric-val num">{{ totalBalance() | currency:'USD':'symbol':'1.0-0' }}</span>
          <span class="metric-meta">Incluye crédito bancario y entradas</span>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2 class="section-title">Expedientes por comprador</h2>
        </div>
        <div class="table-wrap">
          <table class="tbl">
            <thead>
              <tr>
                <th>Comprador</th>
                <th>Obra / Unidad</th>
                <th class="r">Valor vigente</th>
                <th class="r">Abonado</th>
                <th class="r">Saldo</th>
                <th>Crédito</th>
                <th>Escritura</th>
                <th class="r">Expediente</th>
              </tr>
            </thead>
            <tbody>
              @for (b of store.buyers(); track b.id) {
                @let t = store.buyerTotals(b);
                <tr>
                  <td>
                    <strong>{{ b.name }}</strong>
                    <div class="muted">{{ b.procedure.crmOrigin }}</div>
                  </td>
                  <td>
                    <strong>{{ unitCode(b.unitId) }}</strong>
                    <div class="muted">{{ projectCode(b.projectId) }}</div>
                  </td>
                  <td class="r num">{{ t.totalPrice | currency:'USD':'symbol':'1.0-0' }}</td>
                  <td class="r num">{{ t.totalPaid | currency:'USD':'symbol':'1.0-0' }}</td>
                  <td class="r num"><strong>{{ t.balance | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                  <td>
                    <span class="tag"
                      [class.green]="b.procedure.creditStatus === 'Calificado'"
                      [class.blue]="b.procedure.creditStatus === 'En revisión'"
                      [class.yellow]="b.procedure.creditStatus === 'Observado'">
                      {{ b.procedure.creditStatus }}
                    </span>
                  </td>
                  <td>
                    <span class="tag" [class.green]="b.procedure.deedStatus === 'Firmada'" [class.blue]="b.procedure.deedStatus === 'En notaría'">
                      {{ b.procedure.deedStatus }}
                    </span>
                  </td>
                  <td class="r">
                    <a [routerLink]="['/compradores', b.id]" class="btn btn-sm btn-ink">Abrir →</a>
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
            <h2 class="section-title">Abrir expediente desde reserva</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="b-unit">Unidad reservada</label>
                  <select id="b-unit" class="select" name="unitId" [(ngModel)]="form.unitId">
                    @for (u of availableUnits(); track u.id) {
                      <option [value]="u.id">{{ projectCode(u.projectId) }} · {{ u.code }} ({{ u.priceRef | currency:'USD':'symbol':'1.0-0' }})</option>
                    }
                  </select>
                </div>
                <div class="field full">
                  <label for="b-name">Nombre del comprador</label>
                  <input id="b-name" class="input" name="name" [(ngModel)]="form.name" required>
                </div>
                <div class="field">
                  <label for="b-id">Cédula</label>
                  <input id="b-id" class="input" name="idNumber" [(ngModel)]="form.idNumber" required>
                </div>
                <div class="field">
                  <label for="b-down">Entrada pactada (USD)</label>
                  <input id="b-down" type="number" class="input" name="downPayment" [(ngModel)]="form.downPayment" min="1000" required>
                </div>
                <div class="field">
                  <label for="b-phone">Teléfono</label>
                  <input id="b-phone" class="input" name="phone" [(ngModel)]="form.phone">
                </div>
                <div class="field">
                  <label for="b-mail">Correo</label>
                  <input id="b-mail" type="email" class="input" name="email" [(ngModel)]="form.email">
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Abrir expediente</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `.muted { color: var(--ink-2); font-size: 12px; }`,
})
export class CompradoresPage {
  protected store = inject(Store);
  protected showModal = signal(false);

  protected availableUnits = computed(() =>
    this.store.units().filter(u => u.status === 'Disponible')
  );

  protected totalVerified = computed(() =>
    this.store.buyers().reduce((acc, b) => acc + this.store.buyerTotals(b).paidVerified, 0)
  );
  protected totalBalance = computed(() =>
    this.store.buyers().reduce((acc, b) => acc + this.store.buyerTotals(b).balance, 0)
  );

  protected form = { name: '', idNumber: '', phone: '', email: '', unitId: '', downPayment: 16400 };

  protected projectCode(id: string) {
    return this.store.projects().find(p => p.id === id)?.code ?? id;
  }

  protected unitCode(id: string) {
    return this.store.units().find(u => u.id === id)?.code ?? id;
  }

  protected openModal() {
    this.form = { name: '', idNumber: '', phone: '', email: '', unitId: this.availableUnits()[0]?.id ?? '', downPayment: 16400 };
    this.showModal.set(true);
  }

  protected save() {
    if (!this.form.name.trim() || !this.form.unitId) return;
    this.store.addBuyerFromReservation({ ...this.form, downPayment: Number(this.form.downPayment) });
    this.showModal.set(false);
  }
}
