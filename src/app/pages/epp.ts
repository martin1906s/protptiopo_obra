import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { Tabs, TabItem } from '../shared/tabs';
import { IsoScene } from '../shared/iso-scene';

/** Dotación de EPP: entregas con historial inmutable, alertas de renovación y constancia imprimible. */
@Component({
  selector: 'app-epp',
  imports: [FormsModule, Tabs, IsoScene],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Seguridad industrial</span>
          <h1 class="page-title">EPP</h1>
          <p class="page-sub">Control de entregas de equipo de protección personal y alertas de renovación.</p>
        </div>
        <button type="button" class="btn btn-primary" (click)="showModal.set(true)">+ Registrar entrega</button>
      </div>

      <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de EPP" />

      @if (tab() === 'dotacion') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Historial de entregas</h2>
            <span class="eyebrow">Registro permanente (sin eliminación)</span>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Trabajador</th>
                  <th>Equipo</th>
                  <th>Talla</th>
                  <th class="r">Cant.</th>
                  <th>Renovación</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                @for (e of visibleEpp(); track e.id) {
                  <tr>
                    <td class="num muted">{{ e.date }}</td>
                    <td><strong>{{ workerName(e.workerId) }}</strong></td>
                    <td>{{ e.item }}</td>
                    <td>{{ e.size }}</td>
                    <td class="r num">{{ e.quantity }}</td>
                    <td class="num muted">{{ e.renewDate }}</td>
                    <td>
                      <span class="tag"
                        [class.green]="e.status === 'Vigente'"
                        [class.yellow]="e.status === 'Por renovar'"
                        [class.red]="e.status === 'Vencido'">
                        {{ e.status }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (tab() === 'alertas') {
        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Renovaciones pendientes</h2>
          </div>
          @if (alerts().length === 0) {
            <div class="empty-state">
              <app-iso-scene variant="empty" />
              <p>Todos los equipos de protección están vigentes.</p>
            </div>
          } @else {
            <div class="table-wrap">
              <table class="tbl">
                <thead>
                  <tr>
                    <th>Trabajador</th>
                    <th>Equipo</th>
                    <th>Vencimiento</th>
                    <th>Estado</th>
                    <th class="r">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  @for (a of alerts(); track a.id) {
                    <tr>
                      <td><strong>{{ workerName(a.workerId) }}</strong></td>
                      <td>{{ a.item }} (Talla {{ a.size }})</td>
                      <td class="num">{{ a.renewDate }}</td>
                      <td><span class="tag" [class.yellow]="a.status === 'Por renovar'" [class.red]="a.status === 'Vencido'">{{ a.status }}</span></td>
                      <td class="r">
                        <button type="button" class="btn btn-sm btn-primary" (click)="renew(a)">Entregar reposición</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }

      @if (tab() === 'constancia') {
        <section class="panel panel-pad stack">
          <div class="row-between">
            <div>
              <h2 class="section-title">Constancia de entrega de EPP</h2>
              <p class="page-sub">Seleccione un trabajador para emitir su acta de dotación.</p>
            </div>
            <button type="button" class="btn no-print" (click)="printPage()">Imprimir constancia</button>
          </div>
          <div class="field" style="max-width: 320px;">
            <label for="c-worker">Trabajador</label>
            <select id="c-worker" class="select" [ngModel]="constWorkerId()" (ngModelChange)="constWorkerId.set($event)">
              @for (w of store.visibleWorkers(); track w.id) {
                <option [value]="w.id">{{ w.name }}</option>
              }
            </select>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Equipo entregado</th>
                  <th>Talla</th>
                  <th class="r">Cantidad</th>
                  <th>Firma</th>
                </tr>
              </thead>
              <tbody>
                @for (e of workerEpp(); track e.id) {
                  <tr>
                    <td class="num">{{ e.date }}</td>
                    <td><strong>{{ e.item }}</strong></td>
                    <td>{{ e.size }}</td>
                    <td class="r num">{{ e.quantity }}</td>
                    <td><span class="tag green">Recibido conforme</span></td>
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
            <h2 class="section-title">Registrar entrega de EPP</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="save()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="e-worker">Trabajador</label>
                  <select id="e-worker" class="select" name="workerId" [(ngModel)]="form.workerId">
                    @for (w of store.visibleWorkers(); track w.id) {
                      <option [value]="w.id">{{ w.name }} ({{ w.role }})</option>
                    }
                  </select>
                </div>
                <div class="field full">
                  <label for="e-item">Equipo</label>
                  <input id="e-item" class="input" name="item" [(ngModel)]="form.item" required placeholder="Ej. Botas punta de acero, casco, guantes">
                </div>
                <div class="field">
                  <label for="e-size">Talla</label>
                  <input id="e-size" class="input" name="size" [(ngModel)]="form.size" required placeholder="41, L, Única">
                </div>
                <div class="field">
                  <label for="e-qty">Cantidad</label>
                  <input id="e-qty" type="number" class="input" name="quantity" [(ngModel)]="form.quantity" min="1" required>
                </div>
                <div class="field">
                  <label for="e-date">Fecha de entrega</label>
                  <input id="e-date" type="date" class="input" name="date" [(ngModel)]="form.date" required>
                </div>
                <div class="field">
                  <label for="e-ren">Próxima renovación</label>
                  <input id="e-ren" type="date" class="input" name="renewDate" [(ngModel)]="form.renewDate" required>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Guardar entrega</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `.muted { color: var(--ink-2); font-size: 12.5px; }`,
})
export class EppPage {
  protected store = inject(Store);
  protected tab = signal('dotacion');
  protected showModal = signal(false);
  protected constWorkerId = signal(this.store.visibleWorkers()[0]?.id ?? 'TR-01');

  protected visibleEpp = computed(() => {
    const allowed = new Set(this.store.visibleProjects().map(p => p.id));
    return this.store.epp().filter(e => allowed.has(e.projectId));
  });

  protected alerts = computed(() =>
    this.visibleEpp().filter(e => e.status === 'Por renovar' || e.status === 'Vencido')
  );

  protected workerEpp = computed(() =>
    this.visibleEpp().filter(e => e.workerId === this.constWorkerId())
  );

  protected tabs = computed<TabItem[]>(() => [
    { key: 'dotacion', label: 'Dotación', count: this.visibleEpp().length, color: 'blue' },
    { key: 'alertas', label: 'Alertas', count: this.alerts().length, color: 'red' },
    { key: 'constancia', label: 'Constancia', color: 'green' },
  ]);

  protected form = {
    workerId: this.store.visibleWorkers()[0]?.id ?? 'TR-01',
    item: '',
    size: 'Única',
    quantity: 1,
    date: new Date().toISOString().slice(0, 10),
    renewDate: '2027-06-15',
  };

  protected workerName(id: string) {
    return this.store.workers().find(w => w.id === id)?.name ?? id;
  }

  protected save() {
    if (!this.form.item.trim()) return;
    const w = this.store.workers().find(x => x.id === this.form.workerId);
    this.store.addEppDelivery({
      workerId: this.form.workerId,
      projectId: w?.projectId ?? 'PA',
      item: this.form.item.trim(),
      size: this.form.size.trim(),
      quantity: Number(this.form.quantity) || 1,
      date: this.form.date,
      renewDate: this.form.renewDate,
      signed: true,
    });
    this.form.item = '';
    this.showModal.set(false);
  }

  protected renew(e: { workerId: string; projectId: string; item: string; size: string; quantity: number }) {
    this.store.addEppDelivery({
      workerId: e.workerId,
      projectId: e.projectId,
      item: `${e.item} (Reposición)`,
      size: e.size,
      quantity: e.quantity,
      date: new Date().toISOString().slice(0, 10),
      renewDate: '2027-06-15',
      signed: true,
    });
  }

  protected printPage() {
    window.print();
  }
}
