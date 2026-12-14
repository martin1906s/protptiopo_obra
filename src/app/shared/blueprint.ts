import { Component } from '@angular/core';
import { DIMS } from './panecillo-dims';
import { crescentOutline, featherOutline, wingBone, wingFeathers } from './panecillo-model';

/**
 * Alzado frontal técnico de la Virgen del Panecillo.
 * Usa las mismas medidas (DIMS) y los mismos contornos que el modelo 3D.
 */

/** Escala del dibujo: unidades SVG por metro. */
const S = 6;
const CX = 112;
const GY = 300;
const X = (m: number) => CX + m * S;
const Y = (m: number) => GY - m * S;
const n = (v: number) => v.toFixed(1);
const pt = (x: number, y: number) => `${n(X(x))} ${n(Y(y))}`;
const level = (m: number) => (m === 0 ? '±0,00' : `+${m.toFixed(2).replace('.', ',')}`);

const base = DIMS.figureBaseY;
const T = DIMS.tower;
const P = DIMS.plate;
const G = DIMS.globe;
const R = DIMS.robe;
const globeCY = base + G.centerY;
const topY = base + DIMS.halo.y + DIMS.halo.r;

/** Trazo de cota arquitectónica: marca oblicua a 45°. */
const tick = (x: number, y: number) => `M ${n(x - 2)} ${n(y + 2)} L ${n(x + 2)} ${n(y - 2)}`;

const robePath = (() => {
  const left = R.profile.map(([r, y]) => pt(-r, base + y));
  const right = [...R.profile].reverse().map(([r, y]) => pt(r, base + y));
  return `M ${[...left, ...right].join(' L ')} Z`;
})();

const wingPaths = (w: { root: readonly number[]; tip: readonly number[]; width: number }) => {
  const dx = w.tip[0] - w.root[0];
  const dy = w.tip[1] - w.root[1];
  const len = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx);
  const toWorld = (x: number, y: number) =>
    pt(w.root[0] + x * Math.cos(a) - y * Math.sin(a), base + w.root[1] + x * Math.sin(a) + y * Math.cos(a));
  const feathers = wingFeathers(len, w.width).map(f => {
    const c = Math.cos(f.angle);
    const s = Math.sin(f.angle);
    const pts = featherOutline(f.length, f.width).map(([x, y]) => toWorld(f.x + x * c - y * s, f.y + x * s + y * c));
    return `M ${pts.join(' L ')} Z`;
  });
  const bone = Array.from({ length: 9 }, (_, i) => {
    const [x, y] = wingBone(len, i / 8);
    return toWorld(x, y);
  });
  return { feathers, bone: `M ${bone.join(' L ')}` };
};

const serpent = (() => {
  const Sp = DIMS.serpent;
  const end = DIMS.chain[DIMS.chain.length - 1];
  const aEnd = Math.atan2(end[2], end[0]);
  const front: string[][] = [[]];
  const back: string[][] = [[]];
  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const y = Sp.yFrom + (Sp.yTo - Sp.yFrom) * t;
    const dyG = base + y - globeCY;
    const rr = Math.max(Math.sqrt(Math.max(0, G.r * G.r - dyG * dyG)) + Sp.tube * 0.8, Sp.r);
    const a = aEnd - (1 - t) * Sp.turns * Math.PI * 2;
    const isFront = Math.sin(a) >= 0;
    (isFront ? front : back).at(-1)!.push(pt(Math.cos(a) * rr, base + y));
    (isFront ? back : front).push([]);
  }
  const toPath = (segs: string[][]) => segs.filter(s => s.length > 1).map(s => `M ${s.join(' L ')}`).join(' ');
  return { front: toPath(front), back: toPath(back) };
})();

const crescentPath = (() => {
  const C = DIMS.crescent;
  const { ri } = crescentOutline(C.r, C.thick);
  const y = base + C.y;
  return `M ${pt(-C.r, y)} A ${n(C.r * S)} ${n(C.r * S)} 0 0 0 ${pt(C.r, y)} A ${n(ri * S)} ${n(ri * S)} 0 0 1 ${pt(-C.r, y)} Z`;
})();

const armPath = (a: { shoulder: readonly number[]; elbow: readonly number[]; hand: readonly number[] }) =>
  `M ${pt(a.shoulder[0], base + a.shoulder[1])} L ${pt(a.elbow[0], base + a.elbow[1])} L ${pt(a.hand[0], base + a.hand[1])}`;

