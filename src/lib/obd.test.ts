import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDtcs, parseRpm, parseSpeed, parseVin } from './obdProtocol';

test('parseVin decodes a multi-line mode 09 response', () => {
  const raw = '014\r0: 49 02 01 31 47 31\r1: 4A 43 35 34 34 34\r2: 52 37 32 35 32 33 34 35\r>';
  assert.equal(parseVin(raw), '1G1JC5444R7252345');
});

test('parseDtcs decodes stored diagnostic trouble codes', () => {
  assert.deepEqual(parseDtcs('43 01 33 00 00 00 00\r>'), ['P0133']);
  assert.deepEqual(parseDtcs('43 01 01 02 03 00 00\r>'), ['P0101', 'P0203']);
});

test('parseRpm and parseSpeed decode live data', () => {
  assert.equal(parseRpm('41 0C 1A F8\r>'), 1726);
  assert.equal(parseSpeed('41 0D 3C\r>'), 60);
});
