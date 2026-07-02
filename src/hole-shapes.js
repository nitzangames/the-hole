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

// Regular n-gon as a polar profile (scaled so it stays within the sane bounds).
const polygon = (n, scale = 1, rot = 0) => (t) => {
  const seg = (Math.PI * 2) / n;
  const m = ((t + rot) % seg + seg) % seg;
  return scale * Math.cos(Math.PI / n) / Math.cos(m - Math.PI / n);
};

export const SHAPE_PROFILES = {
  classic:  () => 1,
  cat:      (t) => 1 + bump(t, 1.15, 0.30, 0.42, 1.2) + bump(t, 1.99, 0.30, 0.42, 1.2),
  star:     (t) => 0.92 + 0.26 * Math.pow(Math.max(0, Math.cos(5 * t)), 2),
  flower:   (t) => 0.94 + 0.13 * Math.pow(Math.abs(Math.sin(4 * t)), 1.4),
  gear:     (t) => 0.94 + 0.13 * smooth01((Math.sin(10 * t) - 0.05) * 4),
  // wave 2
  heart:    (t) => 0.98 + bump(t, 0.95, 0.50, 0.28, 1.2) + bump(t, 2.19, 0.50, 0.28, 1.2)
                        - bump(t, 1.57, 0.30, 0.26, 1) + bump(t, 4.71, 0.60, 0.35, 2.5),
  bunny:    (t) => 1 + bump(t, 1.25, 0.22, 0.48, 1.4) + bump(t, 1.89, 0.22, 0.48, 1.4),
  bear:     (t) => 1 + bump(t, 1.05, 0.34, 0.28, 0.6) + bump(t, 2.09, 0.34, 0.28, 0.6),
  crown:    (t) => 0.95 + bump(t, 1.17, 0.16, 0.32, 1) + bump(t, 1.57, 0.16, 0.32, 1) + bump(t, 1.97, 0.16, 0.32, 1),
  sun:      (t) => 0.95 + 0.18 * Math.pow(Math.max(0, Math.sin(12 * t)), 0.7),
  clover:   (t) => 0.90 + 0.28 * Math.pow(Math.abs(Math.sin(2 * t)), 1.2),
  hexagon:  polygon(6),
  square:   polygon(4, 1.25, Math.PI / 4),
  triangle: (t) => 1 + 0.14 * Math.cos(3 * t),
  drop:     (t) => 0.95 + bump(t, 1.57, 0.35, 0.40, 1.8),
};

export function getProfile(id) {
  return SHAPE_PROFILES[id] || SHAPE_PROFILES.classic;
}

// World offset from hole centre -> shape-space angle.
export function worldAngle(dx, dz) {
  return Math.atan2(-dz, dx);
}
