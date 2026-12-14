import { Component, Injectable, inject, signal } from '@angular/core';

export interface ToastMsg {
  id: number;
  text: string;
  tone: 'green' | 'blue' | 'yellow' | 'red';
}

/** Mensajes breves de confirmación tras cada acción. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private seq = 1;
  readonly items = signal<ToastMsg[]>([]);

  show(text: string, tone: ToastMsg['tone'] = 'green') {
    const id = this.seq++;
    this.items.update(list => [...list.slice(-2), { id, text, tone }]);
    setTimeout(() => this.dismiss(id), 3200);
  }

  dismiss(id: number) {
    this.items.update(list => list.filter(t => t.id !== id));
  }
}

@Component({
  selector: 'app-toast-host',
  template: `
    <div class="toast-stack" role="status" aria-live="polite">
      @for (t of toast.items(); track t.id) {
        <div class="toast-item">
          <span class="dot {{ t.tone }}" aria-hidden="true"></span>
          <span class="msg">{{ t.text }}</span>
          <button type="button" class="x" (click)="toast.dismiss(t.id)" aria-label="Cerrar">×</button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 80;
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-width: 340px;
    }
    .toast-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 11px 14px;
      background: var(--ink);
      color: #FFFFFF;
      border-radius: var(--radius-sm);
      font-size: 13px;
      animation: toastIn 220ms var(--ease) both;
    }
    .dot { width: 8px; height: 8px; border-radius: 2px; flex: none; }
    .dot.green { background: var(--green); }
    .dot.blue { background: var(--blue); }
    .dot.yellow { background: var(--yellow); }
    .dot.red { background: var(--red); }
    .msg { flex: 1; }
    .x { background: none; border: 0; color: rgba(255,255,255,.7); font-size: 16px; padding: 0 2px; line-height: 1; }
    .x:hover { color: #FFFFFF; }
    @keyframes toastIn {
      from { opacity: 0; transform: translateY(10px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `,
})
export class ToastHost {
  protected toast = inject(ToastService);
}
