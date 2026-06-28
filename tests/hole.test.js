import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHole, holeTier, growHole, canSwallow, radiusToArea, areaToRadius } from '../src/hole.js';
import { HOLE_START_RADIUS, TIER_THRESHOLDS } from '../src/constants.js';

test('createHole starts at start radius and can eat tier 1', () => {
  const h = createHole(HOLE_START_RADIUS);
  assert.equal(h.radius, HOLE_START_RADIUS);
  assert.equal(holeTier(h.radius), 1);
});

test('holeTier increases with radius per thresholds', () => {
  assert.equal(holeTier(0.5), 0);
  assert.equal(holeTier(TIER_THRESHOLDS[2]), 2);
  assert.equal(holeTier(TIER_THRESHOLDS[5] + 1), 5);
});

test('area<->radius are inverses', () => {
  const r = 2.5;
  assert.ok(Math.abs(areaToRadius(radiusToArea(r)) - r) < 1e-9);
});

test('growHole raises targetRadius by accumulating area', () => {
  const h = createHole(1.3);
  const before = h.targetRadius;
  growHole(h, radiusToArea(2.0) - radiusToArea(1.3));
  assert.ok(h.targetRadius > before);
  assert.ok(Math.abs(h.targetRadius - 2.0) < 1e-6);
});

test('canSwallow requires both tier and distance', () => {
  const h = createHole(2.2); // tier 2
  h.x = 0; h.z = 0;
  assert.equal(canSwallow(h, { x: 0, z: 0, tier: 2, footprint: 0.9 }), true);  // in range, right tier
  assert.equal(canSwallow(h, { x: 0, z: 0, tier: 3, footprint: 0.9 }), false); // too high a tier
  assert.equal(canSwallow(h, { x: 10, z: 0, tier: 1, footprint: 0.3 }), false); // too far
});
