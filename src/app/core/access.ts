/** Perfiles y permisos (RF-70, RN-14, CA-17). Ver docs/02-ARQUITECTURA.md. */

export type ScreenKey =
  | 'panorama' | 'obras' | 'personal' | 'epp' | 'bodega' | 'compras'
  | 'costos' | 'compradores' | 'reportes' | 'ajustes' | 'mi-jornada' | 'mi-obra';

export interface ScreenDef { key: ScreenKey; label: string; route: string; icon: string }

export const SCREENS: ScreenDef[] = [
  { key: 'panorama', label: 'Panorama', route: '/panorama', icon: 'grid' },
  { key: 'obras', label: 'Obras', route: '/obras', icon: 'building' },
  { key: 'personal', label: 'Personal', route: '/personal', icon: 'people' },
  { key: 'epp', label: 'EPP', route: '/epp', icon: 'shield' },
  { key: 'bodega', label: 'Bodega', route: '/bodega', icon: 'box' },
  { key: 'compras', label: 'Compras', route: '/compras', icon: 'cart' },
  { key: 'costos', label: 'Costos', route: '/costos', icon: 'chart' },
  { key: 'compradores', label: 'Compradores', route: '/compradores', icon: 'key' },
  { key: 'reportes', label: 'Reportes', route: '/reportes', icon: 'doc' },
  { key: 'ajustes', label: 'Ajustes', route: '/ajustes', icon: 'gear' },
  { key: 'mi-jornada', label: 'Mi jornada', route: '/mi-jornada', icon: 'clock' },
  { key: 'mi-obra', label: 'Mi vivienda', route: '/mi-obra', icon: 'home' },
];

export interface Profile {
  id: string;
  name: string;
  description: string;
  /** Color de bloque que identifica al perfil. */
  color: 'red' | 'blue' | 'green' | 'yellow';
  screens: ScreenKey[];
  /** Obras visibles: 'todas' o lista de ids de proyecto. */
  projects: 'todas' | string[];
  /** Puede ver importes económicos (costos, pagos, jornales). */
  money: boolean;
}

export const PROFILES: Profile[] = [
  {
    id: 'gerencia', name: 'Gerencia', description: 'Vista global de obras, costos y compradores', color: 'red',
    screens: ['panorama', 'obras', 'personal', 'epp', 'bodega', 'compras', 'costos', 'compradores', 'reportes', 'ajustes'],
    projects: 'todas', money: true,
  },
  {
    id: 'administracion', name: 'Administración de proyectos', description: 'Condiciones, documentos, compras y expedientes', color: 'blue',
    screens: ['panorama', 'obras', 'compras', 'costos', 'compradores', 'reportes'],
    projects: 'todas', money: true,
  },
  {
    id: 'residente', name: 'Residente de obra', description: 'Avance, parte diario y asistencia de su obra', color: 'green',
    screens: ['obras', 'personal', 'epp', 'bodega'],
    projects: ['PA'], money: false,
  },
  {
    id: 'bodega', name: 'Bodega y logística', description: 'Existencias, movimientos y entregas', color: 'yellow',
    screens: ['bodega', 'compras', 'epp'],
    projects: 'todas', money: false,
  },
  {
    id: 'personal', name: 'Gestión de personal', description: 'Jornadas, trabajadores y dotación de EPP', color: 'blue',
    screens: ['personal', 'epp', 'reportes'],
    projects: 'todas', money: true,
  },
  {
    id: 'cobros', name: 'Gestión de cobros', description: 'Calendario de pagos y documentos del comprador', color: 'green',
    screens: ['compradores', 'reportes'],
    projects: 'todas', money: true,
  },
  {
    id: 'trabajador', name: 'Trabajador', description: 'Marcación de llegada y su propia asistencia', color: 'red',
    screens: ['mi-jornada'],
    projects: ['PA'], money: false,
  },
  {
    id: 'cliente', name: 'Cliente comprador', description: 'Fotos de avance de su vivienda y estado de pagos', color: 'blue',
    screens: ['mi-obra'],
    projects: ['PA'], money: true,
  },
];

export const profileById = (id: string | null | undefined) => PROFILES.find(p => p.id === id);
