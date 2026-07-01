import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeObjects, clearedPct, selectCaptures } from '../src/world.js';
import { LEVELS } from '../src/levels.js';
import { createHole } from '../src/hole.js';
import { START_EXCLUSION } from '../src/constants.js';

test('placeObjects yields objects and is deterministic', () => {
  const def = LEVELS[0]; // city layout
  const a = placeObjects(def), b = placeObjects(def);
  assert.ok(a.total > 0);
  assert.equal(a.total, a.objects.length);
  assert.deepEqual(a.objects.map(o => [o.x, o.z]), b.objects.map(o => [o.x, o.z]));
});

test('a spawn-list def (scatter path) yields the right total', () => {
  // all shipped levels use layouts now; verify the scatter fallback with a synthetic def
  const def = { seed: 1, ground: 20, spawns: [{ type: 'hydrant', count: 5 }, { type: 'car', count: 3 }] };
  assert.equal(placeObjects(def).total, 8);
});

test('no object spawns inside the start exclusion zone or outside the ground', () => {
  const def = LEVELS[0];
  const { objects } = placeObjects(def);
  for (const o of objects) {
    assert.ok(Math.hypot(o.x, o.z) >= START_EXCLUSION, 'outside start zone');
    assert.ok(Math.abs(o.x) <= def.ground && Math.abs(o.z) <= def.ground, 'within ground');
  }
});

test('clearedPct reflects swallowed fraction', () => {
  const { objects } = placeObjects(LEVELS[0]);
  assert.equal(clearedPct(objects), 0);
  objects[0].alive = false; objects[1].alive = false;
  assert.ok(Math.abs(clearedPct(objects) - 2 / objects.length) < 1e-9);
});

test('selectCaptures returns only alive, in-range, eligible-tier objects', () => {
  const { objects } = placeObjects(LEVELS[0]);
  const o = objects.find(x => x.tier === 1);
  const hole = createHole(2.0); hole.x = o.x; hole.z = o.z; // sits on a tier-1 object
  const caps = selectCaptures(hole, objects);
  assert.ok(caps.includes(o));
  o.alive = false;
  assert.ok(!selectCaptures(hole, objects).includes(o));
});
