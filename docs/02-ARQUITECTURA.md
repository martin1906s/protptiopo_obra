# 02 · Arquitectura

Escrito para: quien programe o busque algo en el código.

## Estructura prevista
```
obra-app/
  docs/                      documentación (este folder)
  public/
  src/
    index.html
    styles.css               tokens y base visual
    main.ts / app/app.config.ts / app/app.routes.ts / app/app.ts
    app/
      core/
        models.ts            interfaces de datos (proyecto, trabajador, EPP, etc.)
        seed.ts              datos ficticios (ver 04-DATOS.md)
        store.ts             signals + acciones + propagación entre módulos
        storage.ts           persistencia localStorage
        session.ts           perfil activo
        access.ts            permisos por perfil (RN-14, CA-17)
        toast.ts             mensajes breves
      shared/
        brick.ts             Brick, BrickStack
        iso-scene.ts         IsoScene
        tabs.ts              pestañas tipo bloque
      shell/                 sidebar contraíble, cabecera, buscador global
      pages/                 una vista por archivo (ver 03-PANTALLAS.md)
  netlify.toml
  package.json
```

## Rutas
| Ruta | Vista |
|---|---|
| `/acceso` | Acceso por perfil |
| `/panorama` | Panorama gerencial |
| `/obras`, `/obras/:id` | Obras y ficha |
| `/personal` | Personal, asistencia, consolidado |
| `/epp` | Dotación de EPP |
| `/bodega` | Catálogo y movimientos |
| `/compras` | Requerimientos y compras |
| `/costos` | Costos por proyecto |
| `/compradores`, `/compradores/:id` | Expedientes |
| `/reportes` | Reportes, impresión, CSV, historial |
| `/ajustes` | Usuarios y permisos |

## Store
- Un único `signal` por colección (`proyectos`, `trabajadores`, `jornadas`, `epp`, `insumos`, `movimientos`, `solicitudes`, `compras`, `gastos`, `compradores`, `tramites`, `actividad`).
- Cada acción (`registrarJornada`, `registrarMovimiento`, `registrarAbono`, etc.) escribe en la colección correspondiente, añade un registro a `actividad` (RF-71) y guarda en localStorage.
- Las vistas leen **computed** derivados: avance de obra, saldo de inventario, costo por proyecto, saldo del comprador.

## Permisos
- Perfiles: Gerencia, Administración, Residente, Bodega, Gestión de personal, Cobros, Trabajador.
- `access.ts` define qué vistas y acciones ve cada perfil y a qué obras accede.
- Trabajador: solo marcación y su asistencia; nunca costos ni otras obras.

## Decisiones técnicas
- Sin backend. IDs generados con contador + prefijo (`OB-`, `TR-`, etc.).
- Fechas en ISO (`YYYY-MM-DD`). Montos en dólares, referenciales.
- Exportar CSV en cliente (Blob). Imprimir con CSS `@media print`.
