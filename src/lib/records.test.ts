import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppData, ServicePlan, ServiceRecord, Vehicle } from '../types';
import { completeServicePlan } from './service';
import { applyRecordDelete, applyRecordUpdate, recomputePlanBaseline } from './records';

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
  intervalKm: 5000,
  intervalMonths: 6,
  lastServiceDate: '2026-01-01',
  lastServiceMileage: 80000,
  reminderDaysBefore: 30,
  reminderKmBefore: 1000,
  createdAt: '2026-01-01',
};

const firstRecord: ServiceRecord = {
  id: 'r1',
  vehicleId: 'v1',
  planId: 'p1',
  title: 'تعویض روغن',
  date: '2026-03-01',
  mileage: 84500,
  cost: 2500000,
  createdAt: '2026-03-01',
  previousLastServiceDate: '2026-01-01',
  previousLastServiceMileage: 80000,
};

const data: AppData = {
  vehicles: [vehicle],
  plans: [{ ...plan, lastServiceDate: '2026-03-01', lastServiceMileage: 84500, baselineLastServiceDate: '2026-01-01', baselineLastServiceMileage: 80000 }],
  records: [firstRecord],
  settings: { notificationsEnabled: true, defaultReminderDays: 14, defaultReminderKm: 1000 },
};

test('completeServicePlan captures the baseline before the first completion', () => {
  const result = completeServicePlan(plan, vehicle, {
    date: '2026-03-01', mileage: 84500, cost: 1000, recordId: 'r1', now: '2026-03-01',
  });
  assert.equal(result.record.previousLastServiceDate, '2026-01-01');
  assert.equal(result.record.previousLastServiceMileage, 80000);
  assert.equal(result.plan.baselineLastServiceDate, '2026-01-01');
  assert.equal(result.plan.baselineLastServiceMileage, 80000);
});

test('applyRecordUpdate edits the record and recomputes the plan baseline', () => {
  const next = applyRecordUpdate(data, 'r1', { date: '2026-04-01', mileage: 86000, cost: 3000000 });
  assert.equal(next.records[0].cost, 3000000);
  assert.equal(next.plans[0].lastServiceDate, '2026-04-01');
  assert.equal(next.plans[0].lastServiceMileage, 86000);
  assert.equal(next.vehicles[0].mileage, 90000, 'vehicle mileage never decreases');
});

test('applyRecordUpdate raises vehicle mileage when the edited record is higher', () => {
  const next = applyRecordUpdate(data, 'r1', { mileage: 95000 });
  assert.equal(next.vehicles[0].mileage, 95000);
});

test('applyRecordDelete restores the pre-record baseline when the last record is removed', () => {
  const next = applyRecordDelete(data, 'r1');
  assert.equal(next.records.length, 0);
  assert.equal(next.plans[0].lastServiceDate, '2026-01-01');
  assert.equal(next.plans[0].lastServiceMileage, 80000);
});

test('recomputePlanBaseline picks the newest remaining record', () => {
  const second: ServiceRecord = { ...firstRecord, id: 'r2', date: '2026-05-01', mileage: 88000, createdAt: '2026-05-01' };
  const planWithRecords = { ...data.plans[0], lastServiceDate: '2026-05-01', lastServiceMileage: 88000 };
  const result = recomputePlanBaseline(planWithRecords, [firstRecord, second]);
  assert.equal(result.lastServiceDate, '2026-05-01');
  assert.equal(result.lastServiceMileage, 88000);
  const afterDelete = recomputePlanBaseline(planWithRecords, [firstRecord]);
  assert.equal(afterDelete.lastServiceDate, '2026-03-01');
  assert.equal(afterDelete.lastServiceMileage, 84500);
});
