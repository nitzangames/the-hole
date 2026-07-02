// Hole shape profiles: polar functions r(theta) at unit scale (1 = base circle).
// The SAME profile drives the visible stencil opening (hole-view) AND the capture
// reach (hole.canSwallow), so what you see is exactly what eats. Pure module — no
// three.js — so it's unit-testable under Node.
//
// Angle convention: theta is in SHAPE SPACE (the 2D outline before it's laid flat
// on the ground). World mapping: x = cos(theta)*r, z = -sin(theta)*r — so theta
// 90° points "up" the screen (-z). worldAngle(dx, dz) converts a world offset from
// the hole centre into this space.

// A smooth bump of `height` centred at `center` (radians), half-width `width`.
const bump = (th, center, width, height, sharp = 1) => {
  let d = Math.abs(th - center);
  d = Math.min(d, Math.PI * 2 - d);
  if (d > width) return 0;
  return height * Math.pow(1 - d / width, sharp);
};
// smooth 0..1 step for the gear teeth (keeps the rim band clean)
const smooth01 = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

export const SHAPE_PROFILES = {
  classic: () => 1,
  cat:     (t) => 1 + bump(t, 1.15, 0.30, 0.42, 1.2) + bump(t, 1.99, 0.30, 0.42, 1.2),
  star:    (t) => 0.92 + 0.26 * Math.pow(Math.max(0, Math.cos(5 * t)), 2),
  flower:  (t) => 0.94 + 0.13 * Math.pow(Math.abs(Math.sin(4 * t)), 1.4),
  gear:    (t) => 0.94 + 0.13 * smooth01((Math.sin(10 * t) - 0.05) * 4),
};

export function getProfile(id) {
  return SHAPE_PROFILES[id] || SHAPE_PROFILES.classic;
}

// World offset from hole centre -> shape-space angle.
export function worldAngle(dx, dz) {
  return Math.atan2(-dz, dx);
}
