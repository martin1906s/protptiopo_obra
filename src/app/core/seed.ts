import {
  ActivityLog, AppUser, Buyer, EppDelivery, Expense, InventoryMovement,
  Project, ProjectUnit, PurchaseRequest, Supply, Workday, Worker,
} from './models';

/** Datos ficticios coherentes con docs/04-DATOS.md (ubicación Carapungo). */

export const SEED_PROJECTS: Project[] = [
  {
    id: 'PA',
    code: 'OB-01',
    name: 'Conjunto Residencial Carapungo Norte',
    location: 'Carapungo, Av. Giovanni Calles',
    resident: 'Ing. Diego Morales',
    supervisor: 'Arq. Paola Herrera',
    startDate: '2026-08-03',
    endDate: '2027-04-30',
    state: 'Con atraso',
    color: 'blue',
    budget: { materiales: 112000, manoObra: 64000, maquinaria: 22000, servicios: 18000 },
    stages: [
      { id: 'PA-E1', name: 'Movimiento de tierras y replanteo', plannedStart: '2026-08-03', plannedEnd: '2026-08-28', progress: 100, status: 'Terminada' },
      { id: 'PA-E2', name: 'Cimentación y estructura hormigón', plannedStart: '2026-09-01', plannedEnd: '2026-10-30', progress: 100, status: 'Terminada' },
      { id: 'PA-E3', name: 'Mampostería y ductos', plannedStart: '2026-11-02', plannedEnd: '2026-12-05', progress: 72, status: 'Con atraso' },
      { id: 'PA-E4', name: 'Instalaciones eléctricas e hidrosanitarias', plannedStart: '2026-12-01', plannedEnd: '2027-01-20', progress: 35, status: 'En curso' },
      { id: 'PA-E5', name: 'Acabados y entrega final', plannedStart: '2027-01-22', plannedEnd: '2027-04-30', progress: 0, status: 'Pendiente' },
    ],
    tasks: [
      { id: 'T-01', stageId: 'PA-E3', title: 'Levantar paredes bloque planta alta casa 1', responsible: 'Segundo Quillupangui', dueDate: '2026-12-12', done: true },
      { id: 'T-02', stageId: 'PA-E3', title: 'Enlucido exterior fachada norte', responsible: 'Luis Pilataxi', dueDate: '2026-12-15', done: false },
      { id: 'T-03', stageId: 'PA-E4', title: 'Tendido de tubería agua fría casa 2', responsible: 'Marco Guamán', dueDate: '2026-12-18', done: false },
      { id: 'T-04', stageId: 'PA-E4', title: 'Tablero principal y puesta a tierra', responsible: 'Byron Caiza', dueDate: '2026-12-20', done: false },
    ],
    reports: [
      { id: 'PD-01', projectId: 'PA', date: '2026-12-10', author: 'Ing. Diego Morales', workersPresent: 7, summary: 'Se completó mampostería interior casa 1 y picado para tubería sanitaria en casa 2.', progressDelta: 3, incident: 'Lluvia intensa a las 15:30 detuvo enlucido exterior.' },
      { id: 'PD-02', projectId: 'PA', date: '2026-12-09', author: 'Ing. Diego Morales', workersPresent: 8, summary: 'Recepción de bloque prensado y fundición de dinteles planta alta.', progressDelta: 4 },
    ],
    evidences: [
      { id: 'EV-01', projectId: 'PA', date: '2026-12-10', title: 'Avance mampostería planta alta Casa 1', stage: 'Mampostería y ductos', author: 'Ing. Diego Morales', driveStatus: 'Enlazado', color: 'blue' },
      { id: 'EV-02', projectId: 'PA', date: '2026-12-08', title: 'Prueba de presión tubería sanitaria', stage: 'Instalaciones eléctricas e hidrosanitarias', author: 'Ing. Diego Morales', driveStatus: 'Enlazado', color: 'green' },
      { id: 'EV-03', projectId: 'PA', date: '2026-12-04', title: 'Desencofrado losa segundo piso', stage: 'Cimentación y estructura hormigón', author: 'Arq. Paola Herrera', driveStatus: 'Enlazado', color: 'yellow' },
    ],
  },
  {
    id: 'PB',
    code: 'OB-02',
    name: 'Viviendas Jardines de Carapungo',
    location: 'Carapungo, Calle Río Coca',
    resident: 'Ing. Andrés Tipán',
    supervisor: 'Arq. Paola Herrera',
    startDate: '2026-11-10',
    endDate: '2027-07-15',
    state: 'Iniciado',
    color: 'green',
    budget: { materiales: 94000, manoObra: 52000, maquinaria: 19000, servicios: 15000 },
    stages: [
      { id: 'PB-E1', name: 'Limpieza, cerramiento y replanteo', plannedStart: '2026-11-10', plannedEnd: '2026-12-02', progress: 100, status: 'Terminada' },
      { id: 'PB-E2', name: 'Excavación y plintos', plannedStart: '2026-12-03', plannedEnd: '2027-01-12', progress: 40, status: 'En curso' },
      { id: 'PB-E3', name: 'Estructura y losas', plannedStart: '2027-01-15', plannedEnd: '2027-03-20', progress: 0, status: 'Pendiente' },
      { id: 'PB-E4', name: 'Mampostería e instalaciones', plannedStart: '2027-03-22', plannedEnd: '2027-05-25', progress: 0, status: 'Pendiente' },
      { id: 'PB-E5', name: 'Acabados y entrega', plannedStart: '2027-05-26', plannedEnd: '2027-07-15', progress: 0, status: 'Pendiente' },
    ],
    tasks: [
      { id: 'T-05', stageId: 'PB-E2', title: 'Armado de parrillas de acero eje A-B', responsible: 'Jorge Chango', dueDate: '2026-12-14', done: true },
      { id: 'T-06', stageId: 'PB-E2', title: 'Fundición de replantillo hormigón simple', responsible: 'Patricio Lema', dueDate: '2026-12-16', done: false },
    ],
    reports: [
      { id: 'PD-03', projectId: 'PB', date: '2026-12-10', author: 'Ing. Andrés Tipán', workersPresent: 4, summary: 'Excavación de zanjas concluida en 80% y acopio de varilla 12 mm.', progressDelta: 5 },
    ],
    evidences: [
      { id: 'EV-04', projectId: 'PB', date: '2026-12-10', title: 'Excavación y trazado de ejes bloque 1', stage: 'Excavación y plintos', author: 'Ing. Andrés Tipán', driveStatus: 'Enlazado', color: 'green' },
    ],
  },
];

