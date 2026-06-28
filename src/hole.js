import { TIER_THRESHOLDS } from './constants.js';

export function radiusToArea(r) { return Math.PI * r * r; }
export function areaToRadius(a) { return Math.sqrt(Math.max(0, a) / Math.PI); }

export function createHole(r0) {
  return { x: 0, z: 0, radius: r0, targetRadius: r0, area: radiusToArea(r0), vx: 0, vz: 0 };
}

export function holeTier(r) {
  let t = 0;
  for (let i = 1; i < TIER_THRESHOLDS.length; i++) if (r >= TIER_THRESHOLDS[i]) t = i;
  return t;
}

export function growHole(hole, growthArea) {
  hole.area += growthArea;
  hole.targetRadius = areaToRadius(hole.area);
  return hole;
}

export function canSwallow(hole, obj) {
  if (holeTier(hole.radius) < obj.tier) return false;
  const dx = obj.x - hole.x, dz = obj.z - hole.z;
  return (dx * dx + dz * dz) <= hole.radius * hole.radius;
}
