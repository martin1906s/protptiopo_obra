# 00 · Plan del prototipo "Gestión integral de constructora"

Escrito para: quien retome el trabajo (tú u otro agente).

## Contexto
- Cliente: Mauricio Toapanta (constructora, Carapungo). Reunión con Clear Minds el 11-dic-2026.
- Entrega: prototipo navegable el **lunes 15:00**, para revisar y puntualizar cotización.
- Fuentes: `../contexto.txt` (transcripción) y `../Requerimientos_Prototipo_Gestion_Integral_Constructora_Mauricio.docx` (74 RF, 28 pantallas, F01–F10, RN-01..16, CA-01..20, datos ficticios).

## Qué se construye
- Prototipo web **funcional pero simulado**: todo el estado vive en el navegador (signals + localStorage). No hay backend.
- Diseño abstracto inspirado en bloques tipo Lego (rojo, azul, verde, amarillo sobre gris cálido claro).
- Pocas tarjetas; formas e ilustraciones SVG; textos mínimos y de uso para el cliente.
- Las integraciones (Drive, CRM, banco, GPS/foto, portal comprador) se muestran como flujos interactivos con la marca mínima "Simulado" (CA-20).

## Decisiones clave
- Stack: Angular 22 standalone + signals (mismo patrón que `Agencia Viajes/ruta-app`).
- Fuentes: Geist (interfaz) + Newsreader (titulares). Solo dos.
- Sin gradientes, sin violeta, sin sombras grandes. Animaciones solo `transform` y `opacity`.
- Máximo 2 columnas a 1280 px; sidebar contraíble; un solo scroll de página.
- Sin etiquetas técnicas: nada de RF/RN/CA, "demo", "prototipo" ni "P1/P2" en la interfaz.
- 11 vistas con pestañas (en lugar de 28 pantallas separadas), ver `03-PANTALLAS.md`.

## Fases
| Fase | Contenido | Entregable |
|---|---|---|
| F0 | Documentación | `docs/` completo |
| F1 | Andamiaje Angular, rutas, shell, sesión y perfiles | app compila |
| F2 | Sistema visual: tokens, `Brick`, `IsoScene`, tablas, pestañas | componentes base |
| F3 | Modelos, semilla y store con propagación entre módulos | `core/` completo |
| F4 | Acceso y Panorama | 2 vistas |
| F5 | Obras: cronograma, avance, parte diario, evidencias | vista Obras |
| F6 | Personal (asistencia, jornadas) y EPP | 2 vistas |
| F7 | Bodega, Compras, Costos | 3 vistas |
| F8 | Compradores: expediente, pagos, crédito, escritura | vista Compradores |
| F9 | Reportes (impresión y CSV), Ajustes, Historial, extensiones simuladas | vistas restantes |
| F10 | Responsive móvil, animaciones, pulido | revisión visual |
| F11 | Verificación (CA-01..20, capturas) y despliegue | build + enlace |

## Cómo retomar
0. Leer `05-AGENTES-Y-HERRAMIENTAS.md`: skills, herramientas MCP, reglas del usuario y criterio de fase terminada.
1. Leer `PROGRESO.md` y su "Siguiente paso".
2. Leer `02-ARQUITECTURA.md` para saber dónde está cada cosa.
3. Continuar la fase marcada como "en curso" sin rehacer lo "hecho".

## Verificación final
- `npm run build` sin errores.
- Capturas Playwright a 1280 y 390 px de las 11 vistas.
- Recorrido F01–F10 y criterios CA-01..CA-20 marcados en `PROGRESO.md`.