export const SEED_UNITS: ProjectUnit[] = [
  { id: 'UN-01', projectId: 'PA', code: 'Casa 01', type: 'Vivienda 3 dormitorios', areaM2: 118, priceRef: 89500, status: 'Prometida' },
  { id: 'UN-02', projectId: 'PA', code: 'Casa 02', type: 'Vivienda 3 dormitorios', areaM2: 118, priceRef: 91000, status: 'Prometida' },
  { id: 'UN-03', projectId: 'PB', code: 'Casa 03', type: 'Vivienda 2 plantas', areaM2: 105, priceRef: 82000, status: 'Reservada' },
  { id: 'UN-04', projectId: 'PB', code: 'Casa 04', type: 'Vivienda 2 plantas', areaM2: 105, priceRef: 82000, status: 'Disponible' },
];

export const SEED_WORKERS: Worker[] = [
  { id: 'TR-01', name: 'Segundo Quillupangui', role: 'Maestro mayor', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 38, phone: '099-412-1101', active: true },
  { id: 'TR-02', name: 'Luis Pilataxi', role: 'Albañil', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 28, phone: '099-412-1102', active: true },
  { id: 'TR-03', name: 'Marco Guamán', role: 'Plomero', crew: 'Cuadrilla A · Instalaciones', projectId: 'PA', dailyRate: 30, phone: '099-412-1103', active: true },
  { id: 'TR-04', name: 'Byron Caiza', role: 'Electricista', crew: 'Cuadrilla A · Instalaciones', projectId: 'PA', dailyRate: 32, phone: '099-412-1104', active: true },
  { id: 'TR-05', name: 'Carlos Simba', role: 'Albañil', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 27, phone: '099-412-1105', active: true },
  { id: 'TR-06', name: 'José Nacimba', role: 'Peón', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 22, phone: '099-412-1106', active: true },
  { id: 'TR-07', name: 'Wilson Toaquiza', role: 'Peón', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 22, phone: '099-412-1107', active: true },
  { id: 'TR-08', name: 'Edwin Pachacama', role: 'Fierrero', crew: 'Cuadrilla A · Estructura', projectId: 'PA', dailyRate: 29, phone: '099-412-1108', active: true },
  { id: 'TR-09', name: 'Jorge Chango', role: 'Maestro de obra', crew: 'Cuadrilla B · Cimentación', projectId: 'PB', dailyRate: 36, phone: '099-412-1109', active: true },
  { id: 'TR-10', name: 'Patricio Lema', role: 'Albañil', crew: 'Cuadrilla B · Cimentación', projectId: 'PB', dailyRate: 28, phone: '099-412-1110', active: true },
  { id: 'TR-11', name: 'Héctor Quishpe', role: 'Fierrero', crew: 'Cuadrilla B · Cimentación', projectId: 'PB', dailyRate: 29, phone: '099-412-1111', active: true },
  { id: 'TR-12', name: 'Darwin Loachamín', role: 'Peón', crew: 'Cuadrilla B · Cimentación', projectId: 'PB', dailyRate: 22, phone: '099-412-1112', active: true },
];

