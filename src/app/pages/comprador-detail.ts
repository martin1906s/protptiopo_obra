import { Component, computed, inject, input, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Buyer, BuyerPayment } from '../core/models';
import { Tabs, TabItem } from '../shared/tabs';
import { IsoScene } from '../shared/iso-scene';
import { Brick } from '../shared/brick';

/** Expediente completo del comprador: Condiciones, Cambios, Pagos, Documentos, Crédito, Escritura y Portal. */
@Component({
  selector: 'app-comprador-detail',
  imports: [CurrencyPipe, FormsModule, RouterLink, Tabs, IsoScene, Brick],
  template: `
    @if (buyer(); as b) {
      @let t = store.buyerTotals(b);
      <div class="stack">
        <div class="page-head">
          <div>
            <a routerLink="/compradores" class="back-link">← Volver a Compradores</a>
            <h1 class="page-title">{{ b.name }}</h1>
            <p class="page-sub">{{ unitInfo(b.unitId) }} · Cédula {{ b.idNumber }} · {{ b.procedure.crmOrigin }}</p>
          </div>
          <span class="tag blue">{{ b.procedure.bankName }} · {{ b.procedure.creditStatus }}</span>
        </div>

        <section class="metrics-strip">
          <div class="metric-cell">
            <span class="eyebrow">Precio inicial pactado</span>
            <span class="metric-val num">{{ b.initialPrice | currency:'USD':'symbol':'1.0-0' }}</span>
            <span class="metric-meta">Reserva: {{ b.reservationDate }}</span>
          </div>
          <div class="metric-cell">
            <span class="eyebrow">Valor vigente</span>
            <span class="metric-val num">{{ t.totalPrice | currency:'USD':'symbol':'1.0-0' }}</span>
            <span class="metric-meta">{{ b.changes.length }} modificación(es)</span>
          </div>
          <div class="metric-cell">
            <span class="eyebrow">Verificado / Registrado</span>
            <span class="metric-val num">{{ t.paidVerified | currency:'USD':'symbol':'1.0-0' }}</span>
            <span class="metric-meta">Por verificar: {{ t.paidRegistered | currency:'USD':'symbol':'1.0-0' }}</span>
          </div>
          <div class="metric-cell">
            <span class="eyebrow">Saldo pendiente</span>
            <span class="metric-val num">{{ t.balance | currency:'USD':'symbol':'1.0-0' }}</span>
            <span class="metric-meta">Desembolso: {{ b.procedure.disbursementStatus }}</span>
          </div>
        </section>

        <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones del expediente" />

        <!-- CONDICIONES -->
        @if (tab() === 'condiciones') {
          <section class="panel panel-pad">
            <h2 class="section-title" style="margin-bottom: 16px;">Condiciones iniciales de la operación</h2>
            <div class="cond-grid">
              <div><span class="eyebrow">Comprador</span><strong>{{ b.name }}</strong></div>
              <div><span class="eyebrow">Contacto</span><strong>{{ b.phone }} · {{ b.email }}</strong></div>
              <div><span class="eyebrow">Fecha de reserva</span><strong class="num">{{ b.reservationDate }}</strong></div>
              <div><span class="eyebrow">Promesa de compraventa</span><strong class="num">{{ b.promiseDate ?? 'Pendiente de firma' }}</strong></div>
              <div><span class="eyebrow">Precio inicial</span><strong class="num">{{ b.initialPrice | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              <div><span class="eyebrow">Entrada acordada</span><strong class="num">{{ b.downPayment | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              <div><span class="eyebrow">Monto a financiar</span><strong class="num">{{ b.procedure.creditAmount | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              <div><span class="eyebrow">Origen de reserva</span><strong>{{ b.procedure.crmOrigin }}</strong></div>
            </div>
          </section>
        }

        <!-- CAMBIOS CONTRACTUALES -->
        @if (tab() === 'cambios') {
          <div class="grid-asymmetric">
            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Modificaciones fechadas</h2>
                <span class="eyebrow">El valor original siempre se conserva</span>
              </div>
              @if (b.changes.length === 0) {
                <div class="empty-state">
                  <app-iso-scene variant="empty" />
                  <p>No existen modificaciones contractuales registradas.</p>
                </div>
              } @else {
                <ul class="list-clean">
                  @for (c of b.changes; track c.id) {
                    <li>
                      <div class="row-between">
                        <strong>{{ c.reason }}</strong>
                        <span class="tag yellow num">{{ c.amountDelta >= 0 ? '+' : '' }}{{ c.amountDelta | currency:'USD':'symbol':'1.0-0' }}</span>
                      </div>
                      <p class="m0">{{ c.detail }}</p>
                      <span class="muted num">{{ c.date }} · Autorizado por {{ c.authorizedBy }}</span>
                    </li>
                  }
                </ul>
              }
            </section>

            <section class="panel panel-pad">
              <h2 class="section-title" style="margin-bottom: 14px;">Agregar modificación</h2>
              <form class="stack-sm" (ngSubmit)="saveChange()">
                <div class="field">
                  <label for="ch-reason">Motivo del cambio</label>
                  <input id="ch-reason" class="input" name="reason" [(ngModel)]="changeForm.reason" required placeholder="Ej. Cambio de acabado o ampliación">
                </div>
                <div class="field">
                  <label for="ch-delta">Ajuste de precio (USD)</label>
                  <input id="ch-delta" type="number" class="input" name="amountDelta" [(ngModel)]="changeForm.amountDelta" required>
                </div>
                <div class="field">
                  <label for="ch-det">Detalle</label>
                  <textarea id="ch-det" class="textarea" name="detail" [(ngModel)]="changeForm.detail" required></textarea>
                </div>
                <button type="submit" class="btn btn-primary">Guardar modificación</button>
              </form>
            </section>
          </div>
        }

        <!-- PAGOS Y ABONOS -->
        @if (tab() === 'pagos') {
          <div class="grid-asymmetric">
            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Abonos registrados</h2>
                <span class="eyebrow">Registrado ≠ Verificado</span>
              </div>
              @if (b.payments.length === 0) {
                <div class="empty-state">
                  <app-iso-scene variant="empty" />
                  <p>Este expediente aún no tiene abonos registrados.</p>
                </div>
              } @else {
                <div class="table-wrap">
                  <table class="tbl">
                    <thead>
                      <tr>
                        <th>Fecha</th>
                        <th>Concepto</th>
                        <th>Referencia</th>
                        <th class="r">Monto</th>
                        <th>Estado</th>
                        <th class="r">Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      @for (p of b.payments; track p.id) {
                        <tr>
                          <td class="num muted">{{ p.date }}</td>
                          <td><strong>{{ p.concept }}</strong></td>
                          <td class="num muted">{{ p.receiptRef }}</td>
                          <td class="r num"><strong>{{ p.amount | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                          <td>
                            <span class="tag" [class.green]="p.state === 'Verificado'" [class.yellow]="p.state === 'Registrado'">
                              {{ p.state }}
                            </span>
                          </td>
                          <td class="r">
                            @if (p.state === 'Registrado') {
                              <button type="button" class="btn btn-sm btn-primary" (click)="store.verifyBuyerPayment(b.id, p.id)">Verificar</button>
                            } @else {
                              <span class="muted">Conciliado</span>
                            }
                          </td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              }
            </section>

            <section class="panel panel-pad">
              <h2 class="section-title" style="margin-bottom: 14px;">Registrar abono</h2>
              <form class="stack-sm" (ngSubmit)="savePayment()">
                <div class="field">
                  <label for="p-conc">Concepto</label>
                  <input id="p-conc" class="input" name="concept" [(ngModel)]="payForm.concept" required placeholder="Ej. Cuota entrada 3">
                </div>
                <div class="field">
                  <label for="p-amt">Monto (USD)</label>
                  <input id="p-amt" type="number" class="input" name="amount" [(ngModel)]="payForm.amount" min="1" required>
                </div>
                <div class="field">
                  <label for="p-meth">Medio de pago</label>
                  <select id="p-meth" class="select" name="method" [(ngModel)]="payForm.method">
                    <option value="Transferencia">Transferencia</option>
                    <option value="Depósito">Depósito</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div class="field">
                  <label for="p-ref">Número de comprobante</label>
                  <input id="p-ref" class="input" name="receiptRef" [(ngModel)]="payForm.receiptRef" required placeholder="TRF-...">
                </div>
                <button type="submit" class="btn btn-primary">Guardar abono</button>
              </form>
            </section>
          </div>
        }

        <!-- DOCUMENTOS -->
        @if (tab() === 'documentos') {
          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Lista documental del expediente</h2>
              <span class="eyebrow">{{ receivedDocs() }} de {{ b.documents.length }} recibidos</span>
            </div>
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Estado</th>
                    <th>Fecha recepción</th>
                    <th class="r">Marcar</th>
                  </tr>
                </thead>
                <tbody>
                  @for (d of b.documents; track d.id) {
                    <tr>
                      <td><strong>{{ d.name }}</strong></td>
                      <td><span class="tag" [class.green]="d.received" [class.yellow]="!d.received">{{ d.received ? 'Recibido' : 'Pendiente' }}</span></td>
                      <td class="num muted">{{ d.date ?? '—' }}</td>
                      <td class="r">
                        <button type="button" class="btn btn-sm" (click)="store.toggleBuyerDocument(b.id, d.id)">
                          {{ d.received ? 'Marcar pendiente' : 'Marcar recibido' }}
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </section>
        }

        <!-- CRÉDITO Y ESCRITURA (Etapas distintas, sin aprobación automática) -->
        @if (tab() === 'tramite') {
          <div class="grid-2">
            <section class="panel panel-pad stack-sm">
              <div class="row-between">
                <h2 class="section-title">1. Trámite bancario</h2>
                <span class="sim-badge">Banco · Simulado</span>
              </div>
              <p class="page-sub">El cambio de estado documental refleja la gestión manual; nunca aprueba el crédito de forma automática.</p>
              <div class="field">
                <label for="tr-bank">Entidad financiera</label>
                <input id="tr-bank" class="input" [ngModel]="b.procedure.bankName" (ngModelChange)="updateProc({ bankName: $event })">
              </div>
              <div class="field">
                <label for="tr-cred">Estado de calificación crediticia</label>
                <select id="tr-cred" class="select" [ngModel]="b.procedure.creditStatus" (ngModelChange)="updateProc({ creditStatus: $event })">
                  <option value="Sin iniciar">Sin iniciar</option>
                  <option value="En revisión">En revisión</option>
                  <option value="Observado">Observado</option>
                  <option value="Calificado">Calificado</option>
                </select>
              </div>
            </section>

            <section class="panel panel-pad stack-sm">
              <h2 class="section-title">2. Escritura y 3. Desembolso</h2>
              <p class="page-sub">La firma de escritura y el desembolso bancario se registran como hitos separados.</p>
              <div class="field">
                <label for="tr-deed">Estado de escritura</label>
                <select id="tr-deed" class="select" [ngModel]="b.procedure.deedStatus" (ngModelChange)="updateProc({ deedStatus: $event })">
                  <option value="Pendiente">Pendiente</option>
                  <option value="En notaría">En notaría</option>
                  <option value="Firmada">Firmada</option>
                </select>
              </div>
              <div class="field">
                <label for="tr-disb">Estado de desembolso</label>
                <select id="tr-disb" class="select" [ngModel]="b.procedure.disbursementStatus" (ngModelChange)="updateProc({ disbursementStatus: $event })">
                  <option value="Pendiente">Pendiente</option>
                  <option value="Programado">Programado</option>
                  <option value="Desembolsado">Desembolsado</option>
                </select>
              </div>
            </section>
          </div>
        }

        <!-- PORTAL COMPRADOR (SIMULADO) -->
        @if (tab() === 'portal') {
          <section class="panel panel-pad stack">
            <div class="row-between">
              <div class="row">
                <app-brick color="blue" [w]="46" [h]="16" />
                <div>
                  <h2 class="section-title">Vista previa del portal del comprador</h2>
                  <p class="page-sub">Resumen de solo lectura que verá {{ b.name }} sobre su vivienda y pagos.</p>
                </div>
              </div>
              <span class="sim-badge">Portal comprador · Simulado</span>
            </div>

            <div class="cond-grid">
              <div><span class="eyebrow">Mi vivienda</span><strong>{{ unitInfo(b.unitId) }}</strong></div>
              <div><span class="eyebrow">Total abonado</span><strong class="num">{{ t.totalPaid | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              <div><span class="eyebrow">Saldo actual</span><strong class="num">{{ t.balance | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              <div><span class="eyebrow">Estado de crédito</span><strong>{{ b.procedure.creditStatus }}</strong></div>
              <div><span class="eyebrow">Escritura</span><strong>{{ b.procedure.deedStatus }}</strong></div>
              <div><span class="eyebrow">Documentos completos</span><strong class="num">{{ receivedDocs() }} / {{ b.documents.length }}</strong></div>
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="panel empty-state">
        <app-iso-scene variant="empty" />
        <p>No se encontró el expediente solicitado.</p>
        <a routerLink="/compradores" class="btn btn-primary">Volver a Compradores</a>
      </div>
    }
  `,
  styles: `
    .back-link { display: inline-block; font-size: 13px; color: var(--ink-2); text-decoration: none; margin-bottom: 6px; }
    .back-link:hover { color: var(--ink); }
    .muted { color: var(--ink-2); font-size: 12px; }
    .m0 { margin: 4px 0; font-size: 13.5px; }
    .cond-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px 24px; }
    .cond-grid div { display: flex; flex-direction: column; gap: 3px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
    .list-clean { list-style: none; margin: 0; padding: 0; }
    .list-clean li { padding: 14px 20px; border-bottom: 1px solid var(--line); display: flex; flex-direction: column; gap: 3px; }
    .list-clean li:last-child { border-bottom: 0; }
    @media (max-width: 680px) { .cond-grid { grid-template-columns: 1fr; } }
  `,
})
export class CompradorDetailPage {
  protected store = inject(Store);
  /** Recibe el parámetro :id de la ruta; se reactiva si cambia sin recrear el componente. */
  readonly id = input('');

