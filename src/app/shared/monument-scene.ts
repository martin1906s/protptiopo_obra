import { Component, DestroyRef, ElementRef, afterNextRender, inject, viewChild } from '@angular/core';
import type * as T3 from 'three';
import { buildPanecillo, createMaterials } from './panecillo-model';

/** Silueta de la ciudad: bloques deterministas a lo largo del horizonte. */
const CITY = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const blocks: { x: number; y: number; w: number; h: number }[] = [];
  for (let x = 0; x < 1600; ) {
    const w = 16 + Math.floor(rnd() * 30);
    const h = 10 + Math.floor(rnd() * (rnd() > 0.85 ? 70 : 34));
    blocks.push({ x, y: 800 - h, w: w - 3, h });
    x += w;
  }
  return blocks;
})();

/**
 * Fondo fijo de la pantalla de acceso: paisaje andino de Quito (SVG plano) y,
 * encima, la Virgen del Panecillo en 3D (three.js cargado con import() dinámico).
 * Ajusta la calidad al dispositivo y baja la resolución si los cuadros se atrasan.
 * Respeta prefers-reduced-motion (una sola imagen, sin bucle).
 */
@Component({
  selector: 'app-monument-scene',
  template: `
    <svg class="bg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx="1210" cy="300" r="64" fill="#F1E6D3" />
      <path fill="#E2E5E3" d="M0 800V612L140 588L260 560L360 576L470 516L560 532L650 474L722 452L792 478L884 520L990 540L1120 560L1290 410L1460 560L1600 584V800Z" />
      <path fill="#F7F7F4" d="M1252 445L1290 410L1328 445L1312 451L1300 442L1286 454L1268 446Z" />
      <path fill="#D6DCD8" d="M0 800V690C160 660 300 682 420 652C560 618 700 662 840 642C980 622 1120 662 1260 642C1400 626 1500 652 1600 642V800Z" />
      <g fill="#CBD2CD">
        @for (b of city; track $index) {
          <rect [attr.x]="b.x" [attr.y]="b.y" [attr.width]="b.w" [attr.height]="b.h" />
        }
      </g>
      <rect y="800" width="1600" height="200" fill="#DDE6D5" />
    </svg>
    <canvas #canvas aria-hidden="true"></canvas>
  `,
  styles: `
    :host { position: fixed; inset: 0; z-index: 0; pointer-events: none; display: block; }
    .bg, canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  `,
})
export class MonumentScene {
  protected readonly city = CITY;
  private canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      void this.start();
    });
  }

  private async start() {
    const canvas = this.canvasRef().nativeElement;
    const [THREE, { RoomEnvironment }, { mergeGeometries }] = await Promise.all([
      import('three'),
      import('three/examples/jsm/environments/RoomEnvironment.js'),
      import('three/examples/jsm/utils/BufferGeometryUtils.js'),
    ]);

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd =
      window.matchMedia('(pointer: coarse)').matches ||
      (navigator.hardwareConcurrency ?? 8) <= 4 ||
      (nav.deviceMemory ?? 8) <= 4;

    let renderer: T3.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowEnd, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return; // Sin WebGL la página sigue funcionando con el paisaje de fondo.
    }
    const maxDpr = Math.min(window.devicePixelRatio, lowEnd ? 1.25 : 1.75);
    let dpr = maxDpr;
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

    // Cielo de Quito, sol cálido y luz de contorno fría. Sin mapas de sombra: la sombra de contacto es fija.
    scene.add(new THREE.HemisphereLight(0xd9e8fb, 0xc9beae, 0.75));
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    sun.position.set(32, 58, 44);
    scene.add(sun);
    const rim = new THREE.DirectionalLight(0xc2dcff, 1.15);
    rim.position.set(-36, 34, -38);
    scene.add(rim);

    const mats = createMaterials(THREE);
    const monument = mergeByMaterial(THREE, mergeGeometries, buildPanecillo(THREE, mats));
    monument.add(contactShadow(THREE));
    const root = new THREE.Group();
    root.add(monument);
    scene.add(root);

    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;

    const layoutCamera = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const narrow = camera.aspect < 1;
      camera.position.set(0, narrow ? 25 : 23, narrow ? 160 : 108);
      camera.lookAt(0, narrow ? 21 : 22, 0);
      camera.updateProjectionMatrix();
      root.position.x = narrow ? 0 : -7;
      root.position.y = narrow ? -2 : -1;
    };
    layoutCamera();

    const onPointer = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('resize', layoutCamera);

    // Bajar resolución si el promedio de cuadros pasa de ~22 ms; en equipos modestos se dibuja a 30 cps.
    const minInterval = lowEnd ? 1000 / 31 : 0;
    let last = 0;
    let acc = 0;
    let count = 0;
    const adapt = (dt: number) => {
      if (dt <= 0 || dt > 250) return;
      acc += dt;
      if (++count < 45) return;
      const avg = acc / count;
      acc = 0;
      count = 0;
      const budget = lowEnd ? 40 : 22;
      if (avg > budget && dpr > 0.75) {
        dpr = Math.max(0.75, dpr - 0.25);
        renderer.setPixelRatio(dpr);
        layoutCamera();
      }
    };

    const start = performance.now();
    let raf = 0;
    const frame = (now: number) => {
      if (!reduce) raf = requestAnimationFrame(frame);
      if (now - last < minInterval) return;
      adapt(now - last);
      last = now;

      const t = (now - start) / 1000;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      const p = Math.min(1, t / 1.8);
      monument.position.y = -6 * Math.pow(1 - p, 3);
      monument.rotation.y = Math.sin(t * 0.14) * 0.35 + px * 0.2;
      monument.rotation.x = py * 0.03;
      renderer.render(scene, camera);
    };

    if (reduce) {
      frame(performance.now() + 2000);
    } else {
      raf = requestAnimationFrame(frame);
    }

    this.destroyRef.onDestroy(() => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('resize', layoutCamera);
      scene.traverse(obj => {
        const mesh = obj as T3.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material && !Array.isArray(mesh.material)) mesh.material.dispose();
      });
      Object.values(mats).forEach(mat => mat.dispose());
      envTex.dispose();
      renderer.dispose();
    });
  }
}