export const SEED_WORKDAYS: Workday[] = [
  {
    id: 'JO-01', date: '2026-12-10', projectId: 'PA', recordedBy: 'Ing. Diego Morales',
    entries: [
      { workerId: 'TR-01', status: 'Presente', hours: 8 },
      { workerId: 'TR-02', status: 'Presente', hours: 8 },
      { workerId: 'TR-03', status: 'Presente', hours: 8 },
      { workerId: 'TR-04', status: 'Presente', hours: 8 },
      { workerId: 'TR-05', status: 'Presente', hours: 8 },
      { workerId: 'TR-06', status: 'Ausente', hours: 0, note: 'Permiso médico' },
      { workerId: 'TR-07', status: 'Presente', hours: 8 },
      { workerId: 'TR-08', status: 'Presente', hours: 8 },
    ],
  },
  {
    id: 'JO-02', date: '2026-12-09', projectId: 'PA', recordedBy: 'Ing. Diego Morales',
    entries: [
      { workerId: 'TR-01', status: 'Presente', hours: 8 },
      { workerId: 'TR-02', status: 'Presente', hours: 8 },
      { workerId: 'TR-03', status: 'Presente', hours: 8 },
      { workerId: 'TR-04', status: 'Medio día', hours: 4, note: 'Retiro de materiales' },
      { workerId: 'TR-05', status: 'Presente', hours: 8 },
      { workerId: 'TR-06', status: 'Presente', hours: 8 },
      { workerId: 'TR-07', status: 'Presente', hours: 8 },
      { workerId: 'TR-08', status: 'Presente', hours: 8 },
    ],
  },
  {
    id: 'JO-03', date: '2026-12-08', projectId: 'PA', recordedBy: 'Ing. Diego Morales',
    entries: [
      { workerId: 'TR-01', status: 'Presente', hours: 8 },
      { workerId: 'TR-02', status: 'Presente', hours: 8 },
      { workerId: 'TR-05', status: 'Presente', hours: 8 },
      { workerId: 'TR-06', status: 'Presente', hours: 8 },
      { workerId: 'TR-07', status: 'Presente', hours: 8 },
      { workerId: 'TR-08', status: 'Presente', hours: 8 },
    ],
  },
  {
    id: 'JO-04', date: '2026-12-10', projectId: 'PB', recordedBy: 'Ing. Andrés Tipán',
    entries: [
      { workerId: 'TR-09', status: 'Presente', hours: 8 },
      { workerId: 'TR-10', status: 'Presente', hours: 8 },
      { workerId: 'TR-11', status: 'Presente', hours: 8 },
      { workerId: 'TR-12', status: 'Presente', hours: 8 },
    ],
  },
  {
    id: 'JO-05', date: '2026-12-09', projectId: 'PB', recordedBy: 'Ing. Andrés Tipán',
    entries: [
      { workerId: 'TR-09', status: 'Presente', hours: 8 },
      { workerId: 'TR-10', status: 'Presente', hours: 8 },
      { workerId: 'TR-11', status: 'Presente', hours: 8 },
      { workerId: 'TR-12', status: 'Ausente', hours: 0, note: 'Falta sin aviso' },
    ],
  },
  {
    id: 'JO-06', date: '2026-12-08', projectId: 'PB', recordedBy: 'Ing. Andrés Tipán',
    entries: [
      { workerId: 'TR-09', status: 'Presente', hours: 8 },
      { workerId: 'TR-10', status: 'Presente', hours: 8 },
      { workerId: 'TR-11', status: 'Presente', hours: 8 },
      { workerId: 'TR-12', status: 'Presente', hours: 8 },
    ],
  },
];

