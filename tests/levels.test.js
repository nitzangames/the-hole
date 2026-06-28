import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import { OBJECT_TYPES } from '../src/objects.js';

test('there are exactly 5 levels with unique ids', () => {
  assert.equal(LEVELS.length, 5);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, 5);
});

test('each level is well-formed', () => {
  for (const l of LEVELS) {
    assert.ok(l.time > 0, `${l.id} time`);
    assert.ok(l.ground > 0, `${l.id} ground`);
    assert.ok(l.spawns.length > 0, `${l.id} spawns`);
    assert.ok(l.stars.three > l.stars.two && l.stars.two >= 0, `${l.id} star cutoffs`);
    for (const s of l.spawns) {
      assert.ok(OBJECT_TYPES[s.type], `${l.id} spawn type ${s.type} exists`);
      assert.ok(s.count > 0, `${l.id} spawn count`);
    }
  }
});

test('difficulty escalates: object counts grow and only the last level has towers', () => {
  const total = l => l.spawns.reduce((n, s) => n + s.count, 0);
  assert.ok(total(LEVELS[4]) > total(LEVELS[0]));
  const hasTower = l => l.spawns.some(s => s.type === 'tower');
  assert.ok(hasTower(LEVELS[4]));
  assert.ok(!hasTower(LEVELS[0]));
});
