import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBJECT_TYPES, TYPE_NAMES } from '../src/objects.js';

test('every object type is well-formed', () => {
  for (const name of TYPE_NAMES) {
    const o = OBJECT_TYPES[name];
    assert.ok(o.tier >= 1 && o.tier <= 5, `${name} tier`);
    assert.ok(o.footprint > 0, `${name} footprint`);
    assert.ok(o.growth > 0, `${name} growth`);
    assert.equal(typeof o.build, 'function', `${name} build`);
  }
});

test('there is at least one type per tier 1..5', () => {
  for (let t = 1; t <= 5; t++) {
    assert.ok(TYPE_NAMES.some(n => OBJECT_TYPES[n].tier === t), `tier ${t} has a type`);
  }
});

test('higher-tier objects have larger footprints than tier-1 ones', () => {
  const t1 = TYPE_NAMES.filter(n => OBJECT_TYPES[n].tier === 1).map(n => OBJECT_TYPES[n].footprint);
  const t5 = TYPE_NAMES.filter(n => OBJECT_TYPES[n].tier === 5).map(n => OBJECT_TYPES[n].footprint);
  assert.ok(Math.max(...t5) > Math.max(...t1));
});
