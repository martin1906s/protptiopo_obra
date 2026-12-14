import type * as THREE from 'three';
import { DIMS } from './panecillo-dims';

type Lib = typeof THREE;
type V3 = readonly number[];

export interface PanecilloMats {
  alu: THREE.Material;
  aluDark: THREE.Material;
  aluBright: THREE.Material;
  brick: THREE.Material;
  blue: THREE.Material;
  stone: THREE.Material;
  stoneTrim: THREE.Material;
  window: THREE.Material;
  teal: THREE.Material;
  iron: THREE.Material;
  grass: THREE.Material;
}

/** Generador pseudoaleatorio determinista para texturas consistentes entre recargas. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(
  lib: Lib,
  size: number,
  paint: (ctx: CanvasRenderingContext2D, s: number) => void,
  srgb = true,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) paint(ctx, size);
  const tex = new lib.CanvasTexture(c);
  tex.wrapS = lib.RepeatWrapping;
  tex.wrapT = lib.RepeatWrapping;
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = lib.SRGBColorSpace;
  return tex;
}

/** Planchas de aluminio remachadas (la estatua está hecha de ~7.400 piezas). */
function paintAluminumAlbedo(ctx: CanvasRenderingContext2D, s: number) {
  const rnd = mulberry32(1975);
  ctx.fillStyle = '#cdd4dc';
  ctx.fillRect(0, 0, s, s);
  const cols = 10;
  const rows = 14;
  const cw = s / cols;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const base = 204 + Math.floor((rnd() - 0.5) * 26);
      ctx.fillStyle = `rgb(${base},${base + 5},${base + 11})`;
      ctx.fillRect(x + 1.5, y + 1.5, cw - 3, rh - 3);
      ctx.fillStyle = `rgba(255,255,255,${0.04 + rnd() * 0.05})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, 2);
      ctx.fillStyle = `rgba(40,50,65,${0.06 + rnd() * 0.04})`;
      ctx.fillRect(x + 2, y + rh - 3.5, cw - 4, 2);
      ctx.fillStyle = 'rgba(72,82,94,0.45)';
      const pad = 6;
      for (const [rx, ry] of [
        [x + pad, y + pad],
        [x + cw - pad, y + pad],
        [x + pad, y + rh - pad],
        [x + cw - pad, y + rh - pad],
      ]) {
        ctx.beginPath();
        ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.strokeStyle = 'rgba(66,76,88,0.55)';
  ctx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(s, r * rh);
    ctx.stroke();
  }
}

function paintAluminumBump(ctx: CanvasRenderingContext2D, s: number) {
  const rnd = mulberry32(1976);
  ctx.fillStyle = '#c8c8c8';
  ctx.fillRect(0, 0, s, s);
  const cols = 10;
  const rows = 14;
  const cw = s / cols;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const v = 195 + Math.floor((rnd() - 0.5) * 30);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x + 2, y + 2, cw - 4, rh - 4);
      ctx.strokeStyle = '#383838';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 1, y + 1, cw - 2, rh - 2);
    }
  }
}

/** Globo terráqueo revestido en aparejo de ladrillo (planchas en hiladas trabadas). */
function paintBricks(ctx: CanvasRenderingContext2D, s: number, isBump = false) {
  const rnd = mulberry32(1534);
  ctx.fillStyle = isBump ? '#3a3a3a' : '#6f7780';
  ctx.fillRect(0, 0, s, s);
  const rows = 16;
  const cols = 8;
  const rh = s / rows;
  const cw = s / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 ? cw * 0.5 : 0;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      const v = isBump ? 200 + Math.floor(rnd() * 40) : 196 + Math.floor((rnd() - 0.5) * 30);
      ctx.fillStyle = isBump ? `rgb(${v},${v},${v})` : `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(x + 2.5, y + 2.5, cw - 5, rh - 5);
    }
  }
}

