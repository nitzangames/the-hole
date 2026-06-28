import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeSteer } from '../src/input.js';

test('drags within the dead zone produce no movement', () => {
  const s = computeSteer(3, -2, 8, 60);
  assert.equal(s.mag, 0); assert.equal(s.sx, 0); assert.equal(s.sz, 0);
});

test('a rightward drag steers +x, a downward drag steers +z', () => {
  const right = computeSteer(60, 0, 8, 60);
  assert.ok(right.sx > 0.9 && Math.abs(right.sz) < 1e-6);
  const down = computeSteer(0, 60, 8, 60);
  assert.ok(down.sz > 0.9 && Math.abs(down.sx) < 1e-6);
});

test('magnitude saturates at 1 beyond maxLen', () => {
  const s = computeSteer(600, 0, 8, 60);
  assert.ok(Math.abs(s.mag - 1) < 1e-9);
});