  private buyerId = computed(() => this.id());
  protected tab = signal('condiciones');

  protected buyer = computed(() =>
    this.store.buyers().find(b => b.id === this.buyerId())
  );

  protected receivedDocs = computed(() =>
    this.buyer()?.documents.filter(d => d.received).length ?? 0
  );

  protected tabs = computed<TabItem[]>(() => {
    const b = this.buyer();
    return [
      { key: 'condiciones', label: 'Condiciones', color: 'blue' },
      { key: 'cambios', label: 'Cambios', count: b?.changes.length, color: 'yellow' },
      { key: 'pagos', label: 'Pagos', count: b?.payments.length, color: 'green' },
      { key: 'documentos', label: 'Documentos', count: b?.documents.length },
      { key: 'tramite', label: 'Crédito y escritura', color: 'red' },
      { key: 'portal', label: 'Portal' },
    ];
  });

  protected changeForm = { reason: '', amountDelta: 0, detail: '' };
  protected payForm: { concept: string; amount: number; method: BuyerPayment['method']; receiptRef: string } = {
    concept: '',
    amount: 2500,
    method: 'Transferencia',
    receiptRef: '',
  };

  protected unitInfo(unitId: string) {
    const u = this.store.units().find(x => x.id === unitId);
    const p = u ? this.store.projects().find(x => x.id === u.projectId) : undefined;
    return u ? `${u.code} (${u.type}, ${u.areaM2} m²) · ${p?.code ?? ''}` : unitId;
  }

