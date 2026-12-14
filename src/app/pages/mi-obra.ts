import { Component, computed, inject, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Store } from '../core/store';
import { EvidenceItem } from '../core/models';
import { Brick, BrickStack } from '../shared/brick';
import { Tabs, TabItem } from '../shared/tabs';
import { IsoScene } from '../shared/iso-scene';

/**
 * Portal exclusivo del perfil Cliente comprador:
 * Galería fotográfica de avance de obra, progreso por etapas y estado de sus pagos y documentos.
 */
@Component({
  selector: 'app-mi-obra',
  imports: [CurrencyPipe, FormsModule, Brick, BrickStack, Tabs, IsoScene],
  template: `
    @if (project(); as p) {
      @let pct = store.projectProgress(p);
      @let b = buyer();
      @let totals = b ? store.buyerTotals(b) : null;

      <div class="stack">
        <div class="page-head">
          <div>
            <span class="eyebrow">Portal de cliente · {{ p.code }}</span>
            <h1 class="page-title">Mi vivienda</h1>
            <p class="page-sub">
              {{ b?.name ?? 'Cliente' }} · {{ unitLabel() }} · {{ p.name }}
            </p>
          </div>
          <span class="tag blue">Residente: {{ p.resident }}</span>
        </div>

        <!-- Resumen principal del cliente -->
        <section class="metrics-strip brick-enter" aria-label="Resumen de mi vivienda">
          <div class="metric-cell">
            <span class="eyebrow">Avance de obra</span>
            <span class="metric-val num">{{ pct }}%</span>
            <span class="metric-meta">{{ doneStages() }} de {{ p.stages.length }} etapas terminadas</span>
          </div>
          <div class="metric-cell">
            <span class="eyebrow">Imágenes de avance</span>
            <span class="metric-val num">{{ p.evidences.length }}</span>
            <span class="metric-meta">Última: {{ p.evidences[0]?.date ?? 'Sin fotos' }}</span>
          </div>
          @if (totals) {
            <div class="metric-cell">
              <span class="eyebrow">Total abonado</span>
              <span class="metric-val num">{{ totals.totalPaid | currency:'USD':'symbol':'1.0-0' }}</span>
              <span class="metric-meta">Saldo: {{ totals.balance | currency:'USD':'symbol':'1.0-0' }}</span>
            </div>
          }
          @if (b) {
            <div class="metric-cell">
              <span class="eyebrow">Trámite de crédito</span>
              <span class="metric-val num" style="font-size: 24px;">{{ b.procedure.creditStatus }}</span>
              <span class="metric-meta">{{ b.procedure.bankName }} · Escritura {{ b.procedure.deedStatus.toLowerCase() }}</span>
            </div>
          }
        </section>

        <app-tabs [items]="tabs()" [(active)]="tab" ariaLabel="Secciones de mi vivienda" />

        <!-- PESTAÑA 1: GALERÍA DE IMÁGENES DE AVANCE -->
        @if (tab() === 'galeria') {
          <section class="panel">
            <div class="panel-head">
              <div>
                <h2 class="section-title">Galería de avance de obra</h2>
              </div>
              <select
                class="select filter-sel"
                [ngModel]="stageFilter()"
                (ngModelChange)="stageFilter.set($event)"
                aria-label="Filtrar por etapa">
                <option value="ALL">Todas las etapas ({{ p.evidences.length }})</option>
                @for (s of p.stages; track s.id) {
                  <option [value]="s.name">{{ s.name }}</option>
                }
              </select>
            </div>

            <div class="panel-pad">
              @if (filteredEvidences().length === 0) {
                <div class="empty-state">
                  <app-iso-scene variant="empty" />
                  <p>Aún no se han cargado imágenes para esta etapa.</p>
                </div>
              } @else {
                <div class="grid-2">
                  @for (ev of filteredEvidences(); track ev.id) {
                    <article class="photo-card brick-enter" (click)="selectedEvidence.set(ev)">
                      <div class="photo-media">
                        @if (ev.imageData) {
                          <img [src]="ev.imageData" [alt]="ev.title" class="photo-img" />
                        } @else {
                          <!-- Ilustración arquitectónica limpia para evidencias iniciales -->
                          <div class="photo-art">
                            <app-brick [color]="ev.color" [w]="96" [h]="32" />
                            <span class="art-caption">{{ ev.stage }}</span>
                          </div>
                        }
                        <span class="zoom-chip">Ver detalle</span>
                      </div>
                      <div class="photo-body">
                        <div class="row-between">
                          <span class="eyebrow">{{ ev.stage }}</span>
                          <span class="num muted">{{ ev.date }}</span>
                        </div>
                        <h3 class="photo-title">{{ ev.title }}</h3>
                        <div class="row-between">
                          <span class="muted">Subido por {{ ev.author }}</span>
                          <span class="tag green">Verificada</span>
                        </div>
                      </div>
                    </article>
                  }
                </div>
              }
            </div>
          </section>
        }

        <!-- PESTAÑA 2: ETAPAS DE CONSTRUCCIÓN -->
        @if (tab() === 'etapas') {
          <section class="panel panel-pad stack">
            <div class="row-between">
              <div>
                <h2 class="section-title">Progreso por etapa</h2>
                <p class="page-sub">Entrega prevista del conjunto: <strong class="num">{{ p.endDate }}</strong>.</p>
              </div>
              <app-brick-stack [percent]="pct" [color]="p.color" [levels]="5" [width]="60" />
            </div>

            <div class="stage-list">
              @for (s of p.stages; track s.id) {
                <div class="stage-item">
                  <div class="row-between">
                    <div>
                      <strong>{{ s.name }}</strong>
                      <div class="muted num">{{ s.plannedStart }} → {{ s.plannedEnd }}</div>
                    </div>
                    <div class="row">
                      <span class="tag"
                        [class.green]="s.status === 'Terminada'"
                        [class.blue]="s.status === 'En curso'"
                        [class.yellow]="s.status === 'Con atraso'">
                        {{ s.status }}
                      </span>
                      <strong class="num">{{ s.progress }}%</strong>
                    </div>
                  </div>
                  <div class="bar-track" aria-hidden="true">
                    <div class="bar-fill" [style.width.%]="s.progress" [class]="p.color"></div>
                  </div>
                </div>
              }
            </div>
          </section>
        }

        <!-- PESTAÑA 3: MIS PAGOS Y DOCUMENTOS -->
        @if (tab() === 'pagos' && b) {
          <div class="grid-2">
            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Mis abonos</h2>
                @if (totals) {
                  <span class="eyebrow num">Valor vigente: {{ totals.totalPrice | currency:'USD':'symbol':'1.0-0' }}</span>
                }
              </div>
              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Concepto</th>
                      <th class="r">Monto</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (pay of b.payments; track pay.id) {
                      <tr>
                        <td class="num muted">{{ pay.date }}</td>
                        <td><strong>{{ pay.concept }}</strong></td>
                        <td class="r num"><strong>{{ pay.amount | currency:'USD':'symbol':'1.0-0' }}</strong></td>
                        <td>
                          <span class="tag" [class.green]="pay.state === 'Verificado'" [class.yellow]="pay.state === 'Registrado'">
                            {{ pay.state }}
                          </span>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>

            <section class="panel">
              <div class="panel-head">
                <h2 class="section-title">Mis documentos</h2>
              </div>
              <div class="table-wrap">
                <table class="tbl">
                  <thead>
                    <tr>
                      <th>Documento</th>
                      <th>Estado</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (doc of b.documents; track doc.id) {
                      <tr>
                        <td><strong>{{ doc.name }}</strong></td>
                        <td>
                          <span class="tag" [class.green]="doc.received" [class.yellow]="!doc.received">
                            {{ doc.received ? 'Recibido' : 'Pendiente' }}
                          </span>
                        </td>
                        <td class="num muted">{{ doc.date ?? '—' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        }
      </div>

      <!-- Lightbox de imagen de avance -->
      @if (selectedEvidence(); as ev) {
        <div class="modal-backdrop" (click)="selectedEvidence.set(null)">
          <div class="modal-box lightbox-box" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" aria-labelledby="ev-modal-title">
            <div class="modal-head">
              <div>
                <span class="eyebrow">{{ ev.stage }}</span>
                <h2 id="ev-modal-title" class="section-title">{{ ev.title }}</h2>
              </div>
              <button type="button" class="btn btn-sm" (click)="selectedEvidence.set(null)">Cerrar</button>
            </div>
            <div class="modal-body stack-sm">
              <div class="lightbox-media">
                @if (ev.imageData) {
                  <img [src]="ev.imageData" [alt]="ev.title" class="lightbox-img" />
                } @else {
                  <div class="photo-art large">
                    <app-brick [color]="ev.color" [w]="132" [h]="44" />
                    <span class="art-caption">{{ ev.stage }}</span>
                  </div>
                }
              </div>
              <div class="row-between muted">
                <span>Fecha de registro: <strong class="num">{{ ev.date }}</strong></span>
                <span>Responsable: <strong>{{ ev.author }}</strong></span>
              </div>
            </div>
          </div>
        </div>
      }
    }
  `,
  styles: `
    .muted { color: var(--ink-2); font-size: 12.5px; }
    .filter-sel { width: auto; min-width: 220px; }

    .photo-card {
      border: 1px solid var(--line);
      border-radius: var(--radius);
      overflow: hidden;
      background: var(--surface);
      cursor: pointer;
      transition: transform 160ms var(--ease), border-color 160ms var(--ease);
    }
    .photo-card:hover { transform: translateY(-2px); border-color: var(--ink); }
    .photo-media {
      position: relative;
      height: 200px;
      background: var(--bg);
      border-bottom: 1px solid var(--line);
      overflow: hidden;
    }
    .photo-img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .photo-art {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 12px;
      padding: 16px;
      text-align: center;
    }
    .photo-art.large { height: 260px; }
    .art-caption { font-size: 12.5px; color: var(--ink-2); font-weight: 500; }
    .zoom-chip {
      position: absolute;
      right: 10px;
      bottom: 10px;
      font-size: 11.5px;
      font-weight: 600;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(28, 27, 25, .82);
      color: #FFFFFF;
    }
    .photo-body { padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; }
    .photo-title { margin: 0; font-size: 15px; font-weight: 600; color: var(--ink); }

    .stage-list { display: flex; flex-direction: column; gap: 16px; }
    .stage-item { display: flex; flex-direction: column; gap: 8px; padding-bottom: 14px; border-bottom: 1px solid var(--line); }
    .stage-item:last-child { border-bottom: 0; padding-bottom: 0; }
    .bar-track { height: 8px; background: var(--bg); border-radius: 4px; overflow: hidden; border: 1px solid var(--line); }
    .bar-fill { height: 100%; border-radius: 3px; }
    .bar-fill.blue { background: var(--blue); }
    .bar-fill.green { background: var(--green); }
    .bar-fill.yellow { background: var(--yellow); }
    .bar-fill.red { background: var(--red); }

    .lightbox-box { max-width: 720px; }
    .lightbox-media {
      background: var(--bg);
      border: 1px solid var(--line);
      border-radius: var(--radius-sm);
      overflow: hidden;
    }
    .lightbox-img { width: 100%; max-height: 62vh; object-fit: contain; display: block; background: var(--ink); }
  `,
})
export class MiObraPage {
  protected store = inject(Store);
  private readonly buyerId = 'CO-01';

