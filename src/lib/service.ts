import type { ServicePlan, ServiceRecord, Vehicle } from '../types';
import { addJalaliMonths, daysBetween, todayISO } from './jalali';

export type DueStatus = 'overdue' | 'soon' | 'ok';
export type OverdueReason = 'date' | 'mileage' | 'both';

export type PlanDueInfo = {
  status: DueStatus;
  nextDueDate?: string;
  nextDueMileage?: number;
  daysLeft?: number;
  kmLeft?: number;
  progress: number;
  overdueReason?: OverdueReason;
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export function getPlanDueInfo(plan: ServicePlan, vehicle: Vehicle, today = todayISO()): PlanDueInfo {
  const nextDueDate = plan.intervalMonths && plan.lastServiceDate
    ? addJalaliMonths(plan.lastServiceDate, plan.intervalMonths)
    : undefined;
  const nextDueMileage = plan.intervalKm && plan.lastServiceMileage !== undefined
    ? plan.lastServiceMileage + plan.intervalKm
    : undefined;

  const daysLeft = nextDueDate ? daysBetween(today, nextDueDate) : undefined;
  const kmLeft = nextDueMileage !== undefined ? nextDueMileage - vehicle.mileage : undefined;

  const dateOverdue = daysLeft !== undefined && daysLeft < 0;
  const mileageOverdue = kmLeft !== undefined && kmLeft < 0;
  const dateSoon = daysLeft !== undefined && daysLeft >= 0 && daysLeft <= plan.reminderDaysBefore;
  const mileageSoon = kmLeft !== undefined && kmLeft >= 0 && kmLeft <= plan.reminderKmBefore;

  let status: DueStatus = 'ok';
  if (dateOverdue || mileageOverdue) status = 'overdue';
  else if (dateSoon || mileageSoon) status = 'soon';

  let overdueReason: OverdueReason | undefined;
  if (dateOverdue && mileageOverdue) overdueReason = 'both';
  else if (dateOverdue) overdueReason = 'date';
  else if (mileageOverdue) overdueReason = 'mileage';

  let mileageProgress = 0;
  if (plan.intervalKm && plan.lastServiceMileage !== undefined) {
    mileageProgress = (vehicle.mileage - plan.lastServiceMileage) / plan.intervalKm;
  }

  let dateProgress = 0;
  if (plan.intervalMonths && plan.lastServiceDate && nextDueDate) {
    const total = daysBetween(plan.lastServiceDate, nextDueDate);
    const elapsed = daysBetween(plan.lastServiceDate, today);
    dateProgress = total > 0 ? elapsed / total : 0;
  }

  return {
    status,
    nextDueDate,
    nextDueMileage,
    daysLeft,
    kmLeft,
    progress: clamp01(Math.max(mileageProgress, dateProgress)),
    overdueReason,
  };
}

export function getVehicleSummary(plans: ServicePlan[], vehicle: Vehicle, today = todayISO()) {
  const summary = { total: plans.length, overdue: 0, soon: 0, ok: 0 };
  for (const plan of plans) {
    summary[getPlanDueInfo(plan, vehicle, today).status] += 1;
  }
  return summary;
}

export function sortPlansByUrgency(plans: ServicePlan[], vehicle: Vehicle, today = todayISO()) {
  const rank: Record<DueStatus, number> = { overdue: 0, soon: 1, ok: 2 };
  return [...plans].sort((a, b) => {
    const aInfo = getPlanDueInfo(a, vehicle, today);
    const bInfo = getPlanDueInfo(b, vehicle, today);
    if (rank[aInfo.status] !== rank[bInfo.status]) return rank[aInfo.status] - rank[bInfo.status];
    const aRemaining = Math.min(aInfo.daysLeft ?? 99999, (aInfo.kmLeft ?? 999999) / 50);
    const bRemaining = Math.min(bInfo.daysLeft ?? 99999, (bInfo.kmLeft ?? 999999) / 50);
    return aRemaining - bRemaining;
  });
}

export type CompleteServiceInput = {
  date: string;
  mileage: number;
  cost: number;
  notes?: string;
  now?: string;
  recordId: string;
};

export function completeServicePlan(
  plan: ServicePlan,
  vehicle: Vehicle,
  input: CompleteServiceInput,
): { plan: ServicePlan; vehicle: Vehicle; record: ServiceRecord } {
  const record: ServiceRecord = {
    id: input.recordId,
    vehicleId: vehicle.id,
    planId: plan.id,
    title: plan.title,
    date: input.date,
    mileage: input.mileage,
    cost: input.cost,
    notes: input.notes,
    createdAt: input.now ?? input.date,
    previousLastServiceDate: plan.lastServiceDate,
    previousLastServiceMileage: plan.lastServiceMileage,
  };

  return {
    record,
    plan: {
      ...plan,
      lastServiceDate: input.date,
      lastServiceMileage: input.mileage,
      baselineLastServiceDate: plan.baselineLastServiceDate ?? plan.lastServiceDate,
      baselineLastServiceMileage: plan.baselineLastServiceMileage ?? plan.lastServiceMileage,
    },
    vehicle: {
      ...vehicle,
      mileage: Math.max(vehicle.mileage, input.mileage),
      mileageUpdatedAt: input.mileage >= vehicle.mileage ? input.date : vehicle.mileageUpdatedAt,
    },
  };
}

export const SERVICE_PRESETS = [
  { title: 'تعویض روغن موتور', icon: 'oil', intervalKm: 5000, intervalMonths: 6 },
  { title: 'فیلتر روغن', icon: 'filter', intervalKm: 10000, intervalMonths: 12 },
  { title: 'فیلتر هوا', icon: 'air', intervalKm: 15000, intervalMonths: 12 },
  { title: 'فیلتر کابین', icon: 'air', intervalKm: 10000, intervalMonths: 12 },
  { title: 'شمع‌ها', icon: 'spark', intervalKm: 30000, intervalMonths: 24 },
  { title: 'لنت ترمز', icon: 'brake', intervalKm: 30000, intervalMonths: undefined },
  { title: 'روغن ترمز', icon: 'brake', intervalKm: 40000, intervalMonths: 24 },
  { title: 'ضدیخ', icon: 'coolant', intervalKm: 50000, intervalMonths: 24 },
  { title: 'روغن گیربکس', icon: 'gearbox', intervalKm: 60000, intervalMonths: 48 },
  { title: 'تسمه تایم', icon: 'belt', intervalKm: 100000, intervalMonths: 60 },
  { title: 'لاستیک‌ها', icon: 'tire', intervalKm: 50000, intervalMonths: undefined },
  { title: 'باتری', icon: 'battery', intervalKm: undefined, intervalMonths: 24 },
  { title: 'هم‌محوری و بالانس', icon: 'alignment', intervalKm: 10000, intervalMonths: 12 },
] as const;