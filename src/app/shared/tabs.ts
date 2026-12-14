import { Component, input, model } from '@angular/core';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  color?: 'red' | 'blue' | 'green' | 'yellow';
}

/** Pestañas tipo bloque para alternar secciones dentro de una vista sin tarjetas sueltas. */
@Component({
  selector: 'app-tabs',
  template: `
    <div class="tabs" role="tablist" [attr.aria-label]="ariaLabel()">
      @for (t of items(); track t.key) {
        <button
          type="button"
          role="tab"
          class="tab"
          [class.on]="active() === t.key"
          [attr.aria-selected]="active() === t.key"
          (click)="active.set(t.key)">
          @if (t.color) {
            <span class="stud {{ t.color }}" aria-hidden="true"></span>
          }
          <span>{{ t.label }}</span>
          @if (t.count !== undefined) {
            <span class="cnt num">{{ t.count }}</span>
          }
        </button>
      }
    </div>
  `,
  styles: `
    .tabs {
      display: inline-flex;
      flex-wrap: wrap;
      gap: 4px;
      padding: 4px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      margin-bottom: 20px;
    }
    .tab {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      height: 34px;
      padding: 0 13px;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--ink-2);
      font-size: 13px;
      font-weight: 500;
      transition: background-color 150ms var(--ease), color 150ms var(--ease), transform 120ms var(--ease);
    }
    .tab:hover { background: var(--bg); color: var(--ink); }
    .tab:active { transform: scale(.97); }
    .tab.on { background: var(--ink); color: #FFFFFF; }
    .stud { width: 7px; height: 7px; border-radius: 2px; flex: none; }
    .stud.red { background: var(--red); }
    .stud.blue { background: var(--blue); }
    .stud.green { background: var(--green); }
    .stud.yellow { background: var(--yellow); }
    .cnt {
      font-size: 11px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--bg);
      color: var(--ink-2);
    }
    .tab.on .cnt { background: rgba(255, 255, 255, .18); color: #FFFFFF; }
  `,
})
export class Tabs {
  items = input.required<TabItem[]>();
  active = model.required<string>();
  ariaLabel = input<string>('Secciones');
}
