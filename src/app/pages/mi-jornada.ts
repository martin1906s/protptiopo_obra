import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import jsQR from 'jsqr';
import { Store } from '../core/store';
import { ToastService } from '../core/toast';
import { Brick } from '../shared/brick';

interface TodayQrState {
  date: string;
  checkIn?: string;
  checkOut?: string;
  projectCode: string;
  lastCode?: string;
}

const STORAGE_KEY = 'obra-qr-jornada-hoy';

/**
 * Vista exclusiva del perfil Trabajador:
 * Confirmación de entrada y salida mediante escaneo de código QR (cámara en vivo o imagen QR).
 */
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
        <span class="tag"
          [class.green]="shiftState() === 'completada'"
          [class.blue]="shiftState() === 'en-curso'"
          [class.yellow]="shiftState() === 'pendiente'">
          {{ shiftLabel() }}
        </span>
      </div>

      <!-- Indicador de pasos del día -->
      <section class="metrics-strip brick-enter" aria-label="Resumen de jornada de hoy">
        <div class="metric-cell">
          <span class="eyebrow">Fecha</span>
          <span class="metric-val num">{{ today }}</span>
          <span class="metric-meta">Obra asignada: OB-01</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">1. Entrada (QR)</span>
          <span class="metric-val num">{{ qrState().checkIn || '—' }}</span>
          <span class="metric-meta">{{ qrState().checkIn ? 'Confirmada con QR' : 'Pendiente de escaneo' }}</span>
        </div>
        <div class="metric-cell">
          <span class="eyebrow">2. Salida (QR)</span>
          <span class="metric-val num">{{ qrState().checkOut || '—' }}</span>
          <span class="metric-meta">{{ qrState().checkOut ? 'Jornada cerrada' : 'Escanear al finalizar' }}</span>
        </div>
      </section>

      <div class="grid-2">
        <!-- Columna izquierda: Escáner QR de entrada y salida -->
        <section class="panel panel-pad stack">
          <div class="row-between">
            <div class="row">
              <app-brick [color]="shiftState() === 'completada' ? 'green' : shiftState() === 'en-curso' ? 'blue' : 'yellow'" [w]="50" [h]="18" />
              <div>
                <h2 class="section-title">Control de asistencia por QR</h2>
                <p class="page-sub">{{ nextInstruction() }}</p>
              </div>
            </div>
          </div>

          <!-- Visor de cámara en vivo -->
          @if (cameraActive()) {
            <div class="scanner-box">
              <video #videoEl autoplay playsinline muted class="scanner-video"></video>
              <div class="scanner-frame" aria-hidden="true">
                <i class="c tl"></i><i class="c tr"></i><i class="c bl"></i><i class="c br"></i>
              </div>
              <div class="scanner-bar">
                <span>Apunta la cámara al código QR de la obra</span>
                <button type="button" class="btn btn-sm" (click)="stopCamera()">Detener cámara</button>
              </div>
            </div>
          }

          <!-- Acciones principales de escaneo -->
          @if (shiftState() !== 'completada') {
            <div class="scan-actions">
              @if (!cameraActive()) {
                <button type="button" class="btn btn-primary" (click)="startCamera()">
                  Escanear QR con cámara
                </button>
              }
              <label class="btn upload-btn">
                <span>Subir imagen QR</span>
                <input type="file" accept="image/*" (change)="onFileSelected($event)" hidden>
              </label>
            </div>
          }

          <!-- Mensajes de confirmación o error -->
          @if (feedback(); as fb) {
            <div class="feedback" [class.ok]="fb.tone === 'green'" [class.warn]="fb.tone === 'yellow'" [class.err]="fb.tone === 'red'" role="status">
              <strong>{{ fb.title }}</strong>
              <span>{{ fb.detail }}</span>
            </div>
          }

          <!-- Resumen de la jornada completada + reinicio para pruebas -->
          @if (qrState().checkIn) {
            <div class="row-between foot-actions">
              <span class="muted">
                @if (qrState().checkOut) {
                  Asistencia de hoy registrada en la obra OB-01.
                } @else {
                  Al terminar tu turno, escanea el QR de salida.
                }
              </span>
              <button type="button" class="btn btn-sm" (click)="resetToday()">Reiniciar marcación de hoy</button>
            </div>
          }
        </section>

        <!-- Columna derecha: Historial de asistencia -->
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
                  <th>Entrada</th>
                  <th>Salida</th>
                  <th>Estado</th>
                  <th class="r">Horas</th>
                </tr>
              </thead>
              <tbody>
                @for (row of myDays(); track row.id) {
                  <tr>
                    <td class="num"><strong>{{ row.date }}</strong></td>
                    <td class="num muted">{{ row.checkIn }}</td>
                    <td class="num muted">{{ row.checkOut }}</td>
                    <td>
                      <span class="tag"
                        [class.green]="row.status === 'Presente'"
                        [class.blue]="row.status === 'En jornada'"
                        [class.yellow]="row.status === 'Medio día'"
                        [class.red]="row.status === 'Ausente'">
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
    .muted { color: var(--ink-2); font-size: 12.5px; }
    .scan-actions { display: flex; flex-wrap: wrap; gap: 10px; }
    .upload-btn { cursor: pointer; }

    .scanner-box {
      position: relative;
      border-radius: var(--radius);
      overflow: hidden;
      background: var(--ink);
      border: 1px solid var(--line);
    }
    .scanner-video {
      display: block;
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
    }
    .scanner-frame {
      position: absolute;
      inset: 18% 22%;
      pointer-events: none;
    }
    .c {
      position: absolute;
      width: 24px;
      height: 24px;
      border-color: var(--yellow);
      border-style: solid;
      border-width: 0;
    }
    .c.tl { top: 0; left: 0; border-top-width: 3px; border-left-width: 3px; border-radius: 4px 0 0 0; }
    .c.tr { top: 0; right: 0; border-top-width: 3px; border-right-width: 3px; border-radius: 0 4px 0 0; }
    .c.bl { bottom: 0; left: 0; border-bottom-width: 3px; border-left-width: 3px; border-radius: 0 0 0 4px; }
    .c.br { bottom: 0; right: 0; border-bottom-width: 3px; border-right-width: 3px; border-radius: 0 0 4px 0; }
    .scanner-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 14px;
      background: var(--surface);
      border-top: 1px solid var(--line);
      font-size: 12.5px;
      color: var(--ink-2);
    }

    .feedback {
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      font-size: 13px;
      border: 1px solid var(--line);
    }
    .feedback.ok { background: var(--green-soft); border-color: #C7E8D0; color: #196430; }
    .feedback.warn { background: var(--yellow-soft); border-color: #F2DC8A; color: #7C5C00; }
    .feedback.err { background: var(--red-soft); border-color: #F3C4C1; color: #961E18; }

    .foot-actions { padding-top: 8px; border-top: 1px solid var(--line); }
  `,
})
export class MiJornadaPage {
  private store = inject(Store);
  private toast = inject(ToastService);
  private destroyRef = inject(DestroyRef);

  private readonly workerId = 'TR-01';
  private readonly assignedProjectId = 'PA';
  protected readonly today = new Date().toISOString().slice(0, 10);

  private videoRef = viewChild<ElementRef<HTMLVideoElement>>('videoEl');
  private stream: MediaStream | null = null;
  private scanRaf = 0;
  private scanCanvas = document.createElement('canvas');

  protected cameraActive = signal(false);
  protected feedback = signal<{ tone: 'green' | 'yellow' | 'red'; title: string; detail: string } | null>(null);
  protected qrState = signal<TodayQrState>(this.loadToday());

  protected shiftState = computed<'pendiente' | 'en-curso' | 'completada'>(() => {
    const s = this.qrState();
    if (s.checkIn && s.checkOut) return 'completada';
    if (s.checkIn) return 'en-curso';
    return 'pendiente';
  });

  protected shiftLabel = computed(() => {
    const st = this.shiftState();
    if (st === 'completada') return 'Jornada completada';
    if (st === 'en-curso') return 'En jornada';
    return 'Sin marcar hoy';
  });

  protected nextInstruction = computed(() => {
    const st = this.shiftState();
    if (st === 'completada') return 'Tu entrada y salida de hoy ya fueron confirmadas.';
    if (st === 'en-curso') return 'Escanea el código QR de SALIDA al concluir tu turno.';
    return 'Escanea el código QR de ENTRADA en obra para iniciar tu jornada.';
  });

  protected myDays = computed(() => {
    const rows: { id: string; date: string; checkIn: string; checkOut: string; status: string; hours: number }[] = [];
    const st = this.qrState();

    // Si hoy ya escaneó entrada (aunque aún no salga), mostrar primero en el historial
    if (st.checkIn && !st.checkOut) {
      rows.push({
        id: 'qr-today',
        date: st.date,
        checkIn: st.checkIn,
        checkOut: '—',
        status: 'En jornada',
        hours: 0,
      });
    }

    for (const wd of this.store.workdays()) {
      const entry = wd.entries.find(e => e.workerId === this.workerId);
      if (!entry) continue;
      const isTodayQr = wd.date === st.date && !!st.checkIn && !!st.checkOut;
      rows.push({
        id: wd.id,
        date: wd.date,
        checkIn: isTodayQr ? (st.checkIn ?? '07:30') : entry.status === 'Ausente' ? '—' : '07:30',
        checkOut: isTodayQr ? (st.checkOut ?? '16:30') : entry.status === 'Ausente' ? '—' : entry.status === 'Medio día' ? '12:00' : '16:30',
        status: entry.status,
        hours: entry.hours,
      });
    }
    return rows;
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.stopCamera());
  }

  private loadToday(): TodayQrState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as TodayQrState;
        if (parsed.date === this.today) return parsed;
      }
    } catch {
      // ignore
    }
    return { date: this.today, projectCode: 'OB-01' };
  }

  private saveToday(next: TodayQrState) {
    this.qrState.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  protected async startCamera() {
    this.feedback.set(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      this.feedback.set({
        tone: 'yellow',
        title: 'Cámara no disponible',
        detail: 'Este navegador no permite cámara. Puedes usar "Subir imagen QR" para probar.',
      });
      return;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      this.cameraActive.set(true);
      setTimeout(() => {
        const video = this.videoRef()?.nativeElement;
        if (!video || !this.stream) return;
        video.srcObject = this.stream;
        void video.play();
        this.scanLoop();
      }, 40);
    } catch {
      this.feedback.set({
        tone: 'yellow',
        title: 'Permiso de cámara denegado',
        detail: 'Autoriza la cámara o sube la imagen del código QR directamente.',
      });
    }
  }

  protected stopCamera() {
    cancelAnimationFrame(this.scanRaf);
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = null;
    }
    this.cameraActive.set(false);
  }

  private scanLoop() {
    const video = this.videoRef()?.nativeElement;
    if (!video || !this.cameraActive()) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA && video.videoWidth > 0) {
      this.scanCanvas.width = video.videoWidth;
      this.scanCanvas.height = video.videoHeight;
      const ctx = this.scanCanvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.drawImage(video, 0, 0, this.scanCanvas.width, this.scanCanvas.height);
        const img = ctx.getImageData(0, 0, this.scanCanvas.width, this.scanCanvas.height);
        const code = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
        if (code?.data) {
          this.stopCamera();
          this.processQrPayload(code.data);
          return;
        }
      }
    }
    this.scanRaf = requestAnimationFrame(() => this.scanLoop());
  }

  protected onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        this.scanCanvas.width = img.width;
        this.scanCanvas.height = img.height;
        const ctx = this.scanCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const data = ctx.getImageData(0, 0, img.width, img.height);
        const decoded = jsQR(data.data, data.width, data.height);
        if (!decoded?.data) {
          this.feedback.set({
            tone: 'red',
            title: 'No se detectó un código QR válido',
            detail: 'Asegúrate de subir una imagen nítida del código QR de la obra.',
          });
          this.toast.show('No se pudo leer el código QR', 'red');
          return;
        }
        this.processQrPayload(decoded.data);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  /**
   * Formato esperado del QR: OBRA|<projectId>|<ENTRADA|SALIDA>|<projectCode>
   * Ejemplos: OBRA|PA|ENTRADA|OB-01  y  OBRA|PA|SALIDA|OB-01
   */
  private processQrPayload(raw: string) {
    const parts = raw.trim().split('|');
    if (parts.length < 4 || parts[0] !== 'OBRA') {
      this.feedback.set({
        tone: 'red',
        title: 'Código QR no reconocido',
        detail: `El código escaneado no corresponde a un punto de control de obra.`,
      });
      this.toast.show('Código QR no válido', 'red');
      return;
    }

    const [, projectId, action, projectCode] = parts;
    if (projectId !== this.assignedProjectId) {
      this.feedback.set({
        tone: 'red',
        title: 'Obra no asignada',
        detail: `Este código pertenece a ${projectCode}. Tu obra asignada es OB-01.`,
      });
      this.toast.show('QR de otra obra', 'red');
      return;
    }

    const nowTime = new Date().toTimeString().slice(0, 5);
    const current = this.qrState();

    if (action === 'ENTRADA') {
      if (current.checkIn) {
        this.feedback.set({
          tone: 'yellow',
          title: 'Entrada ya registrada',
          detail: `Tu llegada quedó confirmada a las ${current.checkIn}. Ahora corresponde escanear el QR de salida al terminar.`,
        });
        return;
      }
      this.saveToday({ ...current, checkIn: nowTime, lastCode: raw });
      this.feedback.set({
        tone: 'green',
        title: `Entrada confirmada · ${nowTime}`,
        detail: `QR validado en ${projectCode} (Conjunto Residencial Carapungo Norte).`,
      });
      this.toast.show(`Entrada registrada (${nowTime})`, 'green');
      return;
    }

    if (action === 'SALIDA') {
      if (!current.checkIn) {
        this.feedback.set({
          tone: 'yellow',
          title: 'Falta registrar la entrada',
          detail: 'Primero debes escanear el código QR de ENTRADA antes de confirmar tu salida.',
        });
        this.toast.show('Primero escanea el QR de entrada', 'yellow');
        return;
      }
      if (current.checkOut) {
        this.feedback.set({
          tone: 'yellow',
          title: 'Jornada ya cerrada',
          detail: `Tu salida de hoy ya fue registrada a las ${current.checkOut}.`,
        });
        return;
      }
      this.saveToday({ ...current, checkOut: nowTime, lastCode: raw });
      this.store.addWorkday(this.today, this.assignedProjectId, [
        {
          workerId: this.workerId,
          status: 'Presente',
          hours: 8,
          note: `QR verificado · Entrada ${current.checkIn} / Salida ${nowTime}`,
        },
      ]);
      this.feedback.set({
        tone: 'green',
        title: `Salida confirmada · ${nowTime}`,
        detail: `Jornada completa registrada (${current.checkIn} → ${nowTime}) y enviada a control de personal.`,
      });
      this.toast.show(`Jornada cerrada (${nowTime})`, 'green');
      return;
    }

    this.feedback.set({
      tone: 'red',
      title: 'Tipo de marcación desconocido',
      detail: 'El código QR debe indicar ENTRADA o SALIDA.',
    });
  }

  protected resetToday() {
    this.stopCamera();
    this.feedback.set(null);
    this.saveToday({ date: this.today, projectCode: 'OB-01' });
    this.toast.show('Marcación de hoy reiniciada', 'blue');
  }
}