/** Niveles acotados a la derecha: arranque, plato, planta de los pies y coronación. */
const LEVEL_X = 196;
const levels = [
  { m: 0, from: T.rBase },
  { m: T.h, from: P.r },
  { m: base, from: DIMS.crescent.r },
  { m: Math.round(topY * 10) / 10, from: DIMS.halo.r },
].map(l => ({
  y: n(Y(l.m)),
  ext: `M ${n(X(l.from) + 3)} ${n(Y(l.m))} H ${LEVEL_X - 2}`,
  mark: `M ${LEVEL_X - 3} ${n(Y(l.m) - 4)} H ${LEVEL_X + 3} L ${LEVEL_X} ${n(Y(l.m))} Z`,
  label: level(l.m),
}));

@Component({
  selector: 'app-blueprint',
  template: `
    <figure class="bp">
      <svg viewBox="0 0 260 372" role="img" aria-labelledby="bp-title">
        <title id="bp-title">Alzado frontal de la Virgen del Panecillo, Quito</title>
        <defs>
          <pattern id="bp-grid" width="6" height="6" patternUnits="userSpaceOnUse">
            <path d="M6 0H0V6" fill="none" stroke="#ECE8DF" stroke-width="0.4" />
          </pattern>
          <pattern id="bp-brick" width="7" height="3.5" patternUnits="userSpaceOnUse">
            <path d="M0 0H7M0 1.75H7M3.5 0V1.75M0 1.75V3.5M7 1.75V3.5" stroke="#1C1B19" stroke-width="0.22" />
          </pattern>
          <pattern id="bp-earth" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <path d="M0 0V5" stroke="#1C1B19" stroke-width="0.35" />
          </pattern>
        </defs>

        <!-- Hoja: cuadrícula, marco y cajetín -->
        <rect x="6" y="6" width="248" height="360" fill="url(#bp-grid)" />
        <rect x="6" y="6" width="248" height="360" fill="none" stroke="#1C1B19" stroke-width="0.9" />

        <!-- Eje de simetría -->
        <path [attr.d]="axisPath" stroke="#1C1B19" stroke-width="0.3" stroke-dasharray="8 2 1.5 2" />

        <!-- Terreno -->
        <rect x="12" [attr.y]="gy" width="236" height="7" fill="url(#bp-earth)" />
        <path [attr.d]="groundPath" stroke="#1C1B19" stroke-width="1.2" />

        <!-- Columna, collarín y plato -->
        <g stroke="#1C1B19" stroke-linejoin="round">
          <path [attr.d]="columnPath" fill="#FFFFFF" stroke-width="0.9" />
          <path [attr.d]="flutesPath" fill="none" stroke-width="0.3" />
          <rect [attr.x]="capX" [attr.y]="capY" [attr.width]="capW" [attr.height]="capH" fill="#FFFFFF" stroke-width="0.6" />
          <rect [attr.x]="plateX" [attr.y]="plateY" [attr.width]="plateW" [attr.height]="plateH" fill="#DCE6F2" stroke-width="0.8" />
        </g>

        <!-- Globo y serpiente (tramo posterior) -->
        <path [attr.d]="serpentBack" fill="none" stroke="#A8A49C" [attr.stroke-width]="serpentW" stroke-linecap="round" />
        <circle [attr.cx]="cx" [attr.cy]="globeY" [attr.r]="globeR" fill="#FFFFFF" />
        <circle [attr.cx]="cx" [attr.cy]="globeY" [attr.r]="globeR" fill="url(#bp-brick)" stroke="#1C1B19" stroke-width="0.9" />

        <!-- Alas -->
        @for (w of wings; track $index) {
          <g fill="#FFFFFF" stroke="#1C1B19" stroke-width="0.4" stroke-linejoin="round">
            @for (f of w.feathers; track $index) {
              <path [attr.d]="f" />
            }
          </g>
          <path [attr.d]="w.bone" fill="none" stroke="#1C1B19" [attr.stroke-width]="boneW" stroke-linecap="round" />
          <path [attr.d]="w.bone" fill="none" stroke="#FFFFFF" [attr.stroke-width]="boneInner" stroke-linecap="round" />
        }

        <!-- Manto, luna y serpiente (tramo frontal) -->
        <path [attr.d]="robePath" fill="#FFFFFF" stroke="#1C1B19" stroke-width="0.9" stroke-linejoin="round" />
        <path [attr.d]="robeFolds" fill="none" stroke="#1C1B19" stroke-width="0.25" />
        <path [attr.d]="crescentPath" fill="#FFFFFF" stroke="#1C1B19" stroke-width="0.8" />
        <path [attr.d]="serpentFront" fill="none" stroke="#1C1B19" [attr.stroke-width]="serpentW" stroke-linecap="round" />
        <path [attr.d]="serpentFront" fill="none" stroke="#FFFFFF" [attr.stroke-width]="serpentInner" stroke-linecap="round" />

        <!-- Brazos y cadena -->
        <g fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path [attr.d]="armUp" stroke="#1C1B19" [attr.stroke-width]="armW" />
          <path [attr.d]="armCross" stroke="#1C1B19" [attr.stroke-width]="armW" />
          <path [attr.d]="armUp" stroke="#FFFFFF" [attr.stroke-width]="armInner" />
          <path [attr.d]="armCross" stroke="#FFFFFF" [attr.stroke-width]="armInner" />
        </g>
        <path [attr.d]="chainPath" fill="none" stroke="#1C1B19" stroke-width="0.8" stroke-dasharray="1.6 1.1" />

        <!-- Corona de doce estrellas y cabeza -->
        <circle [attr.cx]="cx" [attr.cy]="haloY" [attr.r]="haloR" fill="none" stroke="#1C1B19" stroke-width="0.6" />
        <path [attr.d]="starsPath" fill="#1C1B19" />
        <circle [attr.cx]="cx" [attr.cy]="headY" [attr.r]="headR" fill="#FFFFFF" stroke="#1C1B19" stroke-width="0.8" />

        <!-- Cotas: altura total, columna y ancho de base -->
        <g stroke="#2F5DA8" stroke-width="0.45" fill="none">
          <path [attr.d]="dimTotal" />
          <path [attr.d]="dimBase" />
          @for (l of levels; track $index) {
            <path [attr.d]="l.ext" stroke-dasharray="1.5 1.5" stroke-width="0.3" />
            <path [attr.d]="l.mark" fill="#2F5DA8" />
          }
        </g>
        <g fill="#2F5DA8" font-family="Geist, system-ui, sans-serif" font-size="6.2" font-weight="500">
          <text x="14" [attr.y]="totalLabelY" [attr.transform]="totalLabelT" text-anchor="middle">{{ totalLabel }}</text>
          <text [attr.x]="cx" [attr.y]="baseLabelY" text-anchor="middle">{{ baseLabel }}</text>
          @for (l of levels; track $index) {
            <text [attr.x]="levelLabelX" [attr.y]="l.y" dy="-1.6">{{ l.label }}</text>
          }
        </g>

        <!-- Cajetín -->
        <g stroke="#1C1B19" stroke-width="0.6" fill="none">
          <path d="M6 326 H254 M166 326 V366" />
        </g>
        <g font-family="Geist, system-ui, sans-serif" fill="#1C1B19">
          <text x="13" y="340" font-size="8" font-weight="700" letter-spacing="0.6">ALZADO FRONTAL</text>
          <text x="13" y="351" font-size="6.2" fill="#55524C">Virgen del Panecillo · Quito</text>
          <text x="13" y="360" font-size="5.4" fill="#7A766E">Aluminio sobre columna de piedra · cotas en m</text>
          <text x="173" y="337" font-size="5.4" fill="#7A766E" letter-spacing="0.4">ESCALA GRÁFICA</text>
        </g>
        <g [attr.transform]="scaleBarT">
          @for (seg of scaleBar; track $index) {
            <rect [attr.x]="seg.x" y="0" [attr.width]="seg.w" height="3" [attr.fill]="seg.fill" stroke="#1C1B19" stroke-width="0.4" />
          }
          <g font-family="Geist, system-ui, sans-serif" font-size="5.2" fill="#1C1B19" text-anchor="middle">
            <text x="0" y="10">0</text>
            <text [attr.x]="scale5" y="10">5</text>
            <text [attr.x]="scale10" y="10">10 m</text>
          </g>
        </g>
      </svg>
    </figure>
  `,
  styles: `
    :host { display: block; }
    .bp {
      margin: 0;
      width: 100%;
      max-width: 250px;
      background: rgba(255, 255, 255, .82);
      border-radius: 14px;
      padding: 10px;
      -webkit-backdrop-filter: blur(10px);
      backdrop-filter: blur(10px);
    }
    svg { display: block; width: 100%; height: auto; }
  `,
})
export class Blueprint {
  protected readonly cx = n(X(0));
  protected readonly gy = n(GY);
  protected readonly axisPath = `M ${n(X(0))} ${n(GY + 4)} V ${n(Y(topY) - 8)}`;
  protected readonly groundPath = `M 12 ${n(GY)} H 248`;

