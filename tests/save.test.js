import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, serialize, deserialize, SAVE_VERSION } from '../src/save.js';

test('defaultSave has expected shape', () => {
  const s = defaultSave();
  assert.equal(s.version, SAVE_VERSION);
  assert.equal(s.gold, 0);
  assert.deepEqual(s.levels, {});
  assert.deepEqual(s.skins.owned, ['classic']);
  assert.equal(s.skins.equipped, 'classic');
  assert.equal(s.settings.muted, false);
  assert.equal(s.settings.haptics, true);
});

test('round-trips through serialize/deserialize', () => {
  const s = defaultSave(); s.gold = 120; s.levels['1'] = { stars: 3 };
  const back = deserialize(serialize(s));
  assert.equal(back.gold, 120);
  assert.equal(back.levels['1'].stars, 3);
});

test('deserialize falls back to default on garbage or version mismatch', () => {
  assert.equal(deserialize('not json').gold, 0);
  assert.equal(deserialize(JSON.stringify({ version: -1, gold: 9 })).gold, 0);
  assert.equal(deserialize(null).version, SAVE_VERSION);
});

test('old saves without shapes get the default shapes block', () => {
  const old = JSON.stringify({ version: SAVE_VERSION, gold: 50, levels: {}, skins: { owned: ['classic'], equipped: 'classic' }, settings: {} });
  const s = deserialize(old);
  assert.deepEqual(s.shapes, { owned: ['classic'], equipped: 'classic' });
  assert.equal(s.gold, 50);
});
