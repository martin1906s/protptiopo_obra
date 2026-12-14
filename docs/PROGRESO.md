# PROGRESO · Prototipo gestión constructora

Última actualización: F2 a F10 implementadas y verificadas con `ng build`.

**Antes de continuar:** leer `05-AGENTES-Y-HERRAMIENTAS.md` (skills, herramientas MCP, reglas y criterio de fase terminada).

**Siguiente paso:** F11 (capturas en navegador a 1280×800 y 390×844 y despliegue en Netlify si el usuario lo solicita).

## Estado por fase
| Fase | Estado | Archivos clave | Notas |
|---|---|---|---|
| F0 Documentación | hecho | `docs/*.md` | 00 a 05 y este archivo |
| F1 Andamiaje | hecho | `package.json`, `angular.json`, `app.routes.ts`, `core/access.ts`, `core/session.ts`, `shell/`, `pages/access.*` | Base Angular 22 + 7 perfiles |
| F2 Sistema visual | hecho | `styles.css`, `shared/brick.ts`, `shared/iso-scene.ts`, `shared/tabs.ts`, `core/toast.ts` | Bloques SVG, pestañas, tablas 46 px, sin gradientes ni violeta |
| F3 Modelo, semilla, store | hecho | `core/models.ts`, `core/storage.ts`, `core/seed.ts`, `core/store.ts` | 2 obras, 4 unidades, 12 trabajadores, 12 insumos, 3 compradores, propagación completa |
| F4 Acceso y Panorama | hecho | `pages/access.*`, `pages/panorama.ts` | Escena isométrica, cinta de indicadores, avance físico separado de costos |
| F5 Obras | hecho | `pages/obras.ts`, `pages/obra-detail.ts` | Apertura de obra, cronograma, tareas, avance por bloques, parte diario, evidencias Drive simulado |
| F6 Personal y EPP | hecho | `pages/personal.ts`, `pages/mi-jornada.ts`, `pages/epp.ts` | Asistencia, consolidado, marcación móvil simulada, perfil Trabajador, entregas EPP permanentes |
| F7 Bodega, Compras, Costos | hecho | `pages/bodega.ts`, `pages/compras.ts`, `pages/costos.ts` | Stock cuadrado, flujo de solicitudes, presupuesto vs. ejecutado, oficina separada |
| F8 Compradores | hecho | `pages/compradores.ts`, `pages/comprador-detail.ts` | Condiciones, cambios fechados, pagos registrado/verificado, crédito/escritura/desembolso separados, portal simulado |
| F9 Reportes y Ajustes | hecho | `pages/reportes.ts`, `pages/ajustes.ts` | Impresión `@media print`, exportación CSV, historial, usuarios, permisos y enlaces simulados |
| F10 Responsive y pulido | hecho | `shell/shell.*`, `styles.css` | Iconos SVG en sidebar contraíble, cajón móvil, un solo scroll |
| F11 Verificación y despliegue | en curso | `netlify.toml`, `dist/obra-app` | Build limpio OK; listo para servir y revisar en navegador |

## Criterios de aceptación (CA)
| Código | Estado | Evidencia |
|---|---|---|
| CA-01 | hecho | `pages/panorama.ts` → `/obras/:id` (`pages/obra-detail.ts`, pestaña Cronograma) |
| CA-02 | hecho | `pages/obra-detail.ts` agrupa responsables, tareas, evidencias y avance |
| CA-03 | hecho | `Store.addDailyReport` actualiza avance de etapa activa y agrega parte diario |
| CA-04 | hecho | `pages/panorama.ts`, `pages/obra-detail.ts`, `pages/costos.ts` separan avance físico y costos |
| CA-05 | hecho | `pages/personal.ts` filtra obras según perfil y registra jornadas por obra |
| CA-06 | hecho | `pages/personal.ts` (pestaña Consolidado) calcula jornadas, horas, ausencias y total ilustrativo |
| CA-07 | hecho | `pages/epp.ts` registra entregas con historial permanente sin eliminación |
| CA-08 | hecho | `Store.stockBySupply` calcula entradas − consumos ± ajustes aprobados |
| CA-09 | hecho | `pages/compras.ts` recorre Solicitada → Aprobada → En compra → Recibida |
| CA-10 | hecho | `Store.projectCosts` suma compras recibidas, consumos, jornadas y gastos directos |
| CA-11 | hecho | `pages/costos.ts` muestra presupuesto vs. ejecutado por categoría y oficina separada |
| CA-12 | hecho | `pages/compradores.ts` y `pages/comprador-detail.ts` manejan expedientes independientes |
| CA-13 | hecho | `Store.addContractChange` conserva precio inicial y añade modificaciones fechadas |
| CA-14 | hecho | `Store.buyerTotals` y `pages/comprador-detail.ts` distinguen Registrado vs. Verificado y saldo |
| CA-15 | hecho | Pestaña Crédito y escritura separa calificación bancaria, escritura y desembolso |
| CA-16 | hecho | `pages/compradores.ts` inicia expedientes desde reserva con marca CRM · Simulado |
| CA-17 | hecho | `core/access.ts`, `app.routes.ts` y `Store.visibleProjects` limitan pantallas, obras e importes |
| CA-18 | hecho | `pages/reportes.ts` imprime con `@media print` y exporta CSV en cliente |
| CA-19 | hecho | `shell/shell.css` y `styles.css` adaptan grillas a 1 columna y cajón móvil (≤860 px) |
| CA-20 | hecho | Etiqueta `.sim-badge` ("Simulado") en Drive, CRM, Banco, GPS/cámara y Portal comprador |

