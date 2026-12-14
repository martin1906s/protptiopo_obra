# 04 · Datos ficticios y propagación

Escrito para: quien cargue la semilla o verifique coherencia entre vistas.

## Semilla (según §10 del Word)
- 2 proyectos: **A** (avance con pequeño atraso, costos y evidencias consistentes) y **B** (iniciado, con inventario asignado y presupuesto sin ejecución total).
- 4 unidades de vivienda (2 por proyecto).
- 12 trabajadores, una cuadrilla por frente. Nombres ficticios.
- Al menos 12 insumos, 8 movimientos de inventario.
- 6 jornadas; en una, 8 trabajadores y una ausencia.
- EPP: un trabajador con botas y casco entregados; otro con renovación pendiente.
- 4 gastos. 3 compradores:
  - **Comprador A**: reserva, promesa, 2 abonos, crédito en revisión.
  - **Comprador B**: crédito calificado en demo, escritura pendiente, documentos incompletos.
  - **Comprador C**: reserva, sin abonos (para estado vacío).
- 2 trámites bancarios en estados distintos.
- Ubicación: Carapungo.

## Propagación entre módulos (tabla §14 del Word)
| Evento | Efecto |
|---|---|
| Nueva obra | Aparece en Obras, Cronograma, Panorama y filtros de Reportes |
| Jornada confirmada | Actualiza consolidado del trabajador y costo de mano de obra de la obra |
| Consumo de material | Baja saldo en Bodega y sube consumo del proyecto |
| Entrega de EPP | Aparece en ficha del trabajador e historial de dotación |
| Compra aprobada | Aparece en Compras; al ejecutarse suma a Costos |
| Abono de comprador | Se registra en Pagos y cambia saldo |
| Cambio contractual | Conserva el original y agrega una modificación fechada |
| Trámite bancario | Cambia estado documental; nunca aprueba automáticamente |

## Reglas que el código debe respetar
- Stock = entradas − salidas ± ajustes aprobados (RN-07).
- Pago registrado, pago verificado y desembolso son hechos distintos (RN-11).
- Avance físico y costo financiero se muestran por separado (RF-18, CA-04).
- Costos de obra y de oficina se separan (RN-08).
- Las entregas de EPP no se borran (RN-06).
- Las jornadas se guardan por trabajador, día y obra (RN-04).
