import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../types';
import { createBackupPayload, parseBackupPayload } from './backup';

const data = {
  vehicles: [],
  plans: [],
  records: [],
  settings: DEFAULT_SETTINGS,
};

test('createBackupPayload wraps data with app metadata', () => {
  const payload = createBackupPayload(data, '2026-03-01T10:00:00.000Z');
  assert.equal(payload.app, 'khodroyar');
  assert.equal(payload.version, 1);
  assert.deepEqual(payload.data, data);
});

test('parseBackupPayload accepts its own backup format', () => {
  const payload = createBackupPayload(data, '2026-03-01T10:00:00.000Z');
  assert.deepEqual(parseBackupPayload(JSON.stringify(payload)), data);
});

test('parseBackupPayload rejects unrelated JSON', () => {
  assert.throws(() => parseBackupPayload('{"hello":"world"}'), /پشتیبان/);
});

test('parseBackupPayload rejects malformed JSON', () => {
  assert.throws(() => parseBackupPayload('{bad'), /JSON/);
});