  protected tab = signal('galeria');
  protected stageFilter = signal('ALL');
  protected selectedEvidence = signal<EvidenceItem | null>(null);

  protected buyer = computed(() =>
    this.store.buyers().find(b => b.id === this.buyerId)
  );

  protected project = computed(() => {
    const pid = this.buyer()?.projectId ?? 'PA';
    return this.store.projects().find(p => p.id === pid);
  });

  protected unitLabel = computed(() => {
    const uid = this.buyer()?.unitId;
    const u = this.store.units().find(x => x.id === uid);
    return u ? `${u.code} (${u.type}, ${u.areaM2} m²)` : 'Casa 01';
  });

  protected doneStages = computed(() =>
    this.project()?.stages.filter(s => s.status === 'Terminada').length ?? 0
  );

  protected filteredEvidences = computed(() => {
    const list = this.project()?.evidences ?? [];
    const sf = this.stageFilter();
    return sf === 'ALL' ? list : list.filter(e => e.stage === sf);
  });

  protected tabs = computed<TabItem[]>(() => [
    { key: 'galeria', label: 'Galería de avance', count: this.project()?.evidences.length ?? 0, color: 'blue' },
    { key: 'etapas', label: 'Etapas de construcción', count: this.project()?.stages.length ?? 0, color: 'green' },
    { key: 'pagos', label: 'Mis pagos y documentos', count: this.buyer()?.payments.length ?? 0, color: 'yellow' },
  ]);
}
