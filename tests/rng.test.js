import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, randRange, pick } from '../src/rng.js';

test('mulberry32 is deterministic for a given seed', () => {
  const a = mulberry32(12345), b = mulberry32(12345);
  assert.equal(a(), b());
  assert.equal(a(), b());
});

test('mulberry32 yields floats in [0,1)', () => {
  const r = mulberry32(7);
  for (let i = 0; i < 100; i++) { const v = r(); assert.ok(v >= 0 && v < 1); }
});

test('randRange stays within bounds', () => {
  const r = mulberry32(1);
  for (let i = 0; i < 100; i++) { const v = randRange(r, -5, 5); assert.ok(v >= -5 && v < 5); }
});

test('pick returns an element of the array deterministically', () => {
  const r = mulberry32(99);
  const arr = ['a', 'b', 'c', 'd'];
  assert.ok(arr.includes(pick(r, arr)));
});
