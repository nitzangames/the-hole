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

// Size-based swallow: an object falls in as soon as the hole is bigger than the
// object's footprint AND the object's center is over the hole. This keeps the
// swallow rule matched to what the player sees — if the hole visibly engulfs it,
// it goes in. Growing (eating things) is what lets you take on bigger footprints.
// holeTier no longer gates swallowing — it only drives the "level-up" audio cue
// as the hole crosses size milestones.
export function canSwallow(hole, obj) {
  if (hole.radius < obj.footprint) return false;
  const dx = obj.x - hole.x, dz = obj.z - hole.z;
  // Capture once the hole has eaten into the object (it overhangs the rim) — half a
  // footprint of reach — so objects tip in instead of sitting sliced across the edge.
  const reach = hole.radius + obj.footprint * 0.5;
  return (dx * dx + dz * dz) <= reach * reach;
}
