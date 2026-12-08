import type { AppData, ServicePlan, ServiceRecord } from '../types';

function byChronology(a: ServiceRecord, b: ServiceRecord): number {
  return a.date.localeCompare(b.date)
    || a.createdAt.localeCompare(b.createdAt)
    || a.mileage - b.mileage;
}

/**
 * Rebuilds a plan's current baseline from its service history.
 * If no records remain, restores the baseline captured before the first
 * completion (when available).
 */
export function recomputePlanBaseline(plan: ServicePlan, records: ServiceRecord[]): ServicePlan {
  const related = records
    .filter((record) => record.planId === plan.id)
    .sort(byChronology);

  if (related.length > 0) {
    const latest = related[related.length - 1];
    return {
      ...plan,
      lastServiceDate: latest.date,
      lastServiceMileage: latest.mileage,
    };
  }

  if (plan.baselineLastServiceDate !== undefined || plan.baselineLastServiceMileage !== undefined) {
    return {
      ...plan,
      lastServiceDate: plan.baselineLastServiceDate,
      lastServiceMileage: plan.baselineLastServiceMileage,
    };
  }

  return plan;
}

function recomputePlans(plans: ServicePlan[], records: ServiceRecord[], planIds: Set<string>): ServicePlan[] {
  if (planIds.size === 0) return plans;
  return plans.map((plan) => planIds.has(plan.id) ? recomputePlanBaseline(plan, records) : plan);
}

function bumpVehicleMileage(data: AppData, vehicleId: string, mileage: number, date: string): AppData['vehicles'] {
  return data.vehicles.map((vehicle) => {
    if (vehicle.id !== vehicleId || mileage <= vehicle.mileage) return vehicle;
    return { ...vehicle, mileage, mileageUpdatedAt: date };
  });
}

export function applyRecordAdd(data: AppData, record: ServiceRecord): AppData {
  const records = [record, ...data.records];
  const planIds = new Set(record.planId ? [record.planId] : []);
  return {
    ...data,
    records,
    plans: recomputePlans(data.plans, records, planIds),
    vehicles: bumpVehicleMileage(data, record.vehicleId, record.mileage, record.date),
  };
}

export function applyRecordUpdate(
  data: AppData,
  id: string,
  patch: Partial<Omit<ServiceRecord, 'id' | 'createdAt'>>,
): AppData {
  const existing = data.records.find((record) => record.id === id);
  if (!existing) return data;

  const updated: ServiceRecord = { ...existing, ...patch, id: existing.id, createdAt: existing.createdAt };
  const records = data.records.map((record) => record.id === id ? updated : record);
  const planIds = new Set<string>();
  if (existing.planId) planIds.add(existing.planId);
  if (updated.planId) planIds.add(updated.planId);

  return {
    ...data,
    records,
    plans: recomputePlans(data.plans, records, planIds),
    vehicles: bumpVehicleMileage(data, updated.vehicleId, updated.mileage, updated.date),
  };
}

export function applyRecordDelete(data: AppData, id: string): AppData {
  const existing = data.records.find((record) => record.id === id);
  if (!existing) return data;

  const records = data.records.filter((record) => record.id !== id);
  const planIds = new Set(existing.planId ? [existing.planId] : []);
  return {
    ...data,
    records,
    plans: recomputePlans(data.plans, records, planIds),
  };
}
