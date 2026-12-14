import { Component, input } from '@angular/core';

export type SceneVariant = 'login' | 'panorama' | 'empty';

/**
 * Composición plana y abstracta: bloques de color sólido sobre una trama fina
 * tipo plano de obra. Sin sombras, sin degradados, sin perspectiva.
 */
@Component({
  selector: 'app-iso-scene',
  template: `
    @if (variant() === 'login') {
      <svg class="scene" viewBox="0 0 360 260" role="img" aria-label="Composición plana de bloques">
        <g class="plan" stroke="#CEC8BC" stroke-width="1" fill="none">
          @for (x of cols; track x) { <line [attr.x1]="x" y1="20" [attr.x2]="x" y2="240" /> }
          @for (y of rows; track y) { <line x1="30" [attr.y1]="y" x2="330" [attr.y2]="y" /> }
        </g>
        <rect class="b d1" x="40" y="168" width="128" height="34" rx="4" fill="#1F6FD1" />
        <rect class="b d2" x="180" y="168" width="128" height="34" rx="4" fill="#2E9E4F" />
        <rect class="b d3" x="110" y="118" width="128" height="34" rx="4" fill="#F2B705" />
        <rect class="b d4" x="150" y="68" width="128" height="34" rx="4" fill="#D8332A" />
        <rect class="b d5" x="40" y="218" width="60" height="22" rx="4" fill="#1C1B19" />
      </svg>
    } @else if (variant() === 'panorama') {
      <svg class="scene-sm" viewBox="0 0 220 110" aria-hidden="true">
        <rect class="b d1" x="10" y="72" width="90" height="22" rx="3" fill="#1F6FD1" />
        <rect class="b d2" x="120" y="72" width="90" height="22" rx="3" fill="#2E9E4F" />
        <rect class="b d3" x="65" y="44" width="90" height="22" rx="3" fill="#F2B705" />
        <rect class="b d4" x="95" y="16" width="60" height="22" rx="3" fill="#D8332A" />
      </svg>
    } @else {
      <svg class="scene-empty" viewBox="0 0 140 84" aria-hidden="true">
        <rect class="b d1" x="20" y="54" width="100" height="20" rx="3" fill="#F2B705" />
        <rect class="b d2" x="44" y="30" width="52" height="18" rx="3" fill="#E4E0D8" />
      </svg>
    }
  `,
  styles: `
    :host { display: block; line-height: 0; }
    .scene { width: 100%; max-width: 380px; height: auto; display: block; }
    .scene-sm { width: 180px; height: auto; display: block; }
    .scene-empty { width: 120px; height: auto; display: block; margin: 0 auto; }
    .b { animation: blockIn 320ms var(--ease) both; }
    .d1 { animation-delay: 0ms; }
    .d2 { animation-delay: 60ms; }
    .d3 { animation-delay: 120ms; }
    .d4 { animation-delay: 180ms; }
    .d5 { animation-delay: 240ms; }
    @keyframes blockIn {
      from { opacity: 0; transform: translateY(-8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
})
export class IsoScene {
  variant = input<SceneVariant>('empty');
  protected cols = [60, 100, 140, 180, 220, 260, 300];
  protected rows = [60, 100, 140, 180, 220];
}
