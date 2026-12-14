/** Modelos de datos del sistema integral de gestión de constructora. */

export type ProjectState = 'En curso' | 'Con atraso' | 'Iniciado' | 'Cerrado';

export interface ProjectUnit {
  id: string;
  projectId: string;
  code: string;
  type: string;
  areaM2: number;
  priceRef: number;
  status: 'Disponible' | 'Reservada' | 'Prometida' | 'Escriturada';
}

export interface ProjectStage {
  id: string;
  name: string;
  plannedStart: string;
  plannedEnd: string;
  progress: number; // 0..100
  status: 'Terminada' | 'En curso' | 'Con atraso' | 'Pendiente';
}

export interface ProjectTask {
  id: string;
  stageId: string;
  title: string;
  responsible: string;
  dueDate: string;
  done: boolean;
}

export interface DailyReport {
  id: string;
  projectId: string;
  date: string;
  author: string;
  workersPresent: number;
  summary: string;
  progressDelta: number;
  incident?: string;
}

export interface EvidenceItem {
  id: string;
  projectId: string;
  date: string;
  title: string;
  stage: string;
  author: string;
  driveStatus: 'Enlazado' | 'Pendiente';
  color: 'red' | 'blue' | 'green' | 'yellow';
  imageData?: string;
}

export interface ProjectBudget {
  materiales: number;
  manoObra: number;
  maquinaria: number;
  servicios: number;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  location: string;
  resident: string;
  supervisor: string;
  startDate: string;
  endDate: string;
  state: ProjectState;
  color: 'red' | 'blue' | 'green' | 'yellow';
  budget: ProjectBudget;
  stages: ProjectStage[];
  tasks: ProjectTask[];
  reports: DailyReport[];
  evidences: EvidenceItem[];
}

export interface Worker {
  id: string;
  name: string;
  role: string;
  crew: string;
  projectId: string;
  dailyRate: number;
  phone: string;
  active: boolean;
}

export type AttendanceStatus = 'Presente' | 'Medio día' | 'Ausente';

export interface WorkdayEntry {
  workerId: string;
  status: AttendanceStatus;
  hours: number;
  note?: string;
}

export interface Workday {
  id: string;
  date: string;
  projectId: string;
  recordedBy: string;
  entries: WorkdayEntry[];
}

export interface EppDelivery {
  id: string;
  workerId: string;
  projectId: string;
  item: string;
  size: string;
  quantity: number;
  date: string;
  renewDate: string;
  status: 'Vigente' | 'Por renovar' | 'Vencido';
  signed: boolean;
}

export interface Supply {
  id: string;
  code: string;
  name: string;
  category: 'Cemento y áridos' | 'Acero' | 'Mampostería' | 'Acabados' | 'Instalaciones';
  unit: string;
  minStock: number;
  unitCost: number;
}

export type MovementType = 'Entrada' | 'Consumo' | 'Ajuste';

export interface InventoryMovement {
  id: string;
  date: string;
  supplyId: string;
  type: MovementType;
  quantity: number; // positivo en entrada/consumo; en ajuste puede ser +/-
  projectId?: string;
  note: string;
  approvedBy: string;
}

export type PurchaseStatus = 'Solicitada' | 'Aprobada' | 'En compra' | 'Recibida';

export interface PurchaseRequest {
  id: string;
  date: string;
  projectId: string;
  supplyId?: string;
  itemName: string;
  category: 'materiales' | 'maquinaria' | 'servicios';
  quantity: number;
  unit: string;
  estimatedCost: number;
  supplier: string;
  requestedBy: string;
  status: PurchaseStatus;
  executedCost?: number;
}

export interface Expense {
  id: string;
  date: string;
  scope: 'Obra' | 'Oficina';
  projectId?: string;
  category: 'materiales' | 'manoObra' | 'maquinaria' | 'servicios' | 'oficina';
  description: string;
  amount: number;
  supplier: string;
}

export interface ContractChange {
  id: string;
  date: string;
  reason: string;
  detail: string;
  amountDelta: number;
  authorizedBy: string;
}

export type PaymentState = 'Registrado' | 'Verificado';

export interface BuyerPayment {
  id: string;
  date: string;
  dueDate: string;
  concept: string;
  amount: number;
  method: 'Transferencia' | 'Depósito' | 'Cheque';
  state: PaymentState;
  receiptRef: string;
}

export interface BuyerDocument {
  id: string;
  name: string;
  required: boolean;
  received: boolean;
  date?: string;
}

export interface BuyerProcedure {
  bankName: string;
  creditStatus: 'Sin iniciar' | 'En revisión' | 'Calificado' | 'Observado';
  creditAmount: number;
  deedStatus: 'Pendiente' | 'En notaría' | 'Firmada';
  disbursementStatus: 'Pendiente' | 'Programado' | 'Desembolsado';
  disbursementDate?: string;
  crmOrigin: string;
}

export interface Buyer {
  id: string;
  name: string;
  idNumber: string;
  phone: string;
  email: string;
  projectId: string;
  unitId: string;
  reservationDate: string;
  promiseDate?: string;
  initialPrice: number;
  downPayment: number;
  changes: ContractChange[];
  payments: BuyerPayment[];
  documents: BuyerDocument[];
  procedure: BuyerProcedure;
}

export interface ActivityLog {
  id: string;
  at: string;
  actor: string;
  module: string;
  summary: string;
  projectId?: string;
}

export interface AppUser {
  id: string;
  name: string;
  email: string;
  profileId: string;
  active: boolean;
}
