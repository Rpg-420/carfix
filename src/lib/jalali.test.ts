import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addJalaliMonths,
  formatJalali,
  formatJalaliNumeric,
  jalaliMonthLength,
  toGregorian,
  toJalali,
} from './jalali';

test('toJalali converts a known Gregorian date', () => {
  assert.deepEqual(toJalali(new Date(2026, 2, 21)), { jy: 1405, jm: 1, jd: 1 });
});

test('toGregorian converts a known Jalali date', () => {
  const date = toGregorian(1405, 1, 1);
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 2);
  assert.equal(date.getDate(), 21);
});

test('formatJalali renders Persian month and digits', () => {
  assert.equal(formatJalali(new Date(2026, 2, 21)), '۱ فروردین ۱۴۰۵');
});

test('formatJalaliNumeric pads month and day', () => {
  assert.equal(formatJalaliNumeric(new Date(2026, 2, 21)), '۱۴۰۵/۰۱/۰۱');
});

test('jalaliMonthLength handles leap Esfand', () => {
  assert.equal(jalaliMonthLength(1403, 12), 30);
  assert.equal(jalaliMonthLength(1404, 12), 29);
});

test('addJalaliMonths adds six Persian months', () => {
  assert.equal(addJalaliMonths('2026-03-21', 6), '2026-09-23');
});

test('addJalaliMonths clamps day at the destination month length', () => {
  // ۳۰ اسفند ۱۴۰۳ + ۱۲ ماه = ۲۹ اسفند ۱۴۰۴
  assert.equal(addJalaliMonths('2025-03-20', 12), '2026-03-20');
});