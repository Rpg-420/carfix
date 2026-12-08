import type { ServicePlan, ServiceRecord, Vehicle } from '../types';
import { addDaysISO, daysBetween, todayISO } from './jalali';

export type MileagePrediction = {
  dailyKm: number;
  daysLeft: number;
  date: string;
  nextDueMileage: number;
};

export function estimateDailyKm(vehicle: Vehicle, records: ServiceRecord[]): number | undefined {
  const history = records
    .filter((record) => record.vehicleId === vehicle.id && record.mileage > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  if (history.length < 2) return undefined;
  const first = history[0];
  const last = history[history.length - 1];
  const days = daysBetween(first.date, last.date);
  if (days < 1 || last.mileage <= first.mileage) return undefined;
  return (last.mileage - first.mileage) / days;
}

export function predictMileageDue(
  plan: ServicePlan,
  vehicle: Vehicle,
  records: ServiceRecord[],
  today = todayISO(),
): MileagePrediction | undefined {
  if (!plan.intervalKm || plan.lastServiceMileage === undefined) return undefined;
  const dailyKm = estimateDailyKm(vehicle, records);
  if (!dailyKm || dailyKm <= 0) return undefined;

  const nextDueMileage = plan.lastServiceMileage + plan.intervalKm;
  const remaining = nextDueMileage - vehicle.mileage;
  const daysLeft = remaining <= 0 ? 0 : Math.ceil(remaining / dailyKm);
  return {
    dailyKm,
    daysLeft,
    date: addDaysISO(today, daysLeft),
    nextDueMileage,
  };
}