  protected readonly columnPath = `M ${pt(-T.rBase, 0)} L ${pt(-T.rTop, T.h)} L ${pt(T.rTop, T.h)} L ${pt(T.rBase, 0)} Z`;
  protected readonly flutesPath = Array.from({ length: T.flutes / 2 - 1 }, (_, i) => {
    const c = Math.cos(((i + 1) / (T.flutes / 2)) * Math.PI);
    return `M ${pt(c * T.rBase * 0.97, 0.3)} L ${pt(c * T.rTop * 0.97, T.h - 0.6)}`;
  }).join(' ');
  protected readonly capX = n(X(-(T.rTop + 0.35)));
  protected readonly capY = n(Y(T.h + 0.05));
  protected readonly capW = n(2 * (T.rTop + 0.35) * S);
  protected readonly capH = n(0.45 * S);
  protected readonly plateX = n(X(-P.r));
  protected readonly plateY = n(Y(P.y + P.h));
  protected readonly plateW = n(2 * P.r * S);
  protected readonly plateH = n(P.h * S);

  protected readonly globeY = n(Y(globeCY));
  protected readonly globeR = n(G.r * S);
  protected readonly serpentFront = serpent.front;
  protected readonly serpentBack = serpent.back;
  protected readonly serpentW = n(DIMS.serpent.tube * 2 * S);
  protected readonly serpentInner = n(DIMS.serpent.tube * 2 * S - 1.4);
  protected readonly crescentPath = crescentPath;

