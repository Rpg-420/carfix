import type { AppData, ServicePlan, ServiceRecord, Vehicle } from '../types';
import { DEFAULT_SETTINGS } from '../types';
import { addJalaliMonths, parseISODate, toISODate, todayISO } from './jalali';

function daysAgo(days: number): string {
  const date = parseISODate(todayISO());
  date.setDate(date.getDate() - days);
  return toISODate(date);
}

export function createSampleData(): AppData {
  const today = todayISO();
  const vehicle: Vehicle = {
    id: 'sample-vehicle-1',
    name: 'پژو ۲۰۶',
    model: 'تیپ ۲',
    plate: '12ب345-11',
    mileage: 84500,
    mileageUpdatedAt: today,
    createdAt: daysAgo(240),
    color: '#F4A62A',
  };

  const plans: ServicePlan[] = [
    {
      id: 'sample-plan-oil',
      vehicleId: vehicle.id,
      title: 'تعویض روغن موتور',
      icon: 'oil',
      intervalKm: 5000,
      intervalMonths: 6,
      lastServiceDate: addJalaliMonths(today, -4),
      lastServiceMileage: 82000,
      reminderDaysBefore: 14,
      reminderKmBefore: 1000,
      notes: 'روغن ۵W-40 synthetic',
      createdAt: daysAgo(120),
    },
    {
      id: 'sample-plan-filter',
      vehicleId: vehicle.id,
      title: 'فیلتر روغن و هوا',
      icon: 'filter',
      intervalKm: 10000,
      intervalMonths: 12,
      lastServiceDate: addJalaliMonths(today, -8),
      lastServiceMileage: 79000,
      reminderDaysBefore: 14,
      reminderKmBefore: 1000,
      createdAt: daysAgo(240),
    },
    {
      id: 'sample-plan-tire',
      vehicleId: vehicle.id,
      title: 'لاستیک‌ها',
      icon: 'tire',
      intervalKm: 25000,
      lastServiceDate: addJalaliMonths(today, -14),
      lastServiceMileage: 60000,
      reminderDaysBefore: 14,
      reminderKmBefore: 1000,
      createdAt: daysAgo(240),
    },
    {
      id: 'sample-plan-battery',
      vehicleId: vehicle.id,
      title: 'باتری',
      icon: 'battery',
      intervalMonths: 24,
      lastServiceDate: addJalaliMonths(today, -26),
      reminderDaysBefore: 30,
      reminderKmBefore: 1000,
      createdAt: daysAgo(240),
    },
    {
      id: 'sample-plan-brake',
      vehicleId: vehicle.id,
      title: 'لنت ترمز جلو',
      icon: 'brake',
      intervalKm: 30000,
      lastServiceMileage: 70000,
      reminderDaysBefore: 14,
      reminderKmBefore: 1500,
      createdAt: daysAgo(240),
    },
  ];

  const records: ServiceRecord[] = [
    {
      id: 'sample-record-1',
      vehicleId: vehicle.id,
      planId: 'sample-plan-oil',
      title: 'تعویض روغن موتور',
      date: addJalaliMonths(today, -4),
      mileage: 82000,
      cost: 1850000,
      notes: 'روغن ۵W-40 synthetic + فیلتر',
      createdAt: addJalaliMonths(today, -4),
    },
    {
      id: 'sample-record-2',
      vehicleId: vehicle.id,
      title: 'تنظیم موتور و شمع',
      date: daysAgo(12),
      mileage: 84200,
      cost: 950000,
      createdAt: daysAgo(12),
    },
    {
      id: 'sample-record-3',
      vehicleId: vehicle.id,
      title: 'هم‌محوری و بالانس',
      date: daysAgo(65),
      mileage: 81500,
      cost: 780000,
      createdAt: daysAgo(65),
    },
  ];

  return {
    vehicles: [vehicle],
    plans: plans.map((plan) => ({
      ...plan,
      baselineLastServiceDate: plan.lastServiceDate,
      baselineLastServiceMileage: plan.lastServiceMileage,
    })),
    records,
    settings: { ...DEFAULT_SETTINGS },
  };
}
