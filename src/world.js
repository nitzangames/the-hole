import { OBJECT_TYPES } from './objects.js';
import { mulberry32, randRange } from './rng.js';
import { canSwallow } from './hole.js';
import { START_EXCLUSION } from './constants.js';

function makeObject(id, type, x, z, rot, variant) {
  const m = OBJECT_TYPES[type];
  return {
    id, type, x, z, rot, tier: m.tier, footprint: m.footprint,
    swallow: m.swallow != null ? m.swallow : m.footprint, // trunk size for trees
    growth: m.growth, variant: variant || 0, alive: true, // variant → colour/shape
  };
}

export function placeObjects(def) {
  if (def.layout === 'grid') return gridLayout(def);
  if (def.layout === 'park') return parkLayout(def);
  const rng = mulberry32(def.seed);
  const objects = [];
  let id = 0;
  const margin = 1.5; // keep objects off the very edge
  for (const spawn of def.spawns) {
    for (let i = 0; i < spawn.count; i++) {
      let x = 0, z = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = randRange(rng, -(def.ground - margin), def.ground - margin);
        z = randRange(rng, -(def.ground - margin), def.ground - margin);
        if (Math.hypot(x, z) >= START_EXCLUSION) break;
      }
      objects.push(makeObject(id++, spawn.type, x, z, randRange(rng, 0, Math.PI * 2), rng()));
    }
  }
  return { objects, total: objects.length };
}

// A parametrized grid city: blocks (each 2×2 houses OR a tower, per def.towerRatio)
// with sidewalk props, cars parked along the streets, and a tree-lined perimeter.
// def.blocks = block-centre coords, def.streets = lane coords, def.towerRatio = 0..1.
// Escalating urban themes (suburb → downtown → skyline) come from these params.
function gridLayout(def) {
  const rng = mulberry32(def.seed);
  const G = def.ground;
  const blocks = def.blocks || [-14, 0, 14];
  const streets = def.streets || [-7, 7];
  const towerRatio = def.towerRatio || 0;
  const objects = [];
  let id = 0;
  const j = (a) => randRange(rng, -a, a);
  const HALF = Math.PI / 2;
  const add = (type, x, z, rot) => {
    if (Math.hypot(x, z) < START_EXCLUSION) return;         // keep the plaza clear
    if (Math.abs(x) > G - 1 || Math.abs(z) > G - 1) return; // stay in bounds
    for (const o of objects) if (Math.hypot(o.x - x, o.z - z) < 1.0) return; // no stacking
    objects.push(makeObject(id++, type, x, z, rot == null ? randRange(rng, 0, Math.PI * 2) : rot, rng()));
  };

  // 1) blocks: a tower or 2×2 houses, + sidewalk props (centre block stays a plaza)
  for (const bx of blocks) for (const bz of blocks) {
    const isCentre = bx === 0 && bz === 0;
    if (!isCentre) {
      if (rng() < towerRatio) {
        add('tower', bx + j(0.3), bz + j(0.3), j(0.06));   // a skyscraper fills the block
      } else {                                             // grid-aligned houses (tiny jitter)
        for (const hx of [-2.4, 2.4]) for (const hz of [-2.4, 2.4]) add('house', bx + hx + j(0.25), bz + hz + j(0.25), j(0.06));
      }
    }
    for (const sx of [-4.6, 4.6]) {                   // sidewalk trees at the corners
      add('smalltree', bx + sx, bz - 4.6 + j(0.2));
      add('smalltree', bx + sx, bz + 4.6 + j(0.2));
    }
    add('hydrant', bx - 4.6, bz + j(0.3));            // mid-edges (corners are trees)
    add('trashcan', bx + 4.6, bz + j(0.3));
    add('bench', bx + j(0.8), bz + 4.9, HALF);
  }

  // 2) cars parked along the streets (skip the intersections)
  const nearIntersection = (a) => streets.some(s => Math.abs(a - s) < 2.5);
  for (const sx of streets) for (let z = -G + 4; z <= G - 4; z += 5) {
    if (!nearIntersection(z)) add('car', sx + j(0.3), z + j(0.3), HALF);
  }
  for (const sz of streets) for (let x = -G + 4; x <= G - 4; x += 5) {
    if (!nearIntersection(x)) add('car', x + j(0.3), sz + j(0.3), 0);
  }

  // 3) big trees lined along the outer perimeter
  const edge = G - 2;
  for (let t = -edge; t <= edge + 0.01; t += 4.8) {
    add('bigtree', -edge, t); add('bigtree', edge, t);
    add('bigtree', t, -edge); add('bigtree', t, edge);
  }

  return { objects, total: objects.length };
}

