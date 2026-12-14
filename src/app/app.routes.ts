import { inject } from '@angular/core';
import { CanActivateFn, RedirectFunction, Router, Routes } from '@angular/router';
import { Session } from './core/session';
import { ScreenKey, SCREENS } from './core/access';

/** Guarda: exige perfil y, si la ruta lo declara, que el perfil vea la pantalla. */
const allow: CanActivateFn = route => {
  const session = inject(Session);
  const router = inject(Router);
  if (!session.profile()) return router.parseUrl('/acceso');
  const screen = route.data['screen'] as ScreenKey | undefined;
  return !screen || session.sees(screen) ? true : router.parseUrl('/sin-acceso');
};

/** Inicio según perfil: primera pantalla permitida (evita caer en /sin-acceso). */
const homeRoute: RedirectFunction = () => {
  const session = inject(Session);
  const first = SCREENS.find(s => s.key === session.profile()?.screens[0]);
  return first?.route ?? '/acceso';
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const page = (path: string, screen: ScreenKey, load: () => Promise<any>, title: string) => ({
  path,
  canActivate: [allow],
  data: { screen },
  loadComponent: load,
  title: `${title} · Obra`,
});

export const routes: Routes = [
  { path: 'acceso', loadComponent: () => import('./pages/access').then(m => m.AccessPage), title: 'Acceso · Obra' },
  {
    path: '',
    canActivate: [allow],
    loadComponent: () => import('./shell/shell').then(m => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: homeRoute },
      page('panorama', 'panorama', () => import('./pages/panorama').then(m => m.PanoramaPage), 'Panorama'),
      page('obras', 'obras', () => import('./pages/obras').then(m => m.ObrasPage), 'Obras'),
      page('obras/:id', 'obras', () => import('./pages/obra-detail').then(m => m.ObraDetailPage), 'Ficha de obra'),
      page('personal', 'personal', () => import('./pages/personal').then(m => m.PersonalPage), 'Personal'),
      page('epp', 'epp', () => import('./pages/epp').then(m => m.EppPage), 'EPP'),
      page('bodega', 'bodega', () => import('./pages/bodega').then(m => m.BodegaPage), 'Bodega'),
      page('compras', 'compras', () => import('./pages/compras').then(m => m.ComprasPage), 'Compras'),
      page('costos', 'costos', () => import('./pages/costos').then(m => m.CostosPage), 'Costos'),
      page('compradores', 'compradores', () => import('./pages/compradores').then(m => m.CompradoresPage), 'Compradores'),
      page('compradores/:id', 'compradores', () => import('./pages/comprador-detail').then(m => m.CompradorDetailPage), 'Expediente'),
      page('reportes', 'reportes', () => import('./pages/reportes').then(m => m.ReportesPage), 'Reportes'),
      page('ajustes', 'ajustes', () => import('./pages/ajustes').then(m => m.AjustesPage), 'Ajustes'),
      page('mi-jornada', 'mi-jornada', () => import('./pages/mi-jornada').then(m => m.MiJornadaPage), 'Mi jornada'),
      page('mi-obra', 'mi-obra', () => import('./pages/mi-obra').then(m => m.MiObraPage), 'Mi vivienda'),
      { path: 'sin-acceso', loadComponent: () => import('./pages/no-access').then(m => m.NoAccessPage), title: 'Sin acceso · Obra' },
    ],
  },
  { path: '**', redirectTo: homeRoute },
];