export const SEED_EPP: EppDelivery[] = [
  { id: 'EP-01', workerId: 'TR-01', projectId: 'PA', item: 'Botas punta de acero', size: '41', quantity: 1, date: '2026-09-05', renewDate: '2027-03-05', status: 'Vigente', signed: true },
  { id: 'EP-02', workerId: 'TR-01', projectId: 'PA', item: 'Casco dieléctrico amarillo', size: 'Única', quantity: 1, date: '2026-09-05', renewDate: '2027-09-05', status: 'Vigente', signed: true },
  { id: 'EP-03', workerId: 'TR-02', projectId: 'PA', item: 'Guantes de nitrilo reforzado', size: 'L', quantity: 2, date: '2026-09-12', renewDate: '2026-12-15', status: 'Por renovar', signed: true },
  { id: 'EP-04', workerId: 'TR-04', projectId: 'PA', item: 'Arnés de seguridad con línea de vida', size: 'M', quantity: 1, date: '2026-10-01', renewDate: '2027-04-01', status: 'Vigente', signed: true },
  { id: 'EP-05', workerId: 'TR-09', projectId: 'PB', item: 'Botas punta de acero', size: '42', quantity: 1, date: '2026-11-11', renewDate: '2027-05-11', status: 'Vigente', signed: true },
  { id: 'EP-06', workerId: 'TR-10', projectId: 'PB', item: 'Chaleco reflectivo', size: 'L', quantity: 1, date: '2026-06-01', renewDate: '2026-12-01', status: 'Vencido', signed: true },
];

export const SEED_SUPPLIES: Supply[] = [
  { id: 'IN-01', code: 'CEM-50', name: 'Cemento Portland saco 50 kg', category: 'Cemento y áridos', unit: 'Saco', minStock: 80, unitCost: 8.4 },
  { id: 'IN-02', code: 'VAR-12', name: 'Varilla corrugada 12 mm (12 m)', category: 'Acero', unit: 'Unidad', minStock: 100, unitCost: 9.8 },
  { id: 'IN-03', code: 'VAR-08', name: 'Varilla corrugada 8 mm (12 m)', category: 'Acero', unit: 'Unidad', minStock: 80, unitCost: 4.9 },
  { id: 'IN-04', code: 'BLQ-15', name: 'Bloque prensado 15×20×40', category: 'Mampostería', unit: 'Unidad', minStock: 600, unitCost: 0.42 },
  { id: 'IN-05', code: 'ARE-M3', name: 'Arena fina lavada', category: 'Cemento y áridos', unit: 'm³', minStock: 12, unitCost: 19.5 },
  { id: 'IN-06', code: 'RIP-M3', name: 'Ripio triturado 3/4', category: 'Cemento y áridos', unit: 'm³', minStock: 12, unitCost: 22.0 },
  { id: 'IN-07', code: 'TUB-110', name: 'Tubería PVC sanitaria 110 mm', category: 'Instalaciones', unit: 'Tubo', minStock: 25, unitCost: 14.2 },
  { id: 'IN-08', code: 'TUB-050', name: 'Tubería PVC presión 1/2 pulg', category: 'Instalaciones', unit: 'Tubo', minStock: 35, unitCost: 5.6 },
  { id: 'IN-09', code: 'CAB-12', name: 'Cable eléctrico THHN #12 (rollo)', category: 'Instalaciones', unit: 'Rollo', minStock: 10, unitCost: 44.0 },
  { id: 'IN-10', code: 'ALA-KG', name: 'Alambre recocido #18', category: 'Acero', unit: 'kg', minStock: 40, unitCost: 2.1 },
  { id: 'IN-11', code: 'POR-60', name: 'Porcelanato mate 60×60', category: 'Acabados', unit: 'm²', minStock: 60, unitCost: 16.5 },
  { id: 'IN-12', code: 'PIN-GL', name: 'Pintura látex exterior blanco', category: 'Acabados', unit: 'Caneca', minStock: 8, unitCost: 68.0 },
];