  protected saveChange() {
    const b = this.buyer();
    if (!b || !this.changeForm.reason.trim()) return;
    this.store.addContractChange(b.id, {
      date: new Date().toISOString().slice(0, 10),
      reason: this.changeForm.reason.trim(),
      detail: this.changeForm.detail.trim(),
      amountDelta: Number(this.changeForm.amountDelta) || 0,
    });
    this.changeForm = { reason: '', amountDelta: 0, detail: '' };
  }

  protected savePayment() {
    const b = this.buyer();
    if (!b || !this.payForm.concept.trim() || !this.payForm.amount) return;
    const today = new Date().toISOString().slice(0, 10);
    this.store.addBuyerPayment(b.id, {
      date: today,
      dueDate: today,
      concept: this.payForm.concept.trim(),
      amount: Number(this.payForm.amount),
      method: this.payForm.method,
      receiptRef: this.payForm.receiptRef.trim() || `COMP-${Date.now().toString().slice(-4)}`,
    });
    this.payForm = { concept: '', amount: 2500, method: 'Transferencia', receiptRef: '' };
  }

  protected updateProc(patch: Partial<Buyer['procedure']>) {
    const b = this.buyer();
    if (!b) return;
    this.store.updateBuyerProcedure(b.id, patch);
  }
}