## Bitácora
- F0–F1: documentación y andamiaje Angular 22.
- F2–F10: sistema visual de bloques SVG, store con propagación completa, 11 vistas operativas, sidebar con iconos SVG y diseño responsive.

## Ronda de mejoras (login, espacios, navegación)
- Login rediseñado con bloques (access.*). Espaciado unificado a escala 4/8/12/16/24/32 y .page fluido (styles.css, shell.css).
- Corregido: inicio y ruta desconocida llevan a la primera pantalla del perfil (app.routes.ts homeRoute).
- Corregido: botones Bodega y EPP de alertas del Panorama solo si el perfil los ve.
- Pendiente opcional: obra-detail y comprador-detail leen paramMap como snapshot (usar input()); no-access "Cambiar perfil" no cierra sesión.
- Build OK.

## Rediseño plano (ronda 3)
- Estilo plano: sin bordes ni sombras en paneles, botones y campos; separadores solo donde hacen falta.
- Bloques y escena de acceso en color sólido sobre trama tipo plano (shared/brick.ts, shared/iso-scene.ts).
- Verificado en Chrome: /#/acceso y /#/panorama.

## Virgen del Panecillo — proporciones del dibujo de referencia (11-dic-2026)
- `shared/panecillo-dims.ts`: medidas tomadas del dibujo frontal del cliente (≈0,097 m/px, total ≈45 m): columna estriada (16 estrías), plato azul, globo de ladrillo, luna creciente, serpiente, manto recto, cabeza y corona de 12 estrellas más grandes, brazo levantado con codo bajo, brazo cruzado con cadena, ala derecha colgante y ala izquierda corta hacia arriba.
- `shared/panecillo-model.ts`: geometría rehecha con esas claves; materiales PBR (aluminio, ladrillo, azul, piedra). Exporta `wingOutline` y `crescentOutline`, que también usa el plano.
- `shared/blueprint.ts`: alzado SVG con las mismas medidas y contornos (cotas ≈45 m, 13 m, 8,6 m).
- `shared/monument-scene.ts`: cámara alejada para que se vea la corona completa.
- Verificado: `tsc --noEmit` sin errores; vista en http://localhost:4290/#/acceso.
- Siguiente paso posible: si el cliente entrega un .glb (ver docs/06), reemplazar `buildPanecillo` por la carga del modelo.

### Ronda de detalle por partes (11-dic-2026)
- Alas: plumas sueltas superpuestas (11 remeras en abanico + 7 coberteras) sobre hueso redondeado. `wingFeathers`, `featherOutline` y `wingBone` se exportan desde `panecillo-model.ts` y el plano dibuja las mismas plumas.
- Velo: casquete cerrado sobre la coronilla que cae y se abre sobre los hombros, abierto al frente (antes parecía una caja).
- Brazos: mangas acampanadas, codo redondeado, muñeca visible y manos más grandes.
- Materiales menos metálicos para quitar las franjas oscuras del manto; estrías de la columna más marcadas.
- Verificado con `tsc --noEmit` y en http://localhost:4290/#/acceso.

### Plano técnico, rendimiento 3D y fondo andino (11-dic-2026)
- `shared/blueprint.ts`: alzado con marco, cajetín (título, lugar, material), escala gráfica de 10 m, eje de simetría, terreno rayado, cotas de nivel (±0,00 / +13,00 / +20,10 / +44,90), cota total y ancho de base con marcas a 45°, pliegues del manto. Cotas en azul, dibujo en tinta.
- `shared/monument-scene.ts`:
  - Calidad por dispositivo (táctil, ≤4 núcleos o ≤4 GB → sin antialias, máx. 1,25x de resolución, 30 cps).
  - Resolución adaptable: baja 0,25x si el promedio de cuadro supera el presupuesto (22 ms; 40 ms en equipos modestos).
  - `mergeByMaterial`: une todas las piezas por material (de ~300 a ~12 dibujos por cuadro).
  - Sin mapas de sombra: sombra de contacto fija (textura radial).
  - Fondo SVG plano: cordillera con Pichincha y Cotopaxi nevado, sol, silueta de la ciudad y suelo.
- `shared/panecillo-model.ts`: MeshStandardMaterial (sin clearcoat), menos segmentos en colina, manto, columna, serpiente, globo, corona, cadena y plumas.
- Medido en Chrome de escritorio: 59 cps, sin errores en consola; `tsc --noEmit` sin errores.
