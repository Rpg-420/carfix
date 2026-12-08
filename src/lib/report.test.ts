import test from 'node:test';
import assert from 'node:assert/strict';
import type { ServiceRecord, Vehicle } from '../types';
import { buildHistoryCsv, buildHistoryHtml } from './report';

const vehicle: Vehicle = {
  id: 'v1',
  name: 'پژو ۲۰۶',
  mileage: 90000,
  mileageUpdatedAt: '2026-03-01',
  createdAt: '2026-01-01',
};

const records: ServiceRecord[] = [
  {
    id: 'r1',
    vehicleId: 'v1',
    title: 'تعویض روغن، فیلتر',
    date: '2026-03-01',
    mileage: 84500,
    cost: 2500000,
    notes: 'روغن "synthetic"',
    shopName: 'تعمیرگاه中央',
    createdAt: '2026-03-01',
  },
];

test('buildHistoryCsv writes a UTF-8 BOM, headers and escaped values', () => {
  const csv = buildHistoryCsv(vehicle, records);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /"عنوان","خودرو","تاریخ","کیلومتر"/);
  assert.match(csv, /"تعویض روغن، فیلتر"/);
  assert.match(csv, /"روغن ""synthetic"""/);
  assert.match(csv, /2500000/);
});

test('buildHistoryHtml renders rtl table rows and attachment images', () => {
  const html = buildHistoryHtml(vehicle, records, { r1: ['data:image/jpeg;base64,abc'] });
  assert.match(html, /dir="rtl"/);
  assert.match(html, /تعویض روغن، فیلتر/);
  assert.match(html, /data:image\/jpeg;base64,abc/);
});
