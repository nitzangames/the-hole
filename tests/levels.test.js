import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import { OBJECT_TYPES } from '../src/objects.js';
import { placeObjects } from '../src/world.js';

test('there are exactly 20 levels with unique ids', () => {
  assert.equal(LEVELS.length, 20);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, 20);
});

test('the campaign covers all six themes', () => {
  const layouts = new Set(LEVELS.map(l => l.layout));
  for (const t of ['grid', 'park', 'farm', 'beach', 'winter', 'desert']) {
    assert.ok(layouts.has(t), `theme ${t} present`);
  }
});

test('each level is well-formed', () => {
  for (const l of LEVELS) {
    assert.ok(l.time > 0, `${l.id} time`);
    assert.ok(l.ground > 0, `${l.id} ground`);
    assert.ok(l.stars.three > l.stars.two && l.stars.two >= 0, `${l.id} star cutoffs`);
    // a level is defined either by a named layout or by a spawn list
    if (l.layout) {
      assert.equal(typeof l.layout, 'string', `${l.id} layout`);
    } else {
      assert.ok(l.spawns.length > 0, `${l.id} spawns`);
      for (const s of l.spawns) {
        assert.ok(OBJECT_TYPES[s.type], `${l.id} spawn type ${s.type} exists`);
        assert.ok(s.count > 0, `${l.id} spawn count`);
      }
    }
    // whichever path, it must actually produce objects
    assert.ok(placeObjects(l).total > 0, `${l.id} produces objects`);
  }
});

test('the suburban first level has no towers; the skyline finale does', () => {
  const placedTypes = l => new Set(placeObjects(l).objects.map(o => o.type));
  assert.ok(!placedTypes(LEVELS[0]).has('tower'));               // level 1: houses only
  assert.ok(placedTypes(LEVELS[LEVELS.length - 1]).has('tower')); // finale: skyline
});