/**
 * Une todas las piezas que comparten material en una sola malla (de ~300 a ~12 dibujos por cuadro).
 * Las transformaciones se hornean en los vértices; el grupo resultante gira como una unidad.
 */
function mergeByMaterial(
  lib: typeof T3,
  merge: (g: T3.BufferGeometry[]) => T3.BufferGeometry | null,
  source: T3.Group,
): T3.Group {
  source.updateMatrixWorld(true);
  const buckets = new Map<T3.Material, T3.BufferGeometry[]>();
  source.traverse(obj => {
    const mesh = obj as T3.Mesh;
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    let g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    if (g.index) g = g.toNonIndexed();
    if (!g.attributes['normal']) g.computeVertexNormals();
    if (!g.attributes['uv']) g.setAttribute('uv', new lib.Float32BufferAttribute(new Float32Array(g.attributes['position'].count * 2), 2));
    for (const name of Object.keys(g.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    }
    g.morphAttributes = {};
    const list = buckets.get(mesh.material) ?? [];
    list.push(g);
    buckets.set(mesh.material, list);
  });

  const out = new lib.Group();
  buckets.forEach((geos, mat) => {
    const merged = merge(geos);
    geos.forEach(g => g.dispose());
    if (merged) out.add(new lib.Mesh(merged, mat));
  });
  source.traverse(obj => (obj as T3.Mesh).geometry?.dispose());
  return out;
}

/** Sombra de contacto fija bajo la columna (textura radial), en lugar de un mapa de sombras por cuadro. */
function contactShadow(lib: typeof T3): T3.Mesh {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
    g.addColorStop(0, 'rgba(40,44,38,0.45)');
    g.addColorStop(0.5, 'rgba(40,44,38,0.18)');
    g.addColorStop(1, 'rgba(40,44,38,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new lib.CanvasTexture(c);
  const mesh = new lib.Mesh(
    new lib.PlaneGeometry(26, 26),
    new lib.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.06;
  mesh.renderOrder = 1;
  return mesh;
}