export const SEED_MOVEMENTS: InventoryMovement[] = [
  { id: 'MV-01', date: '2026-11-25', supplyId: 'IN-01', type: 'Entrada', quantity: 260, note: 'Compra inicial lote noviembre', approvedBy: 'Bodega' },
  { id: 'MV-02', date: '2026-12-02', supplyId: 'IN-01', type: 'Consumo', quantity: 145, projectId: 'PA', note: 'Fundición dinteles y enlucido', approvedBy: 'Ing. Diego Morales' },
  { id: 'MV-03', date: '2026-12-04', supplyId: 'IN-01', type: 'Consumo', quantity: 55, projectId: 'PB', note: 'Replantillo y zapatas eje A', approvedBy: 'Ing. Andrés Tipán' },
  { id: 'MV-04', date: '2026-11-28', supplyId: 'IN-02', type: 'Entrada', quantity: 320, note: 'Ingreso proveedor Acería Norte', approvedBy: 'Bodega' },
  { id: 'MV-05', date: '2026-12-05', supplyId: 'IN-02', type: 'Consumo', quantity: 140, projectId: 'PB', note: 'Armado de parrillas cimentación', approvedBy: 'Ing. Andrés Tipán' },
  { id: 'MV-06', date: '2026-12-01', supplyId: 'IN-04', type: 'Entrada', quantity: 2200, note: 'Entrega bloque prensado Carapungo', approvedBy: 'Bodega' },
  { id: 'MV-07', date: '2026-12-08', supplyId: 'IN-04', type: 'Consumo', quantity: 1750, projectId: 'PA', note: 'Mampostería planta alta Casa 1 y 2', approvedBy: 'Ing. Diego Morales' },
  { id: 'MV-08', date: '2026-12-06', supplyId: 'IN-07', type: 'Entrada', quantity: 60, note: 'Tubería sanitaria para PA', approvedBy: 'Bodega' },
  { id: 'MV-09', date: '2026-12-09', supplyId: 'IN-07', type: 'Consumo', quantity: 22, projectId: 'PA', note: 'Descargas sanitarias Casa 2', approvedBy: 'Ing. Diego Morales' },
  { id: 'MV-10', date: '2026-12-03', supplyId: 'IN-05', type: 'Entrada', quantity: 36, note: 'Volquetas arena fina', approvedBy: 'Bodega' },
  { id: 'MV-11', date: '2026-12-09', supplyId: 'IN-05', type: 'Consumo', quantity: 18, projectId: 'PA', note: 'Mortero de pega y enlucido', approvedBy: 'Ing. Diego Morales' },
  { id: 'MV-12', date: '2026-12-05', supplyId: 'IN-09', type: 'Entrada', quantity: 18, note: 'Rollos cable THHN', approvedBy: 'Bodega' },
];

export const SEED_PURCHASES: PurchaseRequest[] = [
  { id: 'SC-01', date: '2026-12-08', projectId: 'PA', supplyId: 'IN-01', itemName: 'Cemento Portland saco 50 kg', category: 'materiales', quantity: 150, unit: 'Saco', estimatedCost: 1260, supplier: 'Distribuidora El Constructor', requestedBy: 'Ing. Diego Morales', status: 'Aprobada' },
  { id: 'SC-02', date: '2026-12-09', projectId: 'PA', supplyId: 'IN-04', itemName: 'Bloque prensado 15×20×40', category: 'materiales', quantity: 1000, unit: 'Unidad', estimatedCost: 420, supplier: 'Bloquera Calderón', requestedBy: 'Ing. Diego Morales', status: 'Solicitada' },
  { id: 'SC-03', date: '2026-12-06', projectId: 'PB', itemName: 'Alquiler retroexcavadora (4 días)', category: 'maquinaria', quantity: 4, unit: 'Día', estimatedCost: 1120, supplier: 'Maquinaria Norte Cía.', requestedBy: 'Ing. Andrés Tipán', status: 'Recibida', executedCost: 1120 },
  { id: 'SC-04', date: '2026-12-07', projectId: 'PA', itemName: 'Servicio de bombeo de hormigón', category: 'servicios', quantity: 1, unit: 'Jornada', estimatedCost: 680, supplier: 'Hormigones del Valle', requestedBy: 'Ing. Diego Morales', status: 'En compra' },
];

