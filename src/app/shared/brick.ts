import { Component, computed, input } from '@angular/core';

export type BrickColor = 'red' | 'blue' | 'green' | 'yellow' | 'ink' | 'muted';

/** Paleta plana: un color sólido por bloque, sin sombras ni degradados. */
const FILL: Record<BrickColor, string> = {
  red: '#D8332A',
  blue: '#1F6FD1',
  green: '#2E9E4F',
  yellow: '#F2B705',
  ink: '#1C1B19',
  muted: '#E4E0D8',
};

/** Bloque plano con tachuelas del mismo color (silueta de Lego, sin relieve). */
@Component({
  selector: 'app-brick',
  template: `
    <svg
      [attr.width]="w()"
      [attr.height]="h() + 4"
      [attr.viewBox]="'0 0 ' + w() + ' ' + (h() + 4)"
      class="brick-svg"
      aria-hidden="true">
      @for (x of studPositions(); track x) {
        <rect [attr.x]="x" y="0" width="10" height="4" [attr.fill]="fillColor()" />
      }
      <rect x="0" y="4" [attr.width]="w()" [attr.height]="h()" [attr.fill]="fillColor()" />
    </svg>
  `,
  styles: `
    :host { display: inline-flex; align-items: flex-end; line-height: 0; }
    .brick-svg { display: block; }
  `,
})
export class Brick {
  color = input<BrickColor>('blue');
  w = input<number>(48);
  h = input<number>(18);

  protected fillColor = computed(() => FILL[this.color()]);
  protected studPositions = computed(() => {
    const count = Math.max(1, Math.floor((this.w() - 8) / 16));
    const step = this.w() / count;
    return Array.from({ length: count }, (_, i) => Math.round(step * i + (step - 10) / 2));
  });
}

/** Pila vertical de bloques planos: la altura representa el avance físico de la obra. */
@Component({
  selector: 'app-brick-stack',
  imports: [Brick],
  template: `
    <div class="stack-wrap" [attr.aria-label]="'Avance ' + percent() + ' por ciento'">
      <div class="layers">
        @for (layer of layers(); track layer.idx) {
          <div class="layer" [style.animation-delay.ms]="layer.idx * 45">
            <app-brick [color]="layer.filled ? color() : 'muted'" [w]="width()" [h]="12" />
          </div>
        }
      </div>
      @if (showLabel()) {
        <span class="pct num">{{ percent() }}%</span>
      }
    </div>
  `,
  styles: `
    .stack-wrap { display: inline-flex; flex-direction: column; align-items: center; gap: 6px; }
    .layers { display: flex; flex-direction: column-reverse; gap: 3px; }
    .layer { animation: brickIn 260ms var(--ease) both; }
    .pct { font-size: 13px; font-weight: 600; color: var(--ink); }
  `,
})
export class BrickStack {
  percent = input<number>(0);
  color = input<BrickColor>('blue');
  levels = input<number>(5);
  width = input<number>(56);
  showLabel = input<boolean>(true);

  protected layers = computed(() => {
    const total = this.levels();
    const filledCount = Math.round((Math.min(100, Math.max(0, this.percent())) / 100) * total);
    return Array.from({ length: total }, (_, idx) => ({
      idx,
      filled: idx < filledCount,
    }));
  });
}
