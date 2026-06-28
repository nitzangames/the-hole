import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drainImpulse } from '../src/drain.js';

test('drainImpulse points from the body toward the sink', () => {
  // body at origin, sink straight below
  const v = drainImpulse(0, 0, 0, 0, -4, 0, 10);
  assert.ok(Math.abs(v.x) < 1e-9 && Math.abs(v.z) < 1e-9);
  assert.ok(v.y < 0); // pulled downward
});

test('drainImpulse magnitude equals strength', () => {
  const v = drainImpulse(3, 1, -2, 0, -4, 0, 12);
  const mag = Math.hypot(v.x, v.y, v.z);
  assert.ok(Math.abs(mag - 12) < 1e-6);
});

test('drainImpulse pulls horizontally toward the hole centre', () => {
  // body offset in +x from the sink under the hole -> impulse has -x component
  const v = drainImpulse(5, 1, 0, 0, -4, 0, 10);
  assert.ok(v.x < 0);
});

test('drainImpulse is safe when body sits exactly on the sink', () => {
  const v = drainImpulse(0, -4, 0, 0, -4, 0, 10);
  assert.ok(Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z));
});