export const SEED_EXPENSES: Expense[] = [
  { id: 'GA-01', date: '2026-11-28', scope: 'Obra', projectId: 'PA', category: 'materiales', description: 'Hormigón premezclado losa planta alta', amount: 18400, supplier: 'Hormigones del Valle' },
  { id: 'GA-02', date: '2026-12-02', scope: 'Obra', projectId: 'PA', category: 'maquinaria', description: 'Alquiler concretera y vibrador (mes)', amount: 1450, supplier: 'Equipos Pichincha' },
  { id: 'GA-03', date: '2026-12-05', scope: 'Obra', projectId: 'PB', category: 'materiales', description: 'Lote inicial de varilla y cemento', amount: 5320, supplier: 'Acería Norte' },
  { id: 'GA-04', date: '2026-12-01', scope: 'Oficina', category: 'oficina', description: 'Arriendo oficina Carapungo y servicios básicos', amount: 1180, supplier: 'Inmobiliaria Norte' },
];

export const SEED_BUYERS: Buyer[] = [
  {
    id: 'CO-01',
    name: 'Verónica Salazar',
    idNumber: '1718452091',
    phone: '098-765-4321',
    email: 'v.salazar@correo.ec',
    projectId: 'PA',
    unitId: 'UN-01',
    reservationDate: '2026-09-10',
    promiseDate: '2026-09-28',
    initialPrice: 89500,
    downPayment: 18000,
    changes: [
      { id: 'CM-01', date: '2026-10-18', reason: 'Ampliación cocina y mesón de granito', detail: 'Se añade isla central y porcelanato rectificado.', amountDelta: 2400, authorizedBy: 'Administración de proyectos' },
    ],
    payments: [
      { id: 'PG-01', date: '2026-09-10', dueDate: '2026-09-10', concept: 'Reserva inicial', amount: 3000, method: 'Transferencia', state: 'Verificado', receiptRef: 'TRF-88412' },
      { id: 'PG-02', date: '2026-10-15', dueDate: '2026-10-15', concept: 'Cuota entrada 1', amount: 7500, method: 'Transferencia', state: 'Verificado', receiptRef: 'TRF-90211' },
      { id: 'PG-03', date: '2026-11-18', dueDate: '2026-11-15', concept: 'Cuota entrada 2', amount: 4500, method: 'Depósito', state: 'Registrado', receiptRef: 'DEP-44109' },
    ],
    documents: [
      { id: 'DC-01', name: 'Cédula y papeleta de votación', required: true, received: true, date: '2026-09-10' },
      { id: 'DC-02', name: 'Promesa de compraventa firmada', required: true, received: true, date: '2026-09-28' },
      { id: 'DC-03', name: 'Roles de pago últimos 3 meses', required: true, received: true, date: '2026-10-04' },
      { id: 'DC-04', name: 'Certificado laboral actualizado', required: true, received: true, date: '2026-10-04' },
    ],
    procedure: {
      bankName: 'Banco Pichincha',
      creditStatus: 'En revisión',
      creditAmount: 73900,
      deedStatus: 'Pendiente',
      disbursementStatus: 'Pendiente',
      crmOrigin: 'CRM Ventas · Reserva #412',
    },
  },
  {
    id: 'CO-02',
    name: 'Ricardo Paredes',
    idNumber: '1720948123',
    phone: '099-318-9045',
    email: 'r.paredes@correo.ec',
    projectId: 'PA',
    unitId: 'UN-02',
    reservationDate: '2026-08-22',
    promiseDate: '2026-09-12',
    initialPrice: 91000,
    downPayment: 20000,
    changes: [],
    payments: [
      { id: 'PG-04', date: '2026-08-22', dueDate: '2026-08-22', concept: 'Reserva inicial', amount: 4000, method: 'Transferencia', state: 'Verificado', receiptRef: 'TRF-81209' },
      { id: 'PG-05', date: '2026-09-25', dueDate: '2026-09-25', concept: 'Saldo de entrada', amount: 16000, method: 'Transferencia', state: 'Verificado', receiptRef: 'TRF-86530' },
    ],
    documents: [
      { id: 'DC-05', name: 'Cédula y papeleta de votación', required: true, received: true, date: '2026-08-22' },
      { id: 'DC-06', name: 'Promesa de compraventa firmada', required: true, received: true, date: '2026-09-12' },
      { id: 'DC-07', name: 'Certificado de gravámenes', required: true, received: false },
      { id: 'DC-08', name: 'Impuesto predial actualizado', required: true, received: false },
    ],
    procedure: {
      bankName: 'BIESS',
      creditStatus: 'Calificado',
      creditAmount: 71000,
      deedStatus: 'Pendiente',
      disbursementStatus: 'Pendiente',
      crmOrigin: 'CRM Ventas · Reserva #398',
    },
  },
  {
    id: 'CO-03',
    name: 'Mónica Cevallos',
    idNumber: '1715092348',
    phone: '098-112-6740',
    email: 'm.cevallos@correo.ec',
    projectId: 'PB',
    unitId: 'UN-03',
    reservationDate: '2026-12-08',
    initialPrice: 82000,
    downPayment: 16400,
    changes: [],
    payments: [],
    documents: [
      { id: 'DC-09', name: 'Cédula y papeleta de votación', required: true, received: true, date: '2026-12-08' },
      { id: 'DC-10', name: 'Promesa de compraventa firmada', required: true, received: false },
      { id: 'DC-11', name: 'Respaldo de ingresos', required: true, received: false },
    ],
    procedure: {
      bankName: 'Por definir',
      creditStatus: 'Sin iniciar',
      creditAmount: 65600,
      deedStatus: 'Pendiente',
      disbursementStatus: 'Pendiente',
      crmOrigin: 'CRM Ventas · Reserva #441',
    },
  },
];