/** Sillares de piedra volcánica andesita de Quito. */
function paintStone(ctx: CanvasRenderingContext2D, s: number, isBump = false) {
  const rnd = mulberry32(2850);
  ctx.fillStyle = isBump ? '#505050' : '#7a7267';
  ctx.fillRect(0, 0, s, s);
  const rows = 14;
  const rh = s / rows;
  for (let r = 0; r < rows; r++) {
    const count = 4 + (r % 2);
    const cw = s / count;
    const offset = (r % 3) * (cw * 0.35);
    for (let c = -1; c <= count + 1; c++) {
      const x = c * cw - offset;
      const y = r * rh;
      const n = rnd();
      if (isBump) {
        const v = 165 + Math.floor(n * 65);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
      } else {
        const base = 138 + Math.floor(n * 42);
        const warm = Math.floor(rnd() * 14);
        ctx.fillStyle = `rgb(${base + warm},${base + Math.floor(warm * 0.6) - 4},${base - 14})`;
      }
      ctx.fillRect(x + 2.5, y + 2.5, cw - 5, rh - 5);
      for (let g = 0; g < 18; g++) {
        const gx = x + 3 + rnd() * (cw - 6);
        const gy = y + 3 + rnd() * (rh - 6);
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,250,240,0.08)' : 'rgba(30,26,22,0.12)';
        ctx.fillRect(gx, gy, 2.5, 2.5);
      }
    }
  }
}

/** Materiales PBR: aluminio remachado, globo de ladrillo, plato azul y piedra volcánica. */
export function createMaterials(lib: Lib): PanecilloMats {
  const aluMap = canvasTexture(lib, 512, paintAluminumAlbedo, true);
  const aluBump = canvasTexture(lib, 512, paintAluminumBump, false);
  aluMap.repeat.set(3, 4);
  aluBump.repeat.set(3, 4);

  const brickMap = canvasTexture(lib, 512, (ctx, s) => paintBricks(ctx, s, false), true);
  const brickBump = canvasTexture(lib, 512, (ctx, s) => paintBricks(ctx, s, true), false);
  brickMap.repeat.set(4, 2);
  brickBump.repeat.set(4, 2);

  const stoneMap = canvasTexture(lib, 512, (ctx, s) => paintStone(ctx, s, false), true);
  const stoneBump = canvasTexture(lib, 512, (ctx, s) => paintStone(ctx, s, true), false);
  stoneMap.repeat.set(2.2, 3.0);
  stoneBump.repeat.set(2.2, 3.0);

  return {
    alu: new lib.MeshStandardMaterial({
      color: 0xe6ecf2,
      map: aluMap,
      bumpMap: aluBump,
      bumpScale: 0.14,
      roughness: 0.42,
      metalness: 0.55,
    }),
    aluDark: new lib.MeshStandardMaterial({
      color: 0xc9d2dc,
      map: aluMap,
      bumpMap: aluBump,
      bumpScale: 0.18,
      roughness: 0.48,
      metalness: 0.55,
    }),
    aluBright: new lib.MeshStandardMaterial({
      color: 0xf4f7fa,
      roughness: 0.3,
      metalness: 0.7,
    }),
    brick: new lib.MeshStandardMaterial({
      color: 0xe8edf2,
      map: brickMap,
      bumpMap: brickBump,
      bumpScale: 0.3,
      roughness: 0.5,
      metalness: 0.6,
    }),
    blue: new lib.MeshStandardMaterial({
      color: 0x3f74b8,
      roughness: 0.42,
      metalness: 0.35,
    }),
    stone: new lib.MeshStandardMaterial({
      color: 0xd8d0c3,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.35,
      roughness: 0.92,
      metalness: 0.02,
    }),
    stoneTrim: new lib.MeshStandardMaterial({
      color: 0xc2b8a8,
      bumpMap: stoneBump,
      bumpScale: 0.18,
      roughness: 0.86,
      metalness: 0.04,
    }),
    window: new lib.MeshStandardMaterial({
      color: 0x1b222a,
      roughness: 0.18,
      metalness: 0.25,
    }),
    teal: new lib.MeshStandardMaterial({
      color: 0x3b7d72,
      roughness: 0.48,
      metalness: 0.3,
    }),
    iron: new lib.MeshStandardMaterial({
      color: 0x2c3035,
      roughness: 0.55,
      metalness: 0.72,
    }),
    grass: new lib.MeshStandardMaterial({
      color: 0x7f9a6e,
      roughness: 0.96,
      metalness: 0,
    }),
  };
}

