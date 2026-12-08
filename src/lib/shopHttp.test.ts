import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppData } from '../types';
import { handleShopRequest, utf8Length } from './shopHttp';

const data: AppData = {
  vehicles: [{ id: 'v1', name: 'پژو ۲۰۶', mileage: 84500, mileageUpdatedAt: '2026-03-01', createdAt: '2026-01-01' }],
  plans: [],
  records: [],
  settings: { notificationsEnabled: true, defaultReminderDays: 14, defaultReminderKm: 1000 },
};

test('handleShopRequest serves the repair form', () => {
  const result = handleShopRequest('GET /abc123 HTTP/1.1\r\nHost: local\r\n\r\n', 'abc123', data, () => undefined);
  assert.ok(result);
  assert.match(result, /200 OK/);
  assert.match(result, /پنل تعمیرگاه/);
  assert.match(result, /پژو ۲۰۶/);
});

test('handleShopRequest waits for the full POST body', () => {
  const body = 'vehicleId=v1&title=test';
  const raw = `POST /abc123/record HTTP/1.1\r\nHost: local\r\nContent-Length: ${utf8Length(body) + 10}\r\n\r\n${body}`;
  assert.equal(handleShopRequest(raw, 'abc123', data, () => undefined), undefined);
});

test('handleShopRequest adds a shop record from the browser form', () => {
  const body = new URLSearchParams({
    vehicleId: 'v1',
    title: 'تعویض روغن',
    date: '2026-03-01',
    mileage: '84500',
    cost: '2500000',
    shopName: 'تعمیرگاه中央',
    notes: 'فیلتر هم تعویض شد',
  }).toString();
  const raw = `POST /abc123/record HTTP/1.1\r\nHost: local\r\nContent-Length: ${utf8Length(body)}\r\n\r\n${body}`;
  let captured: Record<string, unknown> | undefined;
  const result = handleShopRequest(raw, 'abc123', data, (record) => { captured = record as Record<string, unknown>; });
  assert.ok(result);
  assert.match(result, /200 OK/);
  assert.equal(captured?.title, 'تعویض روغن');
  assert.equal(captured?.shopName, 'تعمیرگاه中央');
  assert.equal(captured?.source, 'shop');
  assert.equal(captured?.cost, 2500000);
});
