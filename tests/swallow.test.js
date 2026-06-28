import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startCapture, stepCapture, captureTransform, CAPTURE_DURATION } from '../src/swallow.js';

test('capture progresses from 0 to 1 over CAPTURE_DURATION', () => {
  const hole = { x: 0, z: 0, radius: 2 };
  const c = startCapture({ x: 3, z: 0 }, hole);
  assert.equal(stepCapture(c, hole, 0), 0);
  const p = stepCapture(c, hole, CAPTURE_DURATION);
  assert.ok(Math.abs(p - 1) < 1e-9);
});

test('transform sucks the object toward hole center, sinks and shrinks', () => {
  const hole = { x: 0, z: 0, radius: 2 };
  const c = startCapture({ x: 4, z: 0 }, hole);
  const start = captureTransform(c, hole, 0);
  const end = captureTransform(c, hole, 1);
  assert.ok(Math.abs(end.x) < Math.abs(start.x), 'pulled toward center x');
  assert.ok(end.y < start.y, 'sinks below start');
  assert.ok(end.scale < start.scale, 'shrinks');
});
