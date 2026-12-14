import { Injectable, computed, inject, signal } from '@angular/core';
import {
  ActivityLog, AppUser, Buyer, BuyerPayment, ContractChange, DailyReport,
  EppDelivery, EvidenceItem, Expense, InventoryMovement, MovementType,
  Project, ProjectUnit, PurchaseRequest, PurchaseStatus, Supply, Workday,
  WorkdayEntry, Worker,
} from './models';
import {
  SEED_ACTIVITY, SEED_BUYERS, SEED_EPP, SEED_EXPENSES, SEED_MOVEMENTS,
  SEED_PROJECTS, SEED_PURCHASES, SEED_SUPPLIES, SEED_UNITS, SEED_USERS,
  SEED_WORKDAYS, SEED_WORKERS,
} from './seed';
import { clearAppStorage, loadState, saveState } from './storage';
import { Session } from './session';
import { ToastService } from './toast';

const P = 'obra-data-';

/**
 * Store central basado en signals + localStorage.
 * Garantiza propagación automática entre módulos (docs/04-DATOS.md).
 */
@Injectable({ providedIn: 'root' })
export class Store {
  private session = inject(Session);
  private toast = inject(ToastService);

  readonly projects = signal<Project[]>(loadState(`${P}projects`, SEED_PROJECTS));
  readonly units = signal<ProjectUnit[]>(loadState(`${P}units`, SEED_UNITS));
  readonly workers = signal<Worker[]>(loadState(`${P}workers`, SEED_WORKERS));
  readonly workdays = signal<Workday[]>(loadState(`${P}workdays`, SEED_WORKDAYS));
  readonly epp = signal<EppDelivery[]>(loadState(`${P}epp`, SEED_EPP));
  readonly supplies = signal<Supply[]>(loadState(`${P}supplies`, SEED_SUPPLIES));
  readonly movements = signal<InventoryMovement[]>(loadState(`${P}movements`, SEED_MOVEMENTS));
  readonly purchases = signal<PurchaseRequest[]>(loadState(`${P}purchases`, SEED_PURCHASES));
  readonly expenses = signal<Expense[]>(loadState(`${P}expenses`, SEED_EXPENSES));
  readonly buyers = signal<Buyer[]>(loadState(`${P}buyers`, SEED_BUYERS));
  readonly users = signal<AppUser[]>(loadState(`${P}users`, SEED_USERS));
  readonly activity = signal<ActivityLog[]>(loadState(`${P}activity`, SEED_ACTIVITY));

  /** Obras visibles según el perfil activo (CA-17). */
  readonly visibleProjects = computed(() => {
    const prof = this.session.profile();
    const all = this.projects();
    if (!prof || prof.projects === 'todas') return all;
    return all.filter(p => prof.projects.includes(p.id));
  });

  readonly visibleWorkers = computed(() => {
    const allowed = new Set(this.visibleProjects().map(p => p.id));
    return this.workers().filter(w => allowed.has(w.projectId));
  });

  readonly visibleWorkdays = computed(() => {
    const allowed = new Set(this.visibleProjects().map(p => p.id));
    return this.workdays().filter(wd => allowed.has(wd.projectId));
  });

