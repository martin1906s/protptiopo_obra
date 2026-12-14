# 06 · Especificación del modelo 3D: Virgen del Panecillo

Escrito para: un modelador 3D que haga el modelo de la estatua para la pantalla de acceso de obra-app.

## Objetivo
Modelo 3D de la Virgen del Panecillo (Quito) fiel a la estatua real, para usarlo como fondo 3D en la web. Debe verse realista desde lejos y de cerca.

## Referencias
- Fotos del proyecto (entregadas por el cliente): vista frontal completa, vista de la cabeza con la corona de estrellas, vista posterior al atardecer, vista lateral y vista de la base con la torre. Usar las mismas para proporciones y detalles.
- Cifras de fuentes públicas:
  - Altura total ≈ 41 m incluyendo base (según [Wikipedia](https://en.wikipedia.org/wiki/Virgin_of_El_Panecillo)). Otras fuentes dan 30 m o 45 m; verificar con medidas oficiales si es posible.
  - Material: piezas de aluminio y magnesio, 7.400 piezas numeradas (según [El Comercio](https://www.elcomercio.com/actualidad/ecuador/quien-creo-virgen-del-panecillo/)).
  - Diseño: Agustín de la Herrán Matorras. Terminada el 28 de marzo de 1975.
  - Base de cuatro niveles en piedra volcánica.

## Lo que la estatua tiene (según las fotos)
- Mujer alada de pie, con manto largo y paneles rectangulares de aluminio visibles en el manto.
- Corona de 12 estrellas alrededor de la cabeza, en forma de halo.
- Brazo derecho levantado con la mano abierta; brazo izquierdo cruzado sobre el pecho.
- Cadena que baja desde las manos hasta la serpiente bajo sus pies.
- Serpiente enroscada sobre la cúpula metálica.
- Cúpula metálica sobre una torre octogonal de piedra, con dos niveles de ventanas y un anillo de remate verde azulado.
- Colina de hierba sobre la que se asienta todo el conjunto.

## Medidas de trabajo (estimadas desde fotos; confirmar si hay medidas oficiales)
Ver `shared/panecillo-dims.ts` en el proyecto: ahí están todas las cifras que usa el modelo actual. Cualquier cifra oficial que se consiga reemplaza a la de ese archivo.

## Entregable
- Formato: glTF binario (`.glb`).
- Unidades: metros reales; origen (0,0,0) en el centro de la base de la torre, a nivel del suelo.
- Eje vertical: Y arriba.
- Escala: altura total ≈ 41 m.
- Peso del archivo: máximo 15 MB (para carga web). Usar texturas de hasta 2048 px, o 1024 px si hace falta reducir.
- Materiales PBR: aluminio (metálico, rugosidad media), piedra (no metálica, rugosa), hierba (no metálica).
- Sin luces ni cámara dentro del archivo; la escena las pone la aplicación.

## Criterio de aceptación
1. Silueta frontal igual a la foto frontal, con error menor al 5 % en altura y anchura.
2. Corona de 12 estrellas, brazo levantado con la mano abierta, brazo cruzado con cadena y serpiente visible.
3. Torre octogonal con dos niveles de ventanas y anillo de remate.
4. Carga en el navegador en menos de 3 s en conexión normal.

## Integración
Entregar el `.glb` en `obra-app/public/models/panecillo.glb`. Avisar al equipo y se reemplaza el modelo procedural en `shared/monument-scene.ts`.

## Estado actual
El modelo procedural del proyecto (`shared/panecillo-model.ts`) es provisional. Se conserva como respaldo si el `.glb` no carga.
