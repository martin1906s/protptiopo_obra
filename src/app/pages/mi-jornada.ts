import { Component, computed, inject, signal } from '@angular/core';
import { Store } from '../core/store';
import { Brick } from '../shared/brick';

/** Vista exclusiva del perfil Trabajador: marcación de llegada y su propia asistencia (sin costos ni otras obras). */
@Component({
  selector: 'app-mi-jornada',
  imports: [Brick],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <span class="eyebrow">Perfil Trabajador · OB-01</span>
          <h1 class="page-title">Mi jornada</h1>
          <p class="page-sub">Segundo Quillupangui · Maestro mayor · Conjunto Residencial Carapungo Norte.</p>
        </div>
        <span class="sim-badge">GPS y foto · Simulado</span>
      </div>

      <div class="grid-2">
        <section class="panel panel-pad stack">
          <div class="row">
            <app-brick color="green" [w]="56" [h]="20" />
            <div>
              <h2 class="section-title">Marcación de llegada</h2>
              <p class="page-sub">Ubicación verificada en obra Carapungo Norte.</p>
            </div>
          </div>

          @if (markedToday()) {
            <div class="marked-box">
              <span class="tag green">Llegada registrada</span>
              <p>Hora de ingreso: <strong class="num">{{ markedAt() }}</strong> · Foto y geocerca validadas (Simulado).</p>
            </div>
          } @else {
            <button type="button" class="btn btn-primary" (click)="mark()">Marcar llegada ahora</button>
          }
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="section-title">Mi historial de asistencia</h2>
            <span class="eyebrow num">{{ myDays().length }} registros</span>
          </div>
          <div class="table-wrap">
            <table class="tbl">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Estado</th>
                  <th class="r">Horas</th>
                </tr>
              </thead>
              <tbody>
                @for (row of myDays(); track row.date + row.id) {
                  <tr>
                    <td class="num"><strong>{{ row.date }}</strong></td>
                    <td>
                      <span class="tag" [class.green]="row.status === 'Presente'" [class.yellow]="row.status === 'Medio día'" [class.red]="row.status === 'Ausente'">
                        {{ row.status }}
                      </span>
                    </td>
                    <td class="r num">{{ row.hours }} h</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `,
  styles: `
    .marked-box { padding: 14px 16px; background: var(--green-soft); border: 1px solid #C7E8D0; border-radius: var(--radius-sm); }
    .marked-box p { margin: 8px 0 0; font-size: 13.5px; }
  `,
})
export class MiJornadaPage {
  private store = inject(Store);
  private readonly workerId = 'TR-01';

  protected markedToday = signal(false);
  protected markedAt = signal('');

  protected myDays = computed(() => {
    const rows: { id: string; date: string; status: string; hours: number }[] = [];
    for (const wd of this.store.workdays()) {
      const entry = wd.entries.find(e => e.workerId === this.workerId);
      if (entry) rows.push({ id: wd.id, date: wd.date, status: entry.status, hours: entry.hours });
    }
    return rows;
  });

  protected mark() {
    const today = new Date().toISOString().slice(0, 10);
    const time = new Date().toTimeString().slice(0, 5);
    this.markedAt.set(`${today} ${time}`);
    this.markedToday.set(true);
    this.store.addWorkday(today, 'PA', [{ workerId: this.workerId, status: 'Presente', hours: 8, note: 'Marcación móvil' }]);
  }
}
