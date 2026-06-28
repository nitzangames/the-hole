import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraTarget } from '../src/camera.js';

test('camera looks at the hole position', () => {
  const t = cameraTarget(5, -3, 1.3);
  assert.equal(t.lookX, 5); assert.equal(t.lookZ, -3);
});

test('bigger radius zooms the camera out (higher + further back)', () => {
  const small = cameraTarget(0, 0, 1.3);
  const big = cameraTarget(0, 0, 6);
  assert.ok(big.py > small.py, 'higher');
  assert.ok((big.pz - 0) > (small.pz - 0), 'further back in +z');
});
