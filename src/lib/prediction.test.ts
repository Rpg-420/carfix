import test from 'node:test';
import assert from 'node:assert/strict';
import type { ServicePlan, ServiceRecord, Vehicle } from '../types';
import { estimateDailyKm, predictMileageDue } from './prediction';

const vehicle: Vehicle = {
  id: 'v1',
  name: 'پژو ۲۰۶',
  mileage: 90000,
  mileageUpdatedAt: '2026-03-01',
  createdAt: '2026-01-01',
};

const plan: ServicePlan = {
  id: 'p1',
  vehicleId: 'v1',
  title: 'تعویض روغن',
  intervalKm: 10000,
  lastServiceDate: '2026-01-01',
  lastServiceMileage: 85000,
  reminderDaysBefore: 30,
  reminderKmBefore: 1000,
  createdAt: '2026-01-01',
};

const records: ServiceRecord[] = [
  { id: 'r1', vehicleId: 'v1', title: 'سرویس', date: '2026-01-01', mileage: 80000, cost: 0, createdAt: '2026-01-01' },
  { id: 'r2', vehicleId: 'v1', title: 'سرویس', date: '2026-03-01', mileage: 90000, cost: 0, createdAt: '2026-03-01' },
];

test('estimateDailyKm uses the first and last mileage records', () => {
  const daily = estimateDailyKm(vehicle, records);
  assert.ok(daily !== undefined);
  assert.ok(Math.abs(daily - 10000 / 59) < 0.001);
});

test('estimateDailyKm returns undefined without enough history', () => {
  assert.equal(estimateDailyKm(vehicle, [records[0]]), undefined);
});

test('predictMileageDue estimates days and date from current mileage', () => {
  const prediction = predictMileageDue(plan, vehicle, records, '2026-03-01');
  assert.ok(prediction);
  assert.equal(prediction.daysLeft, 30);
  assert.equal(prediction.date, '2026-03-31');
});
