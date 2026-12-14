# 05 · Agentes, skills y herramientas

Escrito para: una IA que retome este proyecto sin contexto previo. Lee primero `PROGRESO.md`, luego este archivo.

## 1. Arranque obligatorio (en este orden)
1. Leer `PROGRESO.md` y ejecutar su "Siguiente paso".
2. Leer `02-ARQUITECTURA.md` (dónde va cada cosa) y `01-DISENO.md` (tokens y reglas visuales).
3. Cargar herramientas diferidas con **una sola** llamada a ToolSearch, por ejemplo:
   `select:mcp__claude-in-chrome__tabs_context_mcp,mcp__claude-in-chrome__navigate,mcp__claude-in-chrome__computer,mcp__claude-in-chrome__read_page,mcp__claude-in-chrome__tabs_create_mcp,mcp__claude-in-chrome__tabs_close_mcp`
   Añade en esa misma llamada las que necesites (`form_input`, `read_console_messages`, `gif_creator`, `javascript_tool`).
4. Responder y escribir en **español**. Mensajes a Telegram: muy cortos, texto plano (ver memoria del usuario).

## 2. Reglas del usuario que no se negocian
- **Diseño abstracto con bloques** (inspirado en la imagen de Lego): formas SVG, nada de fotos stock, nada de gradientes, violeta ni sombras grandes. Fuentes: solo Geist y Newsreader.
- **Pocas tarjetas**, sin textos técnicos ni meta ("demo", "prototipo", RF-xx, CA-xx, "P1/P2") en la interfaz.
- **Una sola barra de scroll** de página; sin contenedores con scroll anidado.
- Máximo 2 columnas a 1280 px. Animaciones solo con `transform` y `opacity`.
- **Documentar cada paso** en `docs/` y en `PROGRESO.md` antes de pasar al siguiente. Si se acaban los tokens, la próxima IA debe poder continuar solo con esos archivos.
- Datos 100 % ficticios. Las integraciones (Drive, CRM, banco, GPS/foto, portal) se muestran como simuladas con la marca "Simulado" (CA-20).
- No hacer commit ni push sin que el usuario lo pida. Si se hace commit, la línea final es `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.

## 3. Skills a usar, por tarea
Invocar con la herramienta **Skill** usando el nombre exacto. Si una skill entra en conflicto con las reglas de la sección 2, manda la sección 2.

| Tarea | Skill (nombre exacto) | Nota de uso |
|---|---|---|
| Construir interfaz (F2–F9) | `frontend-ui-engineering` | Accesibilidad, responsive, estados vacíos y de error |
| Criterio visual y pulido (F10) | `emil-design-eng` | Revisión de detalles de componentes |
| Animaciones de entrada de bloques | `animate` y luego `choreograph` | Solo `transform` y `opacity`; respetar `prefers-reduced-motion` |
| Animaciones de rendimiento | `animation-performance` | Mantener el movimiento dentro del presupuesto de frame |
| Arrastre de bloques en cronograma (si se hace) | `gestures` | Opcional; solo si aporta a la demo |
| Revisión de UI antes de cerrar F10 | `21st-ui-review` | Auditoría de consistencia y responsive |
| Accesibilidad | `accessibility-engineering` | WCAG 2.2 AA en formularios y tablas |
| Gráficos (avance, costos, jornadas) | `dataviz` | Paleta de la marca; no usar colores de bloque para series confusas |
| Probar casos límite | `break-ui` | Nombres largos, cero registros, montos grandes |
| Diseño de extremo a extremo | `design-taste-frontend` | **Solo su checklist anti-plantilla.** No usar sus fotos ni shaders; el diseño es de bloques |
| Plan de cambios | `spec-driven-development`, `planning-and-task-breakdown`, `incremental-implementation` | Cambios pequeños y verificables |
| Revisión de código | `code-review-and-quality`, `simplify` | Antes de declarar una fase terminada |
| Errores de compilación o de ejecución | `debugging-and-error-recovery` | Causa raíz antes de tocar código |
| Pruebas en navegador | `browser-testing-with-devtools` o herramientas `mcp__claude-in-chrome__*` | Ver sección 4 |
| Memoria del proyecto | `mem-search` | Buscar decisiones previas antes de repetir trabajo |
| Exportar reporte a Word o Excel (opcional) | `docx`, `xlsx` (`anthropic-skills:docx`, `anthropic-skills:xlsx`) | Solo si el usuario pide exportar fuera de la app |

Skills **no** recomendadas para este proyecto: `wowerpoint`, `design-widgets`, `write-swift`, `apple-design` (es de iOS), `mobile-native` (solo si se pide app nativa), cualquier skill de seguridad salvo que el usuario lo pida.

## 4. Herramientas (MCP y agentes)
- **Navegador**: `mcp__claude-in-chrome__*` para abrir `obra-app` en Chrome real y revisar capturas. Ante 2–3 fallos seguidos, detenerse y preguntar al usuario (regla del navegador). No disparar `alert`, `confirm` ni `prompt`.
- **Grabación**: `mcp__claude-in-chrome__gif_creator` para recorrer F01–F10. Capturar fotogramas antes y después de cada acción. Nombre sugerido: `recorrido_F01_F10.gif`.
- **Consola**: `mcp__claude-in-chrome__read_console_messages` con `pattern` para filtrar errores.
- **Publicar**: `mcp__claude-artifacts__*` solo cuando el usuario pida una URL privada para compartir. Llamar `guide` (intent `design`) antes del primer publish. No cambiar permisos de compartir.
- **Avisos**: `mcp__telegram__send_message` para avisos cortos cuando una tarea larga termina, falla o queda bloqueada. Empezar con referencia corta, por ejemplo "Obra-app F4:". Sin mensajes de "voy a".
- **Estado y pendientes**: `mcp__plugin_claude-mem_mcp-search__work_state_write` (list `obra-app`) para checklist y estado, en lugar de un to-do interno. Mantener `PROGRESO.md` igual de actualizado.
- **Subagentes**: `coder` para implementar una fase acotada cuando el usuario lo apruebe; `explore` para buscar en el código. No lanzar agentes sin pedido del usuario.
- **Búsqueda web**: `WebSearch` solo para dudas de API de Angular 22 o de fuentes; preferir la documentación ya instalada en `node_modules`.

## 5. Comandos del proyecto
- Instalar: `npm install` (dentro de `obra-app/`).
- Compilar: `npx ng build`. Debe quedar sin errores antes de marcar una fase como hecha.
- Desarrollo: `npx ng serve`.
- Capturas (F11): script Playwright a crear en `scripts/shots.mjs`, adaptado de `Agencia Viajes/ruta-app/scripts/shots.mjs`. Resoluciones: 1280×800 y 390×844.

## 6. Criterio de "fase terminada"
1. `npx ng build` sin errores.
2. Revisión visual en Chrome (capturas) contra la sección 2.
3. Criterios CA de la fase marcados en `PROGRESO.md` con evidencia (archivo, ruta o captura).
4. `PROGRESO.md` con "Siguiente paso" actualizado.
5. `work_state_write` actualizado.

## 7. Referencias internas
- Plan aprobado: `C:\Users\Martin Simbaña\.claude\plans\has-un-plan-para-enumerated-engelbart-of-77b8b50b-e8cd-4920-a527-5b8ba272c55d.md`
- Requisitos: `Operaciones de construccion/Requerimientos_Prototipo_Gestion_Integral_Constructora_Mauricio.docx`
- Transcripción de la reunión: `Operaciones de construccion/contexto.txt`
- Referencia de código y estilo: `Agencia Viajes/ruta-app/` (mismo patrón Angular)
