import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starsForTime, goldForLevel, mergeStars, GOLD_PER_STAR, FIRST_CLEAR_BONUS } from '../src/progression.js';
import { defaultSave } from '../src/save.js';

const def = { stars: { three: 30, two: 12 } };

test('starsForTime maps remaining time to 1/2/3', () => {
  assert.equal(starsForTime(45, def), 3);
  assert.equal(starsForTime(20, def), 2);
  assert.equal(starsForTime(5, def), 1);
  assert.equal(starsForTime(0, def), 1);
});

test('goldForLevel rewards stars plus a first-clear bonus', () => {
  assert.equal(goldForLevel(3, true), 3 * GOLD_PER_STAR + FIRST_CLEAR_BONUS);
  assert.equal(goldForLevel(3, false), 3 * GOLD_PER_STAR);
});

test('mergeStars keeps the best and never regresses', () => {
  let s = defaultSave();
  s = mergeStars(s, '1', 2); assert.equal(s.levels['1'].stars, 2);
  s = mergeStars(s, '1', 1); assert.equal(s.levels['1'].stars, 2); // not worse
  s = mergeStars(s, '1', 3); assert.equal(s.levels['1'].stars, 3);
});
