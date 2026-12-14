import { Component, computed, inject } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Store } from '../core/store';
import { Session } from '../core/session';
import { BrickStack } from '../shared/brick';
import { IsoScene } from '../shared/iso-scene';

/** Panorama gerencial: resumen de obras, avance físico separado de costos y alertas operativas. */
@Component({
  selector: 'app-panorama',
  imports: [CurrencyPipe, RouterLink, BrickStack, IsoScene],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Resumen general · Carapungo</span>
          <h1 class="page-title">Panorama</h1>
          <p class="page-sub">Estado consolidado de obras, avance físico, costos y alertas del día.</p>
        </div>
        <div class="row">
          <app-iso-scene variant="panorama" class="pano-art" />
        </div>
      </div>

      <!-- Cinta única de indicadores clave (sin tarjetas sueltas) -->
      <section class="metrics-strip brick-enter" aria-label="Indicadores principales">
        <div class="metric-cell">
          <span class="eyebrow">Obras activas</span>
          <span class="metric-val num">{{ projects().length }}</span>
          <span class="metric-meta">{{ delayedCount() }} con atraso menor</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">Avance físico promedio</span>
          <span class="metric-val num">{{ avgProgress() }}%</span>
          <span class="metric-meta">Medido por etapas de obra</span>
        </div>
        @if (canSeeMoney()) {
          <div class="metric-cell">
            <span class="eyebrow">Costo ejecutado de obra</span>
            <span class="metric-val num">{{ totalExecuted() | currency:'USD':'symbol':'1.0-0' }}</span>
            <span class="metric-meta">De {{ totalBudget() | currency:'USD':'symbol':'1.0-0' }} presupuestado</span>
          </div>
        }
        <div class="metric-cell">
          <span class="eyebrow">Alertas activas</span>
          <span class="metric-val num">{{ alertsCount() }}</span>
          <span class="metric-meta">Bodega, EPP y compras pendientes</span>
        </div>
      </section>

      <!-- Cuerpo en 2 columnas máximo -->
      <div class="grid-asymmetric">
        <!-- Columna izquierda: Obras y avance físico (bloques) -->
        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="section-title">Obras en marcha</h2>
            </div>
            <a routerLink="/obras" class="btn btn-sm">Ver todas las obras</a>
          </div>

          <div class="obra-list">
            @for (p of projects(); track p.id) {
              @let pct = store.projectProgress(p);
              @let costs = store.projectCosts(p.id);
              @let budgetSum = p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios;
              <a [routerLink]="['/obras', p.id]" class="obra-row">
                <app-brick-stack [percent]="pct" [color]="p.color" [levels]="5" [width]="54" />
                <div class="obra-info">
                  <div class="row-between">
                    <strong>{{ p.code }} · {{ p.name }}</strong>
                    <span class="tag" [class.yellow]="p.state === 'Con atraso'" [class.blue]="p.state === 'Iniciado'" [class.green]="p.state === 'En curso'">
                      {{ p.state }}
                    </span>
                  </div>
                  <div class="obra-meta">{{ p.location }} · Residente: {{ p.resident }}</div>
                  <div class="obra-split">
                    <span>Avance físico: <strong class="num">{{ pct }}%</strong></span>
                    @if (canSeeMoney()) {
                      <span>Ejecutado: <strong class="num">{{ costs.total | currency:'USD':'symbol':'1.0-0' }}</strong> / {{ budgetSum | currency:'USD':'symbol':'1.0-0' }}</span>
                    }
                  </div>
                </div>
              </a>
            }
          </div>
        </section>

        <!-- Columna derecha: Alertas operativas y actividad reciente -->
        <div class="stack">
          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Atención inmediata</h2>
            </div>
            <ul class="alert-list">
              @if (store.lowStockSupplies().length > 0) {
                <li>
                  <span class="dot red" aria-hidden="true"></span>
                  <div class="al-txt">
                    <strong>{{ store.lowStockSupplies().length }} insumos bajo stock mínimo</strong>
                    <span>Revisar reposición en bodega</span>
                  </div>
                  @if (session.sees('bodega')) { <a routerLink="/bodega" class="btn btn-sm">Bodega</a> }
                </li>
              }
              @if (store.eppAlerts().length > 0) {
                <li>
                  <span class="dot yellow" aria-hidden="true"></span>
                  <div class="al-txt">
                    <strong>{{ store.eppAlerts().length }} equipos de protección por renovar</strong>
                    <span>Botas, guantes o chalecos próximos a vencer</span>
                  </div>
                  @if (session.sees('epp')) { <a routerLink="/epp" class="btn btn-sm">EPP</a> }
                </li>
              }
              @if (pendingPurchases() > 0) {
                <li>
                  <span class="dot blue" aria-hidden="true"></span>
                  <div class="al-txt">
                    <strong>{{ pendingPurchases() }} solicitudes de compra abiertas</strong>
                    <span>Pendientes de aprobación o recepción</span>
                  </div>
                  <a routerLink="/compras" class="btn btn-sm">Compras</a>
                </li>
              }
              @if (pendingBuyersDocs() > 0) {
                <li>
                  <span class="dot green" aria-hidden="true"></span>
                  <div class="al-txt">
                    <strong>{{ pendingBuyersDocs() }} expedientes con documentos pendientes</strong>
                    <span>Seguimiento de escritura y crédito</span>
                  </div>
                  <a routerLink="/compradores" class="btn btn-sm">Compradores</a>
                </li>
              }
            </ul>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="section-title">Actividad reciente</h2>
              <a routerLink="/reportes" class="btn btn-sm">Historial</a>
            </div>
            <ul class="feed">
              @for (item of recentActivity(); track item.id) {
                <li>
                  <div class="feed-meta">
                    <strong>{{ item.module }}</strong> · {{ item.actor }} · <span class="num">{{ item.at }}</span>
                  </div>
                  <div class="feed-text">{{ item.summary }}</div>
                </li>
              }
            </ul>
          </section>
        </div>
      </div>
    </div>
  `,
  styles: `
    .pano-art { display: block; }
    .obra-list { display: flex; flex-direction: column; }
    .obra-row {
      display: flex;
      align-items: center;
      gap: 20px;
      padding: 20px 24px;
      text-decoration: none;
      border-bottom: 1px solid var(--line);
      transition: background-color 140ms var(--ease);
    }
    .obra-row:last-child { border-bottom: 0; }
    .obra-row:hover { background: var(--surface-alt); }
    .obra-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
    .obra-meta { font-size: 13px; color: var(--ink-2); }
    .obra-split { display: flex; gap: 18px; flex-wrap: wrap; font-size: 13px; color: var(--ink-2); padding-top: 4px; }
    .obra-split strong { color: var(--ink); }

    .alert-list { list-style: none; margin: 0; padding: 0; }
    .alert-list li {
      display: flex; align-items: center; gap: 12px;
      padding: 13px 20px; border-bottom: 1px solid var(--line);
    }
    .alert-list li:last-child { border-bottom: 0; }
    .dot { width: 9px; height: 9px; border-radius: 2px; flex: none; }
    .dot.red { background: var(--red); }
    .dot.yellow { background: var(--yellow); }
    .dot.blue { background: var(--blue); }
    .dot.green { background: var(--green); }
    .al-txt { flex: 1; display: flex; flex-direction: column; gap: 1px; font-size: 13px; }
    .al-txt span { color: var(--ink-2); font-size: 12px; }

    .feed { list-style: none; margin: 0; padding: 0; }
    .feed li { padding: 12px 20px; border-bottom: 1px solid var(--line); }
    .feed li:last-child { border-bottom: 0; }
    .feed-meta { font-size: 11.5px; color: var(--ink-2); margin-bottom: 3px; }
    .feed-text { font-size: 13px; color: var(--ink); }

    @media (max-width: 680px) {
      .pano-art { display: none; }
      .obra-row { padding: 16px; gap: 14px; }
    }
  `,
})
export class PanoramaPage {
  protected store = inject(Store);
  protected session = inject(Session);

  protected projects = this.store.visibleProjects;
  protected canSeeMoney = computed(() => this.session.profile()?.money ?? false);

  protected delayedCount = computed(() => this.projects().filter(p => p.state === 'Con atraso').length);
  protected avgProgress = computed(() => {
    const list = this.projects();
    if (!list.length) return 0;
    return Math.round(list.reduce((acc, p) => acc + this.store.projectProgress(p), 0) / list.length);
  });

  protected totalBudget = computed(() =>
    this.projects().reduce((acc, p) => acc + p.budget.materiales + p.budget.manoObra + p.budget.maquinaria + p.budget.servicios, 0)
  );
  protected totalExecuted = computed(() =>
    this.projects().reduce((acc, p) => acc + this.store.projectCosts(p.id).total, 0)
  );

  protected pendingPurchases = computed(() =>
    this.store.purchases().filter(p => p.status !== 'Recibida').length
  );
  protected pendingBuyersDocs = computed(() =>
    this.store.buyers().filter(b => b.documents.some(d => d.required && !d.received)).length
  );
  protected alertsCount = computed(() =>
    this.store.lowStockSupplies().length + this.store.eppAlerts().length + this.pendingPurchases()
  );
  protected recentActivity = computed(() => this.store.activity().slice(0, 5));
}