  /** Stock actual por insumo: entradas - consumos ± ajustes (RN-07). */
  readonly stockBySupply = computed<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const s of this.supplies()) map[s.id] = 0;
    for (const m of this.movements()) {
      const cur = map[m.supplyId] ?? 0;
      if (m.type === 'Entrada') map[m.supplyId] = cur + m.quantity;
      else if (m.type === 'Consumo') map[m.supplyId] = cur - m.quantity;
      else map[m.supplyId] = cur + m.quantity; // Ajuste con signo
    }
    return map;
  });

  /** Insumos bajo mínimo. */
  readonly lowStockSupplies = computed(() => {
    const stock = this.stockBySupply();
    return this.supplies().filter(s => (stock[s.id] ?? 0) < s.minStock);
  });

  /** Alertas de EPP por renovar o vencido. */
  readonly eppAlerts = computed(() =>
    this.epp().filter(e => e.status === 'Por renovar' || e.status === 'Vencido')
  );

  /** Avance físico promedio de un proyecto (separado de costos, CA-04). */
  projectProgress(project: Project): number {
    if (!project.stages.length) return 0;
    const sum = project.stages.reduce((acc, s) => acc + s.progress, 0);
    return Math.round(sum / project.stages.length);
  }

  /** Costo ejecutado por categoría para un proyecto (propaga jornadas + consumos + compras recibidas + gastos). */
  projectCosts(projectId: string): { materiales: number; manoObra: number; maquinaria: number; servicios: number; total: number } {
    const supplyMap = new Map(this.supplies().map(s => [s.id, s]));
    const workerMap = new Map(this.workers().map(w => [w.id, w]));

    let materiales = 0;
    let manoObra = 0;
    let maquinaria = 0;
    let servicios = 0;

    // 1. Consumos de bodega asignados al proyecto
    for (const m of this.movements()) {
      if (m.type === 'Consumo' && m.projectId === projectId) {
        const sup = supplyMap.get(m.supplyId);
        if (sup) materiales += m.quantity * sup.unitCost;
      }
    }

    // 2. Jornadas confirmadas del proyecto
    for (const wd of this.workdays()) {
      if (wd.projectId !== projectId) continue;
      for (const e of wd.entries) {
        const w = workerMap.get(e.workerId);
        if (!w || e.status === 'Ausente') continue;
        const factor = e.status === 'Medio día' ? 0.5 : 1;
        manoObra += w.dailyRate * factor;
      }
    }

    // 3. Compras recibidas del proyecto
    for (const p of this.purchases()) {
      if (p.projectId === projectId && p.status === 'Recibida') {
        const amt = p.executedCost ?? p.estimatedCost;
        if (p.category === 'materiales') materiales += amt;
        else if (p.category === 'maquinaria') maquinaria += amt;
        else servicios += amt;
      }
    }

    // 4. Gastos directos de obra (oficina queda separada por RN-08)
    for (const g of this.expenses()) {
      if (g.scope === 'Obra' && g.projectId === projectId) {
        if (g.category === 'materiales') materiales += g.amount;
        else if (g.category === 'manoObra') manoObra += g.amount;
        else if (g.category === 'maquinaria') maquinaria += g.amount;
        else if (g.category === 'servicios') servicios += g.amount;
      }
    }

    materiales = Math.round(materiales);
    manoObra = Math.round(manoObra);
    maquinaria = Math.round(maquinaria);
    servicios = Math.round(servicios);
    return { materiales, manoObra, maquinaria, servicios, total: materiales + manoObra + maquinaria + servicios };
  }

  /** Total gastos de oficina (separados de obra, RN-08). */
  readonly officeExpensesTotal = computed(() =>
    this.expenses().filter(e => e.scope === 'Oficina').reduce((acc, e) => acc + e.amount, 0)
  );

  /** Cálculos financieros de un comprador (CA-13, CA-14). */
  buyerTotals(b: Buyer) {
    const changesSum = b.changes.reduce((acc, c) => acc + c.amountDelta, 0);
    const totalPrice = b.initialPrice + changesSum;
    const paidVerified = b.payments.filter(p => p.state === 'Verificado').reduce((acc, p) => acc + p.amount, 0);
    const paidRegistered = b.payments.filter(p => p.state === 'Registrado').reduce((acc, p) => acc + p.amount, 0);
    const totalPaid = paidVerified + paidRegistered;
    const balance = Math.max(0, totalPrice - totalPaid);
    return { totalPrice, changesSum, paidVerified, paidRegistered, totalPaid, balance };
  }

  /** Consolidado por trabajador (CA-06). */
  workerSummary(workerId: string) {
    const w = this.workers().find(x => x.id === workerId);
    let days = 0;
    let absences = 0;
    let hours = 0;
    for (const wd of this.workdays()) {
      for (const e of wd.entries) {
        if (e.workerId !== workerId) continue;
        if (e.status === 'Ausente') absences++;
        else {
          days += e.status === 'Medio día' ? 0.5 : 1;
          hours += e.hours;
        }
      }
    }
    const totalPay = Math.round(days * (w?.dailyRate ?? 0));
    return { days, absences, hours, totalPay };
  }

  // ==================== ACCIONES CON PROPAGACIÓN ====================

  private actorName(): string {
    return this.session.profile()?.name ?? 'Sistema';
  }

  private nowStamp(): string {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  private todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private log(module: string, summary: string, projectId?: string) {
    const entry: ActivityLog = {
      id: `AC-${Date.now().toString().slice(-5)}`,
      at: this.nowStamp(),
      actor: this.actorName(),
      module,
      summary,
      projectId,
    };
    this.activity.update(list => {
      const next = [entry, ...list];
      saveState(`${P}activity`, next);
      return next;
    });
  }

  addProject(input: { name: string; location: string; resident: string; startDate: string; endDate: string; budgetTotal: number; color: Project['color'] }) {
    const n = this.projects().length + 1;
    const id = `P${String.fromCharCode(64 + n)}`;
    const code = `OB-${String(n).padStart(2, '0')}`;
    const b = input.budgetTotal;
    const project: Project = {
      id,
      code,
      name: input.name.trim(),
      location: input.location.trim(),
      resident: input.resident.trim(),
      supervisor: 'Arq. Paola Herrera',
      startDate: input.startDate,
      endDate: input.endDate,
      state: 'Iniciado',
      color: input.color,
      budget: {
        materiales: Math.round(b * 0.52),
        manoObra: Math.round(b * 0.28),
        maquinaria: Math.round(b * 0.11),
        servicios: Math.round(b * 0.09),
      },
      stages: [
        { id: `${id}-E1`, name: 'Replanteo y preliminares', plannedStart: input.startDate, plannedEnd: input.endDate, progress: 10, status: 'En curso' },
        { id: `${id}-E2`, name: 'Cimentación y estructura', plannedStart: input.startDate, plannedEnd: input.endDate, progress: 0, status: 'Pendiente' },
        { id: `${id}-E3`, name: 'Mampostería e instalaciones', plannedStart: input.startDate, plannedEnd: input.endDate, progress: 0, status: 'Pendiente' },
        { id: `${id}-E4`, name: 'Acabados y entrega', plannedStart: input.startDate, plannedEnd: input.endDate, progress: 0, status: 'Pendiente' },
      ],
      tasks: [],
      reports: [],
      evidences: [],
    };
    this.projects.update(list => {
      const next = [...list, project];
      saveState(`${P}projects`, next);
      return next;
    });
    this.log('Obras', `Abrió la obra ${code} · ${project.name}.`, id);
    this.toast.show(`Obra ${code} creada`);
    return project;
  }

  updateStageProgress(projectId: string, stageId: string, progress: number) {
    const pct = Math.min(100, Math.max(0, Math.round(progress)));
    this.projects.update(list => {
      const next = list.map(p => {
        if (p.id !== projectId) return p;
        const stages = p.stages.map(s => {
          if (s.id !== stageId) return s;
          const status = pct >= 100 ? 'Terminada' : pct > 0 ? 'En curso' : 'Pendiente';
          return { ...s, progress: pct, status: status as typeof s.status };
        });
        return { ...p, stages };
      });
      saveState(`${P}projects`, next);
      return next;
    });
    this.log('Obras', `Actualizó avance de etapa al ${pct}%.`, projectId);
    this.toast.show(`Avance actualizado (${pct}%)`);
  }

  toggleTask(projectId: string, taskId: string) {
    this.projects.update(list => {
      const next = list.map(p => {
        if (p.id !== projectId) return p;
        return { ...p, tasks: p.tasks.map(t => t.id === taskId ? { ...t, done: !t.done } : t) };
      });
      saveState(`${P}projects`, next);
      return next;
    });
  }

  addTask(projectId: string, stageId: string, title: string, responsible: string, dueDate: string) {
    this.projects.update(list => {
      const next = list.map(p => {
        if (p.id !== projectId) return p;
        const task = { id: `T-${Date.now().toString().slice(-4)}`, stageId, title: title.trim(), responsible: responsible.trim(), dueDate, done: false };
        return { ...p, tasks: [task, ...p.tasks] };
      });
      saveState(`${P}projects`, next);
      return next;
    });
    this.log('Obras', `Agregó tarea: ${title.trim()}.`, projectId);
    this.toast.show('Tarea agregada');
  }

  addDailyReport(projectId: string, input: Omit<DailyReport, 'id' | 'projectId' | 'author'>) {
    const report: DailyReport = {
      id: `PD-${Date.now().toString().slice(-4)}`,
      projectId,
      author: this.actorName(),
      ...input,
    };
    this.projects.update(list => {
      const next = list.map(p => {
        if (p.id !== projectId) return p;
        // Propaga delta de avance a la primera etapa en curso/atraso (CA-03)
        const activeIdx = p.stages.findIndex(s => s.status === 'En curso' || s.status === 'Con atraso');
        const stages = p.stages.map((s, i) => {
          if (i !== activeIdx || input.progressDelta <= 0) return s;
          const np = Math.min(100, s.progress + input.progressDelta);
          return { ...s, progress: np, status: (np >= 100 ? 'Terminada' : s.status) as typeof s.status };
        });
        return { ...p, stages, reports: [report, ...p.reports] };
      });
      saveState(`${P}projects`, next);
      return next;
    });
    this.log('Obras', `Registró parte diario (${input.workersPresent} trabajadores, +${input.progressDelta}%).`, projectId);
    this.toast.show('Parte diario guardado y obra actualizada');
  }

  addEvidence(projectId: string, title: string, stage: string, color: EvidenceItem['color'], imageData?: string) {
    const item: EvidenceItem = {
      id: `EV-${Date.now().toString().slice(-4)}`,
      projectId,
      date: this.todayIso(),
      title: title.trim(),
      stage,
      author: this.actorName(),
      driveStatus: 'Enlazado',
      color,
      imageData,
    };
    this.projects.update(list => {
      const next = list.map(p => p.id === projectId ? { ...p, evidences: [item, ...p.evidences] } : p);
      saveState(`${P}projects`, next);
      return next;
    });
    this.log('Obras', `Subió evidencia: ${item.title}.`, projectId);
    this.toast.show('Evidencia registrada');
  }

  addWorker(input: Omit<Worker, 'id' | 'active'>) {
    const worker: Worker = { id: `TR-${String(this.workers().length + 1).padStart(2, '0')}`, active: true, ...input };
    this.workers.update(list => {
      const next = [...list, worker];
      saveState(`${P}workers`, next);
      return next;
    });
    this.log('Personal', `Registró al trabajador ${worker.name} (${worker.role}).`, worker.projectId);
    this.toast.show(`Trabajador ${worker.name} registrado`);
  }

  addWorkday(date: string, projectId: string, entries: WorkdayEntry[]) {
    const wd: Workday = {
      id: `JO-${Date.now().toString().slice(-4)}`,
      date,
      projectId,
      recordedBy: this.actorName(),
      entries,
    };
    this.workdays.update(list => {
      const next = [wd, ...list];
      saveState(`${P}workdays`, next);
      return next;
    });
    const present = entries.filter(e => e.status !== 'Ausente').length;
    this.log('Personal', `Confirmó jornada del ${date} (${present}/${entries.length} presentes).`, projectId);
    this.toast.show('Jornada guardada y propagada a costos');
  }

  addEppDelivery(input: Omit<EppDelivery, 'id' | 'status'>) {
    const delivery: EppDelivery = {
      id: `EP-${Date.now().toString().slice(-4)}`,
      status: 'Vigente',
      ...input,
    };
    this.epp.update(list => {
      const next = [delivery, ...list];
      saveState(`${P}epp`, next);
      return next;
    });
    const w = this.workers().find(x => x.id === input.workerId);
    this.log('EPP', `Entregó ${input.item} a ${w?.name ?? input.workerId}.`, input.projectId);
    this.toast.show('Entrega de EPP registrada');
  }

  addInventoryMovement(input: { supplyId: string; type: MovementType; quantity: number; projectId?: string; note: string }) {
    const mov: InventoryMovement = {
      id: `MV-${Date.now().toString().slice(-4)}`,
      date: this.todayIso(),
      approvedBy: this.actorName(),
      ...input,
    };
    this.movements.update(list => {
      const next = [mov, ...list];
      saveState(`${P}movements`, next);
      return next;
    });
    const sup = this.supplies().find(s => s.id === input.supplyId);
    this.log('Bodega', `${input.type} de ${input.quantity} ${sup?.unit ?? ''} de ${sup?.name ?? ''}.`, input.projectId);
    this.toast.show(`${input.type} registrada en bodega`);
  }

  addPurchaseRequest(input: Omit<PurchaseRequest, 'id' | 'date' | 'status' | 'requestedBy'>) {
    const req: PurchaseRequest = {
      id: `SC-${String(this.purchases().length + 1).padStart(2, '0')}`,
      date: this.todayIso(),
      requestedBy: this.actorName(),
      status: 'Solicitada',
      ...input,
    };
    this.purchases.update(list => {
      const next = [req, ...list];
      saveState(`${P}purchases`, next);
      return next;
    });
    this.log('Compras', `Creó solicitud ${req.id}: ${req.itemName}.`, req.projectId);
    this.toast.show(`Solicitud ${req.id} registrada`);
  }

  advancePurchaseStatus(id: string, nextStatus: PurchaseStatus) {
    let target: PurchaseRequest | undefined;
    this.purchases.update(list => {
      const next = list.map(p => {
        if (p.id !== id) return p;
        target = { ...p, status: nextStatus, executedCost: nextStatus === 'Recibida' ? p.estimatedCost : p.executedCost };
        return target;
      });
      saveState(`${P}purchases`, next);
      return next;
    });
    if (target) {
      // Si es insumo de bodega y pasa a Recibida, también genera entrada en bodega
      if (nextStatus === 'Recibida' && target.supplyId) {
        this.addInventoryMovement({
          supplyId: target.supplyId,
          type: 'Entrada',
          quantity: target.quantity,
          note: `Recepción de compra ${target.id}`,
        });
      }
      this.log('Compras', `Solicitud ${target.id} pasó a ${nextStatus}.`, target.projectId);
      this.toast.show(`Compra ${target.id}: ${nextStatus}`);
    }
  }

  addExpense(input: Omit<Expense, 'id'>) {
    const exp: Expense = { id: `GA-${Date.now().toString().slice(-4)}`, ...input };
    this.expenses.update(list => {
      const next = [exp, ...list];
      saveState(`${P}expenses`, next);
      return next;
    });
    this.log('Costos', `Registró gasto (${exp.scope}): ${exp.description} por $${exp.amount}.`, exp.projectId);
    this.toast.show('Gasto registrado');
  }

  addBuyerPayment(buyerId: string, input: Omit<BuyerPayment, 'id' | 'state'>) {
    const pay: BuyerPayment = {
      id: `PG-${Date.now().toString().slice(-4)}`,
      state: 'Registrado',
      ...input,
    };
    let buyerProject: string | undefined;
    this.buyers.update(list => {
      const next = list.map(b => {
        if (b.id !== buyerId) return b;
        buyerProject = b.projectId;
        return { ...b, payments: [pay, ...b.payments] };
      });
      saveState(`${P}buyers`, next);
      return next;
    });
    this.log('Compradores', `Registró abono de $${pay.amount} (${pay.concept}).`, buyerProject);
    this.toast.show('Abono registrado (pendiente de verificación)');
  }

  verifyBuyerPayment(buyerId: string, paymentId: string) {
    this.buyers.update(list => {
      const next = list.map(b => {
        if (b.id !== buyerId) return b;
        return {
          ...b,
          payments: b.payments.map(p => p.id === paymentId ? { ...p, state: 'Verificado' as const } : p),
        };
      });
      saveState(`${P}buyers`, next);
      return next;
    });
    this.log('Compradores', `Verificó comprobante de pago ${paymentId}.`);
    this.toast.show('Pago verificado');
  }

  addContractChange(buyerId: string, input: Omit<ContractChange, 'id' | 'authorizedBy'>) {
    const ch: ContractChange = {
      id: `CM-${Date.now().toString().slice(-4)}`,
      authorizedBy: this.actorName(),
      ...input,
    };
    this.buyers.update(list => {
      const next = list.map(b => b.id === buyerId ? { ...b, changes: [ch, ...b.changes] } : b);
      saveState(`${P}buyers`, next);
      return next;
    });
    this.log('Compradores', `Registró modificación contractual: ${ch.reason}.`);
    this.toast.show('Cambio contractual guardado (original conservado)');
  }

  toggleBuyerDocument(buyerId: string, docId: string) {
    this.buyers.update(list => {
      const next = list.map(b => {
        if (b.id !== buyerId) return b;
        return {
          ...b,
          documents: b.documents.map(d => d.id === docId ? { ...d, received: !d.received, date: !d.received ? this.todayIso() : undefined } : d),
        };
      });
      saveState(`${P}buyers`, next);
      return next;
    });
  }

  updateBuyerProcedure(buyerId: string, patch: Partial<Buyer['procedure']>) {
    this.buyers.update(list => {
      const next = list.map(b => b.id === buyerId ? { ...b, procedure: { ...b.procedure, ...patch } } : b);
      saveState(`${P}buyers`, next);
      return next;
    });
    this.log('Compradores', `Actualizó trámite bancario / escritura del expediente ${buyerId}.`);
    this.toast.show('Estado de trámite actualizado');
  }

  addBuyerFromReservation(input: { name: string; idNumber: string; phone: string; email: string; unitId: string; downPayment: number }) {
    const unit = this.units().find(u => u.id === input.unitId);
    if (!unit) return;
    const buyer: Buyer = {
      id: `CO-${String(this.buyers().length + 1).padStart(2, '0')}`,
      name: input.name.trim(),
      idNumber: input.idNumber.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      projectId: unit.projectId,
      unitId: unit.id,
      reservationDate: this.todayIso(),
      initialPrice: unit.priceRef,
      downPayment: input.downPayment,
      changes: [],
      payments: [],
      documents: [
        { id: `DC-${Date.now()}-1`, name: 'Cédula y papeleta de votación', required: true, received: false },
        { id: `DC-${Date.now()}-2`, name: 'Promesa de compraventa firmada', required: true, received: false },
        { id: `DC-${Date.now()}-3`, name: 'Respaldo de ingresos', required: true, received: false },
      ],
      procedure: {
        bankName: 'Por definir',
        creditStatus: 'Sin iniciar',
        creditAmount: Math.max(0, unit.priceRef - input.downPayment),
        deedStatus: 'Pendiente',
        disbursementStatus: 'Pendiente',
        crmOrigin: `CRM Ventas · Reserva #${450 + this.buyers().length}`,
      },
    };
    this.buyers.update(list => {
      const next = [buyer, ...list];
      saveState(`${P}buyers`, next);
      return next;
    });
    this.units.update(list => {
      const next = list.map(u => u.id === unit.id ? { ...u, status: 'Reservada' as const } : u);
      saveState(`${P}units`, next);
      return next;
    });
    this.log('Compradores', `Abrió expediente para ${buyer.name} (${unit.code}).`, unit.projectId);
    this.toast.show(`Expediente abierto para ${buyer.name}`);
  }

  toggleUserActive(userId: string) {
    this.users.update(list => {
      const next = list.map(u => u.id === userId ? { ...u, active: !u.active } : u);
      saveState(`${P}users`, next);
      return next;
    });
    this.log('Ajustes', `Actualizó estado de usuario ${userId}.`);
    this.toast.show('Estado de usuario actualizado');
  }

  addUser(input: Omit<AppUser, 'id' | 'active'>) {
    const user: AppUser = { id: `US-${String(this.users().length + 1).padStart(2, '0')}`, active: true, ...input };
    this.users.update(list => {
      const next = [...list, user];
      saveState(`${P}users`, next);
      return next;
    });
    this.log('Ajustes', `Creó usuario ${user.name}.`);
    this.toast.show(`Usuario ${user.name} creado`);
  }

  resetDemoData() {
    clearAppStorage(P);
    this.projects.set(SEED_PROJECTS);
    this.units.set(SEED_UNITS);
    this.workers.set(SEED_WORKERS);
    this.workdays.set(SEED_WORKDAYS);
    this.epp.set(SEED_EPP);
    this.supplies.set(SEED_SUPPLIES);
    this.movements.set(SEED_MOVEMENTS);
    this.purchases.set(SEED_PURCHASES);
    this.expenses.set(SEED_EXPENSES);
    this.buyers.set(SEED_BUYERS);
    this.users.set(SEED_USERS);
    this.activity.set(SEED_ACTIVITY);
    this.toast.show('Datos restaurados al estado inicial', 'blue');
  }
}
