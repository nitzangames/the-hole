import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHAPE_PROFILES, getProfile, worldAngle } from '../src/hole-shapes.js';
import { createHole, canSwallow } from '../src/hole.js';

test('classic profile is a unit circle', () => {
  for (let t = 0; t < 6.28; t += 0.3) assert.equal(SHAPE_PROFILES.classic(t), 1);
});

test('every profile stays within sane bounds (0.7..1.5) and is finite', () => {
  for (const [name, fn] of Object.entries(SHAPE_PROFILES)) {
    for (let t = 0; t < Math.PI * 2; t += 0.01) {
      const r = fn(t);
      assert.ok(Number.isFinite(r) && r >= 0.7 && r <= 1.5, `${name}@${t.toFixed(2)} = ${r}`);
    }
  }
});

test('heart reads as a heart: deep top notch, big lobes, bottom point', () => {
  const f = SHAPE_PROFILES.heart;
  assert.ok(f(1.57) < 0.78, 'deep notch between the lobes');
  assert.ok(f(0.95) > 1.2 && f(2.19) > 1.2, 'pronounced lobes');
  assert.ok(f(4.71) > 1.25, 'pointed bottom');
});

test('cat has two ears (profile > 1.25 in two separate regions up top)', () => {
  assert.ok(SHAPE_PROFILES.cat(1.15) > 1.25, 'left ear peak');
  assert.ok(SHAPE_PROFILES.cat(1.99) > 1.25, 'right ear peak');
  assert.ok(SHAPE_PROFILES.cat(1.57) < 1.15, 'dip between the ears');
  assert.equal(SHAPE_PROFILES.cat(4.5), 1, 'plain circle at the bottom');
});

test('star has five points', () => {
  let peaks = 0;
  const f = SHAPE_PROFILES.star;
  for (let t = 0; t < Math.PI * 2; t += 0.005) {
    if (f(t) > f(t - 0.005) && f(t) > f(t + 0.005) && f(t) > 1.1) peaks++;
  }
  assert.equal(peaks, 5);
});

test('getProfile falls back to classic for unknown ids', () => {
  assert.equal(getProfile('nope')(2.2), 1);
});

test('worldAngle maps screen-up (-z) to the top of shape space', () => {
  assert.ok(Math.abs(worldAngle(0, -1) - Math.PI / 2) < 1e-9);
});

test('shaped capture: a cat hole eats through its ears', () => {
  const h = createHole(2.0); h.x = 0; h.z = 0; h.shape = 'cat';
  // straight "up" the screen between the ears the reach is ~radius…
  assert.equal(canSwallow(h, { x: 0, z: -2.15, footprint: 0.4 }), false);
  // …but over an ear (θ≈1.15 → x=cos, z=-sin, scaled past the base circle) it eats
  const th = 1.15, d = 2.55; // beyond base radius 2.0, inside the ear (reach ≈ 2.84)
  assert.equal(canSwallow(h, { x: Math.cos(th) * d, z: -Math.sin(th) * d, footprint: 0.4 }), true);
  // classic hole at the same spot does not
  const c = createHole(2.0); c.shape = 'classic';
  assert.equal(canSwallow(c, { x: Math.cos(th) * d, z: -Math.sin(th) * d, footprint: 0.4 }), false);
});

test('star capture is shorter between the points than the base radius', () => {
  const h = createHole(2.0); h.x = 0; h.z = 0; h.shape = 'star';
  // between points the profile dips to 0.92 → an object at 1.95 is NOT captured
  const troughTheta = Math.PI / 5; // halfway between two cos(5t) peaks
  const d = 1.95;
  assert.equal(canSwallow(h, { x: Math.cos(troughTheta) * d, z: -Math.sin(troughTheta) * d, footprint: 0.4 }), false);
});

test('every catalog shape has a real profile (no silent classic fallback)', async () => {
  const { SHAPES } = await import('../src/skins.js');
  for (const s of SHAPES) {
    assert.ok(SHAPE_PROFILES[s.id], `profile for ${s.id}`);
  }
  assert.equal(SHAPES.length, 15); // classic + 14 unlockables
});
