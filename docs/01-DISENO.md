# 01 · Diseño visual

Escrito para: quien implemente interfaz o revise el diseño.

## Referencia
Imagen de bloques tipo Lego apilados en isométrico, sobre fondo gris claro con luz suave. Traducción a la interfaz:
- Bloques rectangulares con tachuelas (studs) en SVG como motivo principal.
- Composiciones abstractas de bloques en login, Panorama y estados vacíos.
- Los colores de bloque se usan como **acentos y formas**, no como fondo de tarjetas.

## Paleta (tokens CSS en `src/styles.css`)
| Token | Valor | Uso |
|---|---|---|
| `--bg` | `#F3F1EC` | fondo de página (gris cálido) |
| `--surface` | `#FFFFFF` | paneles y tablas |
| `--ink` | `#1C1B19` | texto principal |
| `--ink-2` | `#6B6760` | texto secundario |
| `--line` | `#E4E0D8` | separadores |
| `--red` | `#D8332A` | bloque rojo, alertas |
| `--blue` | `#1F6FD1` | bloque azul, acción primaria |
| `--green` | `#2E9E4F` | bloque verde, estado "terminado/OK" |
| `--yellow` | `#F2B705` | bloque amarillo, "en curso"/atención |

## Tipografía
- Geist (400, 500, 600): interfaz, tablas, cifras.
- Newsreader (500): titulares de página y cifras grandes del Panorama.

## Componentes visuales
- `Brick` (`shared/brick.ts`): bloque SVG con studs; entradas `color`, `w`, `h`.
- `BrickStack`: apila bloques, usado para avance de obra (altura = % avance).
- `IsoScene`: composición isométrica decorativa (login, estados vacíos).
- Tablas limpias con filas de 44 px, sin bordes internos fuertes.
- Pestañas tipo "bloque" para cambiar de sección dentro de una vista.

## Reglas
- Máx. 2 columnas a 1280 px. En móvil, una columna.
- Sidebar contraíble (iconos + texto); en móvil, cajón.
- Sin gradientes, sin sombras mayores de `0 1px 2px rgba(0,0,0,.06)`.
- Animaciones: entrada de bloques con `transform` y `opacity`, 240–400 ms, `ease-out`. Respetar `prefers-reduced-motion`.
- Un solo scroll de página. Nada de contenedores con `overflow` anidados.
- Textos: frases cortas, en español, sin términos técnicos.
- Estados vacíos: ilustración de bloques + una frase + una acción.
