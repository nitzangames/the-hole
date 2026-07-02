import { TIER_THRESHOLDS } from './constants.js';
import { getProfile, worldAngle } from './hole-shapes.js';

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
  // size gate uses obj.swallow (trunk size for trees), falling back to footprint
  const sw = obj.swallow != null ? obj.swallow : obj.footprint;
  if (hole.radius < sw) return false;
  const dx = obj.x - hole.x, dz = obj.z - hole.z;
  // Become dynamic only when the object's CENTRE is over the OPENING, so it drops
  // straight down through it (nothing beneath it) — never pushed. For shaped holes
  // (hole.shape) the reach follows the same polar profile that draws the opening,
  // so an object over a cat ear falls through the ear.
  let reach = hole.radius;
  if (hole.shape && hole.shape !== 'classic') {
    reach *= getProfile(hole.shape)(worldAngle(dx, dz));
  }
  return (dx * dx + dz * dz) <= reach * reach;
}
