import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { Project } from '../core/models';
import { BrickStack } from '../shared/brick';

/** Listado de obras con apertura de nueva obra y acceso directo a la ficha de cada proyecto. */
@Component({
  selector: 'app-obras',
  imports: [CurrencyPipe, FormsModule, RouterLink, BrickStack],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Proyectos de construcción</span>
          <h1 class="page-title">Obras</h1>
          <p class="page-sub">Cronograma, avance físico, partes diarios y evidencias por proyecto.</p>
        </div>
        @if (canCreate()) {
          <button type="button" class="btn btn-primary" (click)="openModal()">+ Nueva obra</button>
        }
      </div>

      <div class="grid-2">
        @for (p of projects(); track p.id) {
          @let pct = store.projectProgress(p);
          @let costs = store.projectCosts(p.id);
          @let budgetSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
          @let unitCount = unitsOf(p.id);
          <article class="panel obra-card brick-enter">
            <div class="card-top">
              <app-brick-stack [percent]="pct" [color]="p.color" [levels]="5" [width]="56" />
              <div class="card-head-info">
                <div class="row-between">
                  <span class="eyebrow">{{ p.code }}</span>
                  <span class="tag" [class.yellow]="p.state === 'Con atraso'" [class.blue]="p.state === 'Iniciado'" [class.green]="p.state === 'En curso'">
                    {{ p.state }}
                  </span>
                </div>
                <h2 class="section-title">{{ p.name }}</h2>
                <p class="loc">{{ p.location }}</p>
              </div>
            </div>

            <div class="meta-rows">
              <div><span>Residente</span><strong>{{ p.resident }}</strong></div>
              <div><span>Plazo</span><strong class="num">{{ p.startDate }} → {{ p.endDate }}</strong></div>
              <div><span>Unidades</span><strong class="num">{{ unitCount }} viviendas</strong></div>
              <div><span>Avance físico</span><strong class="num">{{ pct }}%</strong></div>
              @if (canSeeMoney()) {
                <div><span>Costo ejecutado</span><strong class="num">{{ costs.total | currency:'USD':'symbol':'1.0-0' }}</strong></div>
                <div><span>Presupuesto</span><strong class="num">{{ budgetSum | currency:'USD':'symbol':'1.0-0' }}</strong></div>
              }
            </div>

            <div class="card-foot">
              <span class="foot-note">{{ p.reports.length }} partes diarios · {{ p.evidences.length }} evidencias</span>
              <a [routerLink]="['/obras', p.id]" class="btn btn-ink btn-sm">Abrir ficha →</a>
            </div>
          </article>
        }
      </div>
    </div>

    @if (showModal()) {
      <div class="modal-backdrop" (click)="showModal.set(false)">
        <div class="modal-box" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="new-obra-title">
          <div class="modal-head">
            <h2 id="new-obra-title" class="section-title">Nueva obra</h2>
            <button type="button" class="btn btn-sm" (click)="showModal.set(false)">Cerrar</button>
          </div>
          <form (ngSubmit)="create()">
            <div class="modal-body">
              <div class="form-grid">
                <div class="field full">
                  <label for="ob-name">Nombre del proyecto</label>
                  <input id="ob-name" class="input" name="name" [(ngModel)]="form.name" required placeholder="Ej. Conjunto Mirador Carapungo">
                </div>
                <div class="field full">
                  <label for="ob-loc">Ubicación</label>
                  <input id="ob-loc" class="input" name="location" [(ngModel)]="form.location" required placeholder="Ej. Carapungo, Calle Padre Luis Vaccari">
                </div>
                <div class="field">
                  <label for="ob-res">Residente de obra</label>
                  <input id="ob-res" class="input" name="resident" [(ngModel)]="form.resident" required placeholder="Ing. ...">
                </div>
                <div class="field">
                  <label for="ob-bud">Presupuesto estimado (USD)</label>
                  <input id="ob-bud" type="number" class="input" name="budgetTotal" [(ngModel)]="form.budgetTotal" min="10000" required>
                </div>
                <div class="field">
                  <label for="ob-start">Fecha inicio</label>
                  <input id="ob-start" type="date" class="input" name="startDate" [(ngModel)]="form.startDate" required>
                </div>
                <div class="field">
                  <label for="ob-end">Fecha entrega prevista</label>
                  <input id="ob-end" type="date" class="input" name="endDate" [(ngModel)]="form.endDate" required>
                </div>
                <div class="field full">
                  <label for="ob-col">Color de bloque</label>
                  <select id="ob-col" class="select" name="color" [(ngModel)]="form.color">
                    <option value="blue">Azul</option>
                    <option value="green">Verde</option>
                    <option value="yellow">Amarillo</option>
                    <option value="red">Rojo</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="modal-foot">
              <button type="button" class="btn" (click)="showModal.set(false)">Cancelar</button>
              <button type="submit" class="btn btn-primary">Crear obra</button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
  styles: `
    .obra-card { display: flex; flex-direction: column; overflow: hidden; }
    .card-top { display: flex; gap: 20px; padding: 22px 24px 18px; border-bottom: 1px solid var(--line); align-items: center; }
    .card-head-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
    .loc { margin: 0; color: var(--ink-2); font-size: 13px; }
    .meta-rows {
      display: grid; grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px 16px; padding: 16px 24px;
    }
    .meta-rows div { display: flex; flex-direction: column; gap: 2px; }
    .meta-rows span { font-size: 11.5px; color: var(--ink-2); }
    .meta-rows strong { font-size: 13.5px; font-weight: 500; }
    .card-foot {
      display: flex; align-items: center; justify-content: space-between; gap: 12px;
      padding: 12px 24px; background: var(--surface-alt); border-top: 1px solid var(--line);
    }
    .foot-note { font-size: 12px; color: var(--ink-2); }
  `,
})
export class ObrasPage {
  protected store = inject(Store);
  private session = inject(Session);

  protected projects = this.store.visibleProjects;
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);
  protected canCreate = computed(() => {
    const id = this.session.profile()?.id;
    return id === 'gerencia' || id === 'administracion';
  });

  protected showModal = signal(false);
  protected form: { name: string; location: string; resident: string; startDate: string; endDate: string; budgetTotal: number; color: Project['color'] } = {
    name: '',
    location: 'Carapungo',
    resident: 'Ing. Diego Morales',
    startDate: '2026-12-15',
    endDate: '2027-08-30',
    budgetTotal: 165000,
    color: 'yellow',
  };

  protected unitsOf(projectId: string) {
    return this.store.units().filter(u => u.projectId === projectId).length;
  }

  protected openModal() {
    this.form = { name: '', location: 'Carapungo', resident: 'Ing. Diego Morales', startDate: '2026-12-15', endDate: '2027-08-30', budgetTotal: 165000, color: 'yellow' };
    this.showModal.set(true);
  }

  protected create() {
    if (!this.form.name.trim()) return;
    this.store.addProject(this.form);
    this.showModal.set(false);
  }
}