  protected readonly wings = [wingPaths(DIMS.wingL), wingPaths(DIMS.wingR)];
  protected readonly boneW = n(0.56 * S + 0.9);
  protected readonly boneInner = n(0.56 * S);

  protected readonly robePath = robePath;
  /** Pliegues verticales del manto, siguiendo su perfil. */
  protected readonly robeFolds = [-0.55, -0.2, 0.2, 0.55]
    .map(f => {
      const pts = R.profile.slice(1, 6).map(([r, y]) => pt(r * f, base + y));
      return `M ${pts.join(' L ')}`;
    })
    .join(' ');

  protected readonly armUp = armPath(DIMS.armUp);
  protected readonly armCross = armPath(DIMS.armCross);
  protected readonly armW = n(1.6 * S + 1.4);
  protected readonly armInner = n(1.6 * S);
  protected readonly chainPath = `M ${DIMS.chain.map(([x, y]) => pt(x, base + y)).join(' L ')}`;

  protected readonly headY = n(Y(base + DIMS.head.y));
  protected readonly headR = n(DIMS.head.r * S);
  protected readonly haloY = n(Y(base + DIMS.halo.y));
  protected readonly haloR = n(DIMS.halo.r * S);
  protected readonly starsPath = Array.from({ length: DIMS.halo.stars }, (_, i) => {
    const H = DIMS.halo;
    const a = (i / H.stars) * Math.PI * 2 + Math.PI / 2;
    const cx = Math.cos(a) * H.r;
    const cy = base + H.y + Math.sin(a) * H.r;
    const pts = Array.from({ length: 10 }, (_, k) => {
      const b = (k / 10) * Math.PI * 2 + Math.PI / 2;
      const r = (k % 2 ? 0.42 : 1) * H.starSize * 1.3;
      return pt(cx + Math.cos(b) * r, cy + Math.sin(b) * r);
    });
    return `M ${pts.join(' L ')} Z`;
  }).join(' ');

  protected readonly levels = levels;
  protected readonly levelLabelX = LEVEL_X + 6;

  protected readonly totalLabel = level(Math.round(topY * 10) / 10).replace('+', '');
  protected readonly totalLabelY = n((Y(0) + Y(topY)) / 2);
  protected readonly totalLabelT = `rotate(-90 14 ${n((Y(0) + Y(topY)) / 2)})`;
  protected readonly dimTotal = [
    `M 20 ${n(Y(0))} V ${n(Y(topY))}`,
    tick(20, Y(0)),
    tick(20, Y(topY)),
    `M 17 ${n(Y(topY))} H ${n(X(-DIMS.halo.r) - 3)}`,
  ].join(' ');

  protected readonly baseLabel = (2 * T.rBase).toFixed(2).replace('.', ',');
  protected readonly baseLabelY = n(GY + 17);
  protected readonly dimBase = [
    `M ${n(X(-T.rBase) - 4)} ${n(GY + 12)} H ${n(X(T.rBase) + 4)}`,
    tick(X(-T.rBase), GY + 12),
    tick(X(T.rBase), GY + 12),
  ].join(' ');

  /** Escala gráfica de 10 m en tramos de 2,5 m. */
  protected readonly scaleBarT = 'translate(173 345)';
  protected readonly scaleBar = [0, 1, 2, 3].map(i => ({
    x: n(i * 2.5 * S),
    w: n(2.5 * S),
    fill: i % 2 ? '#FFFFFF' : '#1C1B19',
  }));
  protected readonly scale5 = n(5 * S);
  protected readonly scale10 = n(10 * S);
}
