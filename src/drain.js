// Pure drain math, kept free of the physics3d (browser-only) import so it can be
// unit-tested under Node. Returns the unit vector from a body position toward the
// sink point, scaled by `strength`, as { x, y, z }.
export function drainImpulse(px, py, pz, sx, sy, sz, strength) {
  const dx = sx - px, dy = sy - py, dz = sz - pz;
  const d = Math.hypot(dx, dy, dz) || 1e-6;
  return { x: (dx / d) * strength, y: (dy / d) * strength, z: (dz / d) * strength };
}