/** Radio del manto a una altura local, interpolado del perfil de DIMS. */
function robeRadius(y: number): number {
  const p = DIMS.robe.profile;
  if (y <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    const [r0, y0] = p[i - 1];
    const [r1, y1] = p[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(0.0001, y1 - y0);
  }
  return p[p.length - 1][0];
}

/** Túnica y manto: superficie de revolución con pliegues verticales y busto. Silueta recta como en el original. */
function createRobeGeometry(lib: Lib): THREE.BufferGeometry {
  const uSegs = 64;
  const vSegs = 44;
  const p = DIMS.robe.profile;
  const maxH = p[p.length - 1][1];
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = v * maxH;
    const baseR = robeRadius(y);
    const foldAmp = (1 - 0.7 * Math.pow(v, 1.3)) * 0.2;
    const swayX = Math.sin(v * Math.PI) * 0.12;

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = u * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const folds = Math.sin(theta * 9 + v * 0.8) * 0.6 + Math.sin(theta * 15 - v * 1.6) * 0.25;
      const chest = Math.exp(-Math.pow((v - 0.8) / 0.07, 2)) * Math.max(0, sinT) * 0.45;
      const r = baseR + folds * foldAmp;
      const depth = DIMS.robe.depth * (1 - 0.12 * v);
      positions.push(cosT * r + swayX, y, sinT * (r * depth + chest));
      uvs.push(u * 2, v * 2.5);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new lib.BufferGeometry();
  geo.setAttribute('position', new lib.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new lib.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Manto exterior que cae por la espalda y los costados, desde los hombros hasta los pies. */
function createMantleGeometry(lib: Lib): THREE.BufferGeometry {
  const uSegs = 48;
  const vSegs = 40;
  const yTop = 16.0;
  const yBottom = 0.6;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const y = yBottom + v * (yTop - yBottom);
    const flare = 1 - v;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const theta = -0.1 * Math.PI + u * 1.2 * Math.PI;
      const wave = Math.sin(u * Math.PI * 6 + v * 2) * 0.16 * (0.4 + flare);
      const r = robeRadius(y) + 0.25 + flare * 0.35 + wave;
      positions.push(Math.cos(theta) * r, y, -Math.abs(Math.sin(theta)) * r * 0.7 - 0.2);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  const geo = new lib.BufferGeometry();
  geo.setAttribute('position', new lib.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Una pluma del ala, en el plano del ala: base sobre el hueso, ángulo y tamaño. */
export interface Feather {
  x: number;
  y: number;
  angle: number;
  length: number;
  width: number;
  /** 0 = remeras (atrás), 1 = coberteras (adelante). */
  layer: 0 | 1;
}

/** Curva del hueso del ala (borde de ataque), en el plano del ala. */
export const wingBone = (len: number, t: number): [number, number] => [len * t, -0.35 * Math.sin(Math.PI * t)];

/**
 * Plumas del ala: remeras largas abiertas en abanico (de perpendiculares al hueso en la raíz
 * a casi paralelas en la punta) y una capa de coberteras cortas encima.
 */
export function wingFeathers(len: number, width: number): Feather[] {
  const out: Feather[] = [];
  const primaries = 11;
  for (let i = 0; i < primaries; i++) {
    const t = 0.1 + (0.9 * i) / (primaries - 1);
    const [x, y] = wingBone(len, t);
    out.push({
      x,
      y,
      angle: (Math.PI / 2) * (1 - t) * 0.9 + 0.22,
      length: width * (0.7 + 0.55 * t),
      width: width * 0.3,
      layer: 0,
    });
  }
  const coverts = 7;
  for (let i = 0; i < coverts; i++) {
    const t = 0.04 + (0.62 * i) / (coverts - 1);
    const [x, y] = wingBone(len, t);
    out.push({ x, y, angle: (Math.PI / 2) * (1 - t) * 0.85 + 0.35, length: width * 0.55, width: width * 0.26, layer: 1 });
  }
  return out;
}

/** Contorno de una pluma: punta redondeada, más ancha hacia los dos tercios. */
export function featherOutline(length: number, width: number): [number, number][] {
  const top: [number, number][] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    top.push([length * s, (width / 2) * Math.sin(Math.PI * Math.pow(s, 1.4))]);
  }
  const bottom = top.slice(1, -1).reverse().map(([x, y]) => [x, -y] as [number, number]);
  return [...top, ...bottom];
}

/** Ala de plumas sueltas superpuestas sobre un hueso redondeado. */
function buildWing(lib: Lib, m: PanecilloMats, root: V3, tip: V3, width: number, parent: THREE.Object3D) {
  const g = new lib.Group();
  g.position.set(root[0], root[1], root[2]);
  const dx = tip[0] - root[0];
  const dy = tip[1] - root[1];
  const len = Math.hypot(dx, dy);
  g.rotation.z = Math.atan2(dy, dx);

  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const o = new lib.Mesh(geo, mat);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };

  const extrude = { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1 };
  wingFeathers(len, width).forEach((f, i) => {
    const s = new lib.Shape();
    featherOutline(f.length, f.width).forEach(([x, y], k) => (k ? s.lineTo(x, y) : s.moveTo(x, y)));
    const geo = new lib.ExtrudeGeometry(s, extrude);
    // Leve curvatura hacia atrás a lo largo de la pluma.
    const p = geo.attributes['position'];
    for (let k = 0; k < p.count; k++) {
      const u = p.getX(k) / f.length;
      p.setZ(k, p.getZ(k) - 0.35 * u * u);
    }
    geo.computeVertexNormals();
    const o = mesh(geo, f.layer ? m.aluBright : i % 2 ? m.alu : m.aluDark);
    o.position.set(f.x, f.y, f.layer ? 0.25 : -0.3 + i * 0.025);
    o.rotation.z = f.angle;
  });

  const edge = new lib.CatmullRomCurve3(
    Array.from({ length: 9 }, (_, i) => {
      const [x, y] = wingBone(len, i / 8);
      return new lib.Vector3(x, y, 0.15);
    }),
  );
  mesh(new lib.TubeGeometry(edge, 32, 0.28, 10, false), m.aluBright);

  parent.add(g);
}

/** Cabeza con rostro, cabello y velo. Modelada a radio 0,85 y escalada al radio de DIMS. */
function buildHead(lib: Lib, m: PanecilloMats, parent: THREE.Object3D) {
  const R0 = 0.85;
  const g = new lib.Group();
  g.position.set(0, DIMS.head.y, 0.1);
  g.scale.setScalar(DIMS.head.r / R0);
  g.rotation.x = 0.12;

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
    const o = new lib.Mesh(geo, mat);
    o.castShadow = true;
    o.receiveShadow = true;
    g.add(o);
    return o;
  };

  const headGeo = new lib.SphereGeometry(R0, 28, 20);
  const pos = headGeo.attributes['position'];
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const ny = y / R0;
    x *= 0.84 * (ny < 0 ? 1 + ny * 0.24 : 1 - ny * 0.06);
    y *= 1.12;
    z *= 0.92;
    if (z > 0.35 && Math.abs(x) < 0.16 && y > -0.25 && y < 0.28) {
      z += Math.exp(-Math.pow(x / 0.08, 2)) * Math.exp(-Math.pow((y + 0.02) / 0.18, 2)) * 0.18;
    }
    if (z > 0.3 && y > 0.16 && y < 0.34 && Math.abs(x) < 0.42) {
      z += 0.05 * Math.exp(-Math.pow((y - 0.24) / 0.06, 2));
    }
    pos.setXYZ(i, x, y, z);
  }
  headGeo.computeVertexNormals();
  add(headGeo, m.aluBright);

  for (const side of [-1, 1] as const) {
    const hair = new lib.CatmullRomCurve3([
      new lib.Vector3(side * 0.25, 0.72, 0.38),
      new lib.Vector3(side * 0.68, 0.36, 0.22),
      new lib.Vector3(side * 0.76, -0.22, -0.05),
      new lib.Vector3(side * 0.65, -0.95, -0.22),
    ]);
    add(new lib.TubeGeometry(hair, 12, 0.2, 6, false), m.aluDark);
  }

  // Velo abierto al frente que cae sobre los hombros.
  const vSegs = 28;
  const uSegs = 32;
  const vPos: number[] = [];
  const vIdx: number[] = [];
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    // Primer tercio: casquete que cubre la coronilla. Resto: tela que cae y se abre sobre los hombros.
    const cap = Math.min(1, v / 0.35);
    const theta = 0.12 + cap * (Math.PI / 2 - 0.12);
    const drop = Math.max(0, (v - 0.35) / 0.65);
    const ringR = R0 * 1.1 * Math.sin(theta) + Math.pow(drop, 1.4) * 0.55;
    const y = R0 * 1.18 * Math.cos(theta) - drop * 1.5;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const phi = Math.PI * 0.36 + u * Math.PI * 1.28;
      const fold = Math.sin(u * Math.PI * 7 + v * 1.8) * 0.06 * drop;
      vPos.push((ringR + fold) * Math.sin(phi), y, (ringR * 0.95 + fold) * Math.cos(phi) - 0.08);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      vIdx.push(a, c, b, b, c, d);
    }
  }
  const veilGeo = new lib.BufferGeometry();
  veilGeo.setAttribute('position', new lib.Float32BufferAttribute(vPos, 3));
  veilGeo.setIndex(vIdx);
  veilGeo.computeVertexNormals();
  const veilMat = (m.aluBright as THREE.MeshStandardMaterial).clone();
  veilMat.side = lib.DoubleSide;
  veilMat.metalness = 0.5;
  veilMat.roughness = 0.4;
  add(veilGeo, veilMat);

  parent.add(g);
}

