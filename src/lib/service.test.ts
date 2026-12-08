import test from 'node:test';
import assert from 'node:assert/strict';
import type { ServicePlan, Vehicle } from '../types';
import { completeServicePlan, getPlanDueInfo, getVehicleSummary } from './service';

const vehicle: Vehicle = {
  id: 'v1',
  name: 'پژو ۲۰۶',
  model: 'تیپ ۲',
  plate: '12ب345-11',
  mileage: 84500,
  mileageUpdatedAt: '2026-03-01',
  createdAt: '2026-01-01',
};

const basePlan: ServicePlan = {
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

test('getPlanDueInfo calculates both next due thresholds', () => {
  const info = getPlanDueInfo(basePlan, vehicle, '2026-03-01');
  assert.equal(info.nextDueMileage, 85000);
  assert.equal(info.kmLeft, 500);
  assert.equal(info.status, 'soon');
  assert.equal(info.nextDueDate, '2026-07-02');
});

test('getPlanDueInfo marks a plan overdue when mileage passes first', () => {
  const info = getPlanDueInfo(basePlan, { ...vehicle, mileage: 85500 }, '2026-03-01');
  assert.equal(info.status, 'overdue');
  assert.equal(info.kmLeft, -500);
  assert.equal(info.overdueReason, 'mileage');
});

test('getPlanDueInfo marks a plan overdue when date passes first', () => {
  const info = getPlanDueInfo(basePlan, vehicle, '2026-08-01');
  assert.equal(info.status, 'overdue');
  assert.ok((info.daysLeft ?? 0) < 0);
  assert.equal(info.overdueReason, 'date');
});

test('getPlanDueInfo reports elapsed mileage progress', () => {
  const info = getPlanDueInfo(basePlan, vehicle, '2026-03-01');
  assert.equal(info.progress, 0.9);
});

test('completeServicePlan creates a record and advances both baselines', () => {
  const result = completeServicePlan(basePlan, vehicle, {
    date: '2026-03-01',
    mileage: 84500,
    cost: 2500000,
    notes: 'روغن ۵هزار synthetic',
    now: '2026-03-01',
    recordId: 'r1',
  });

  assert.equal(result.record.planId, 'p1');
  assert.equal(result.record.cost, 2500000);
  assert.equal(result.plan.lastServiceDate, '2026-03-01');
  assert.equal(result.plan.lastServiceMileage, 84500);
  assert.equal(result.plan.lastServiceDate, '2026-03-01');
  assert.equal(result.vehicle.mileage, 84500);
  assert.equal(getPlanDueInfo(result.plan, result.vehicle, '2026-03-01').nextDueMileage, 89500);
});

test('getVehicleSummary counts overdue and soon plans', () => {
  const overdue: ServicePlan = { ...basePlan, id: 'p2', lastServiceMileage: 70000 };
  const soon: ServicePlan = { ...basePlan, id: 'p3', lastServiceMileage: 80500 };
  const ok: ServicePlan = { ...basePlan, id: 'p4', lastServiceMileage: 84000, intervalKm: 10000 };
  const summary = getVehicleSummary([basePlan, overdue, soon, ok], vehicle, '2026-03-01');
  assert.equal(summary.overdue, 1);
  assert.equal(summary.soon, 2);
  assert.equal(summary.ok, 1);
  assert.equal(summary.total, 4);
});