// Level 2 — a town wrapped around a big central park. The middle is a leafy park
// (trees + benches around a clear plaza), circled by a ring road with parked cars,
// with blocks of houses on the outside. Distinct from the level-1 grid.
function parkLayout(def) {
  const rng = mulberry32(def.seed);
  const G = def.ground;
  const objects = [];
  let id = 0;
  const j = (a) => randRange(rng, -a, a);
  const HALF = Math.PI / 2;
  const add = (type, x, z, rot) => {
    if (Math.hypot(x, z) < START_EXCLUSION) return;
    if (Math.abs(x) > G - 1 || Math.abs(z) > G - 1) return;
    for (const o of objects) if (Math.hypot(o.x - x, o.z - z) < 1.0) return;
    objects.push(makeObject(id++, type, x, z, rot == null ? randRange(rng, 0, Math.PI * 2) : rot, rng()));
  };

  // 1) central park: trees scattered in a ring + a circle of benches
  const PARK_R = 11;
  for (let i = 0; i < 28; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = START_EXCLUSION + 1 + rng() * (PARK_R - START_EXCLUSION - 1);
    add(rng() > 0.45 ? 'bigtree' : 'smalltree', Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + j(0.2), rad = 6 + rng() * 3;
    add('bench', Math.cos(ang) * rad, Math.sin(ang) * rad, ang + HALF);
  }

  // 2) ring road around the park with parked cars
  const RING = 14;
  for (const sx of [-RING, RING]) for (let z = -RING; z <= RING + 0.01; z += 5) add('car', sx, z, HALF);
  for (const sz of [-RING, RING]) for (let x = -RING + 5; x <= RING - 4; x += 5) add('car', x, sz, 0);

  // 3) blocks of houses outside the ring (4 corners + 4 edge midpoints)
  const B = 19;
  for (const [bx, bz] of [[-B,-B],[B,-B],[-B,B],[B,B],[0,-B],[0,B],[-B,0],[B,0]]) {
    for (const hx of [-2.4, 2.4]) for (const hz of [-2.4, 2.4]) add('house', bx + hx + j(0.25), bz + hz + j(0.25), j(0.06));
    add('hydrant', bx - 4.6, bz + j(0.3));
    add('trashcan', bx + 4.6, bz + j(0.3));
    add('smalltree', bx + j(0.3), bz - 4.8);
    add('smalltree', bx + j(0.3), bz + 4.8);
  }

  // 4) perimeter trees
  const edge = G - 2;
  for (let t = -edge; t <= edge + 0.01; t += 5.5) {
    add('bigtree', -edge, t); add('bigtree', edge, t);
    add('bigtree', t, -edge); add('bigtree', t, edge);
  }

  return { objects, total: objects.length };
}

export function clearedPct(objects) {
  if (objects.length === 0) return 1;
  let dead = 0;
  for (const o of objects) if (!o.alive) dead++;
  return dead / objects.length;
}

export function selectCaptures(hole, objects, out = []) {
  out.length = 0;
  for (const o of objects) if (o.alive && canSwallow(hole, o)) out.push(o);
  return out;
}