/** Contorno de la luna creciente (puntas en y = 0, hacia arriba). */
export function crescentOutline(r: number, thick: number): { d: number; ri: number } {
  const a = r - thick;
  const d = (r * r - a * a) / (2 * a);
  return { d, ri: Math.hypot(r, d) };
}

/** Fuste con estrías verticales. */
function createFlutedColumn(lib: Lib): THREE.BufferGeometry {
  const T = DIMS.tower;
  const geo = new lib.CylinderGeometry(T.rTop, T.rBase, T.h, T.flutes * 6, 1);
  const pos = geo.attributes['position'];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = 1 - 0.085 * Math.pow(0.5 + 0.5 * Math.cos(Math.atan2(z, x) * T.flutes), 2);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Construye la Virgen del Panecillo completa. Base de la columna en y = 0. */
export function buildPanecillo(lib: Lib, m: PanecilloMats): THREE.Group {
  const group = new lib.Group();

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = group) => {
    const o = new lib.Mesh(geo, mat);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  };

  /** Segmento troncocónico entre dos puntos (mangas, antebrazos, dedos). */
  const limb = (a: V3, b: V3, r1: number, r2: number, mat: THREE.Material, parent: THREE.Object3D = group) => {
    const dir = new lib.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const o = add(new lib.CylinderGeometry(r2, r1, dir.length(), 14), mat, parent);
    o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    o.quaternion.setFromUnitVectors(new lib.Vector3(0, 1, 0), dir.normalize());
    return o;
  };

  // ── Colina y gradas ──────────────────────────────────────────────
  const hill = new lib.Mesh(new lib.SphereGeometry(28, 48, 12), m.grass);
  hill.scale.set(1, 0.085, 1);
  hill.position.y = -2.35;
  hill.receiveShadow = true;
  group.add(hill);

  const T = DIMS.tower;
  for (const [r, h, y] of [
    [T.rBase + 1.4, 0.5, 0.25],
    [T.rBase + 0.8, 0.5, 0.75],
  ]) {
    add(new lib.CylinderGeometry(r - 0.1, r, h, 48), m.stoneTrim).position.y = y;
  }

  // ── Columna estriada, collarín y plato azul ──────────────────────
  add(createFlutedColumn(lib), m.stone).position.y = T.h / 2;
  const capital = add(new lib.CylinderGeometry(T.rTop + 0.35, T.rTop, 0.45, 64), m.stoneTrim);
  capital.position.y = T.h - 0.2;

  const P = DIMS.plate;
  add(new lib.CylinderGeometry(P.r, P.r - 0.15, P.h, 72), m.blue).position.y = P.y + P.h / 2;

  // ── Globo de ladrillo ────────────────────────────────────────────
  const base = DIMS.figureBaseY;
  const G = DIMS.globe;
  const globeCY = base + G.centerY;
  add(new lib.SphereGeometry(G.r, 40, 24), m.brick).position.y = globeCY;

  // ── Figura (y = 0 en la planta de los pies) ──────────────────────
  const figure = new lib.Group();
  figure.position.y = base;
  group.add(figure);

  // Luna creciente con las puntas hacia arriba.
  const C = DIMS.crescent;
  const { d, ri } = crescentOutline(C.r, C.thick);
  const moon = new lib.Shape();
  moon.moveTo(-C.r, 0);
  moon.absarc(0, 0, C.r, Math.PI, Math.PI * 2, false);
  moon.absarc(0, d, ri, Math.atan2(-d, C.r), Math.atan2(-d, -C.r), true);
  const moonGeo = new lib.ExtrudeGeometry(moon, {
    depth: C.depth,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 3,
    curveSegments: 40,
  });
  moonGeo.translate(0, 0, -C.depth / 2);
  add(moonGeo, m.aluBright, figure).position.set(0, C.y, 0.9);

  // Serpiente enroscada sobre el globo y alrededor de los pies; la cabeza termina en la cadena.
  const S = DIMS.serpent;
  const chainEnd = DIMS.chain[DIMS.chain.length - 1];
  const aEnd = Math.atan2(chainEnd[2], chainEnd[0]);
  const sPts: THREE.Vector3[] = [];
  const N = 60;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const y = S.yFrom + (S.yTo - S.yFrom) * t;
    const dyG = base + y - globeCY;
    const onGlobe = Math.sqrt(Math.max(0, G.r * G.r - dyG * dyG)) + S.tube * 0.8;
    const rr = Math.max(onGlobe, S.r) + Math.sin(t * Math.PI * 7) * 0.12;
    const a = aEnd - (1 - t) * S.turns * Math.PI * 2;
    sPts.push(new lib.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
  }
  const sCurve = new lib.CatmullRomCurve3(sPts);
  const tubular = 110;
  const radial = 10;
  const sGeo = new lib.TubeGeometry(sCurve, tubular, S.tube, radial, false);
  const sPos = sGeo.attributes['position'];
  for (let i = 0; i < sPos.count; i++) {
    const t = Math.min(1, Math.floor(i / (radial + 1)) / tubular);
    const c = sCurve.getPoint(t);
    const k = 0.3 + Math.sin(Math.pow(t, 0.7) * Math.PI * 0.85) * 0.85;
    sPos.setXYZ(i, c.x + (sPos.getX(i) - c.x) * k, c.y + (sPos.getY(i) - c.y) * k, c.z + (sPos.getZ(i) - c.z) * k);
  }
  sGeo.computeVertexNormals();
  add(sGeo, m.aluDark, figure);

  const sHead = new lib.Group();
  sHead.position.copy(sPts[sPts.length - 1]);
  sHead.quaternion.setFromUnitVectors(new lib.Vector3(0, 0, 1), sCurve.getTangent(1));
  const jaw = add(new lib.ConeGeometry(S.tube * 1.1, S.tube * 3, 12), m.aluDark, sHead);
  jaw.rotation.x = Math.PI / 2;
  jaw.scale.set(1.1, 1, 0.65);
  jaw.position.z = S.tube * 1.2;
  figure.add(sHead);

  // Túnica, manto y cíngulo.
  add(createRobeGeometry(lib), m.alu, figure);
  const mantleMat = (m.aluDark as THREE.MeshStandardMaterial).clone();
  mantleMat.side = lib.DoubleSide;
  add(createMantleGeometry(lib), mantleMat, figure);
  const sash = add(new lib.TorusGeometry(robeRadius(12.4) + 0.05, 0.2, 12, 48), m.aluBright, figure);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1, DIMS.robe.depth, 1);
  sash.position.y = 12.4;

  // Cuello y cabeza.
  const Nk = DIMS.neck;
  add(new lib.CylinderGeometry(Nk.r, Nk.r * 1.3, Nk.h, 24), m.aluBright, figure).position.set(0, Nk.y + Nk.h / 2, 0.1);
  buildHead(lib, m, figure);

  // Corona de 12 estrellas: aro vertical detrás de la cabeza.
  const H = DIMS.halo;
  const halo = new lib.Group();
  halo.position.set(0, H.y, -0.5);
  add(new lib.TorusGeometry(H.r, 0.07, 6, 64), m.aluBright, halo);
  add(new lib.TorusGeometry(H.r * 0.86, 0.045, 6, 64), m.aluBright, halo);
  const star = new lib.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const rad = i % 2 ? H.starSize * 0.42 : H.starSize;
    if (i === 0) star.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else star.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  const starGeo = new lib.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 });
  for (let i = 0; i < H.stars; i++) {
    const a = (i / H.stars) * Math.PI * 2 + Math.PI / 2;
    add(starGeo, m.aluBright, halo).position.set(Math.cos(a) * H.r, Math.sin(a) * H.r, 0);
  }
  figure.add(halo);

  // Brazo levantado: manga ancha hasta el codo bajo y mano abierta a la altura de la cabeza.
  const A = DIMS.armUp;
  const along = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /** Manga acampanada sobre el antebrazo; asoma la muñeca hasta la mano. */
  const sleeve = (elbow: V3, hand: V3, cuffAt: number) => {
    const cuffPt = along(elbow, hand, cuffAt);
    add(new lib.SphereGeometry(0.82, 20, 14), m.alu, figure).position.set(elbow[0], elbow[1], elbow[2]);
    limb(elbow, cuffPt, 0.8, 1.05, mantleMat, figure);
    limb(cuffPt, hand, 0.34, 0.3, m.aluBright, figure);
  };
  limb(A.shoulder, A.elbow, 0.95, 0.8, m.alu, figure);
  sleeve(A.elbow, A.hand, 0.55);
  const k = 2.0;
  const palm = add(new lib.SphereGeometry(0.28 * k, 20, 14), m.aluBright, figure);
  palm.scale.set(0.95, 1.15, 0.55);
  palm.position.set(A.hand[0], A.hand[1] + 0.3, A.hand[2]);
  const hy = A.hand[1] + 0.3;
  for (const [dx, lenF] of [
    [-0.17, 0.52],
    [-0.06, 0.64],
    [0.06, 0.62],
    [0.17, 0.48],
  ]) {
    const x0 = A.hand[0] + dx * k;
    limb([x0, hy + 0.2 * k, A.hand[2]], [x0 + dx * 0.3, hy + (0.2 + lenF) * k, A.hand[2] + 0.1], 0.065 * k, 0.045 * k, m.aluBright, figure);
  }
  limb([A.hand[0] + 0.22 * k, hy, A.hand[2]], [A.hand[0] + 0.48 * k, hy + 0.3 * k, A.hand[2] + 0.15], 0.07 * k, 0.05 * k, m.aluBright, figure);

  // Brazo cruzado sobre el cuerpo sosteniendo la cadena.
  const X = DIMS.armCross;
  limb(X.shoulder, X.elbow, 0.95, 0.82, m.alu, figure);
  sleeve(X.elbow, X.hand, 0.6);
  const fist = add(new lib.SphereGeometry(0.55, 20, 14), m.aluBright, figure);
  fist.scale.set(1.05, 0.9, 0.7);
  fist.position.set(X.hand[0], X.hand[1], X.hand[2]);

  // Cadena de eslabones desde las manos hasta la serpiente.
  const chain = new lib.CatmullRomCurve3(DIMS.chain.map(([x, y, z]) => new lib.Vector3(x, y, z)));
  const linkGeo = new lib.TorusGeometry(0.2, 0.06, 5, 10);
  const up = new lib.Vector3(0, 1, 0);
  const links = 42;
  for (let i = 0; i < links; i++) {
    const t = i / (links - 1);
    const link = add(linkGeo, m.iron, figure);
    link.position.copy(chain.getPoint(t));
    link.scale.set(0.72, 1.28, 0.72);
    link.quaternion.setFromUnitVectors(up, chain.getTangent(t));
    if (i % 2) link.rotateY(Math.PI / 2);
  }

  // Alas: la derecha cuelga casi vertical; la izquierda, corta, se abre hacia arriba.
  buildWing(lib, m, DIMS.wingR.root, DIMS.wingR.tip, DIMS.wingR.width, figure);
  buildWing(lib, m, DIMS.wingL.root, DIMS.wingL.tip, DIMS.wingL.width, figure);

  return group;
}