export const SEED_USERS: AppUser[] = [
  { id: 'US-01', name: 'Mauricio Toapanta', email: 'mauricio@constructora.ec', profileId: 'gerencia', active: true },
  { id: 'US-02', name: 'Arq. Paola Herrera', email: 'paola@constructora.ec', profileId: 'administracion', active: true },
  { id: 'US-03', name: 'Ing. Diego Morales', email: 'diego@constructora.ec', profileId: 'residente', active: true },
  { id: 'US-04', name: 'Luis Cárdenas', email: 'bodega@constructora.ec', profileId: 'bodega', active: true },
  { id: 'US-05', name: 'Gabriela Viteri', email: 'talento@constructora.ec', profileId: 'personal', active: true },
  { id: 'US-06', name: 'Sofía Mendoza', email: 'cobros@constructora.ec', profileId: 'cobros', active: true },
  { id: 'US-07', name: 'Segundo Quillupangui', email: 'segundo@constructora.ec', profileId: 'trabajador', active: true },
  { id: 'US-08', name: 'Verónica Salazar', email: 'v.salazar@correo.ec', profileId: 'cliente', active: true },
];

export const SEED_ACTIVITY: ActivityLog[] = [
  { id: 'AC-01', at: '2026-12-10 17:15', actor: 'Ing. Diego Morales', module: 'Obras', summary: 'Registró parte diario en Conjunto Residencial Carapungo Norte (+3%).', projectId: 'PA' },
  { id: 'AC-02', at: '2026-12-10 16:40', actor: 'Ing. Diego Morales', module: 'Personal', summary: 'Registró jornada de 8 trabajadores (1 ausencia) en OB-01.', projectId: 'PA' },
  { id: 'AC-03', at: '2026-12-09 14:20', actor: 'Luis Cárdenas', module: 'Bodega', summary: 'Despachó 22 tubos PVC sanitaria a OB-01.', projectId: 'PA' },
  { id: 'AC-04', at: '2026-12-08 11:05', actor: 'Arq. Paola Herrera', module: 'Compradores', summary: 'Abrió expediente de Mónica Cevallos desde reserva CRM #441.', projectId: 'PB' },
];
