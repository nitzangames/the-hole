import { OBJECT_TYPES } from './objects.js';
import { mulberry32, randRange } from './rng.js';
import { canSwallow } from './hole.js';
import { START_EXCLUSION } from './constants.js';

function makeObject(id, type, x, z, rot) {
  const m = OBJECT_TYPES[type];
  return {
    id, type, x, z, rot, tier: m.tier, footprint: m.footprint,
    swallow: m.swallow != null ? m.swallow : m.footprint, // trunk size for trees
    growth: m.growth, alive: true,
  };
}

export function placeObjects(def) {
  if (def.layout === 'city') return cityLayout(def);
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
      objects.push(makeObject(id++, spawn.type, x, z, randRange(rng, 0, Math.PI * 2)));
    }
  }
  return { objects, total: objects.length };
}

// A structured city: blocks of houses with sidewalk props, cars parked along the
// streets between blocks, and a tree-lined perimeter. The centre block is an open
// plaza around the hole's spawn. Deterministic (seeded jitter only).
function cityLayout(def) {
  const rng = mulberry32(def.seed);
  const G = def.ground;
  const objects = [];
  let id = 0;
  const j = (a) => randRange(rng, -a, a);
  const add = (type, x, z, rot) => {
    if (Math.hypot(x, z) < START_EXCLUSION) return;         // keep the plaza clear
    if (Math.abs(x) > G - 1 || Math.abs(z) > G - 1) return; // stay in bounds
    for (const o of objects) if (Math.hypot(o.x - x, o.z - z) < 1.0) return; // no stacking
    objects.push(makeObject(id++, type, x, z, rot == null ? randRange(rng, 0, Math.PI * 2) : rot));
  };

  const blocks = [-14, 0, 14];   // block centres on a 3×3 grid
  const streets = [-7, 7];       // lanes midway between block rows/cols
  const HALF = Math.PI / 2;

  // 1) blocks: 2×2 houses + sidewalk props (centre block stays an open plaza)
  for (const bx of blocks) for (const bz of blocks) {
    const isCentre = bx === 0 && bz === 0;
    if (!isCentre) {
      for (const hx of [-2.4, 2.4]) for (const hz of [-2.4, 2.4]) {
        add('house', bx + hx + j(0.25), bz + hz + j(0.25));
      }
    }
    for (const sx of [-4.6, 4.6]) {           // sidewalk trees at the block corners
      add('smalltree', bx + sx, bz - 4.6 + j(0.2));
      add('smalltree', bx + sx, bz + 4.6 + j(0.2));
    }
    // hydrant / trashcan on the mid-edges (corners are taken by the trees)
    add('hydrant', bx - 4.6, bz + j(0.3));
    add('trashcan', bx + 4.6, bz + j(0.3));
    add('bench', bx + j(0.8), bz + 4.9, HALF);
  }

  // 2) cars parked along the streets (skip the intersections)
  const nearIntersection = (a) => streets.some(s => Math.abs(a - s) < 2.5);
  for (const sx of streets) for (let z = -G + 4; z <= G - 4; z += 5) {
    if (!nearIntersection(z)) add('car', sx + j(0.3), z + j(0.3), HALF); // along z
  }
  for (const sz of streets) for (let x = -G + 4; x <= G - 4; x += 5) {
    if (!nearIntersection(x)) add('car', x + j(0.3), sz + j(0.3), 0);    // along x
  }

  // 3) big trees lined along the outer perimeter
  const edge = G - 2;
  for (let t = -edge; t <= edge + 0.01; t += 4.8) {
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
