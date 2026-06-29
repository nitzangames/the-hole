import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHole, holeTier, growHole, canSwallow, radiusToArea, areaToRadius } from '../src/hole.js';
import { HOLE_START_RADIUS, TIER_THRESHOLDS } from '../src/constants.js';

test('createHole starts at start radius and can eat only the smallest props', () => {
  const h = createHole(HOLE_START_RADIUS);
  assert.equal(h.radius, HOLE_START_RADIUS);
  // At start the hole swallows tiny things (footprint < start radius) but not larger ones.
  assert.equal(canSwallow(h, { x: 0, z: 0, footprint: 0.3 }), true);   // e.g. a hydrant
  assert.equal(canSwallow(h, { x: 0, z: 0, footprint: 1.0 }), false);  // e.g. a big tree — must grow first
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

test('canSwallow requires the hole bigger than the object AND the object over it', () => {
  const h = createHole(2.2);
  h.x = 0; h.z = 0;
  assert.equal(canSwallow(h, { x: 0, z: 0, footprint: 0.9 }), true);  // hole bigger than object, on top
  assert.equal(canSwallow(h, { x: 0, z: 0, footprint: 3.0 }), false); // hole smaller than object's footprint
  assert.equal(canSwallow(h, { x: 10, z: 0, footprint: 0.3 }), false); // small enough but too far away
});

test('canSwallow reaches half a footprint past the rim so overhanging objects tip in', () => {
  const h = createHole(2.0); h.x = 0; h.z = 0;
  assert.equal(canSwallow(h, { x: 2.3, z: 0, footprint: 1.0 }), true);  // overhangs: 2.3 <= 2.0+0.5
  assert.equal(canSwallow(h, { x: 2.6, z: 0, footprint: 1.0 }), false); // beyond reach
});

test('canSwallow swallows as soon as the hole is bigger than the object (no tier gate)', () => {
  // Regression for the "hole clearly bigger than the tree but won't eat it" bug.
  const h = createHole(2.8); // visually large hole
  assert.equal(canSwallow(h, { x: 0, z: 0, footprint: 1.2 }), true); // bigtree-sized object falls in
});
