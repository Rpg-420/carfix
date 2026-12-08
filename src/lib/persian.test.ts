import test from 'node:test';
import assert from 'node:assert/strict';
import { en, fa, faNumber, formatToman, parseLocalizedNumber } from './persian';

test('fa converts Latin digits to Persian digits', () => {
  assert.equal(fa(1405), '۱۴۰۵');
  assert.equal(fa('12abc34'), '۱۲abc۳۴');
});

test('en normalizes Persian and Arabic digits', () => {
  assert.equal(en('۱۴۰۵/۰۶/۲۵'), '1405/06/25');
  assert.equal(en('٨٤٥٠٠'), '84500');
});

test('faNumber groups thousands with Persian separator', () => {
  assert.equal(faNumber(12450000), '۱۲٬۴۵۰٬۰۰۰');
});

test('formatToman appends the currency unit', () => {
  assert.equal(formatToman(2500000), '۲٬۵۰۰٬۰۰۰ تومان');
});

test('parseLocalizedNumber accepts Persian digits and separators', () => {
  assert.equal(parseLocalizedNumber('۸۴٬۵۰۰'), 84500);
  assert.equal(parseLocalizedNumber('12,500'), 12500);
  assert.equal(parseLocalizedNumber(''), 0);
});