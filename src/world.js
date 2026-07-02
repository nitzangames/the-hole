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
  if (def.layout === 'farm') return farmLayout(def);
  if (def.layout === 'beach') return beachLayout(def);
  if (def.layout === 'winter') return winterLayout(def);
  if (def.layout === 'desert') return desertLayout(def);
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

// Shared placer for the theme layouts: seeded rng, plaza/bounds/stacking guards.
function makePlacer(def) {
  const rng = mulberry32(def.seed);
  const G = def.ground;
  const objects = [];
  let id = 0;
  const j = (a) => randRange(rng, -a, a);
  const add = (type, x, z, rot) => {
    if (Math.hypot(x, z) < START_EXCLUSION) return;
    if (Math.abs(x) > G - 1 || Math.abs(z) > G - 1) return;
    for (const o of objects) if (Math.hypot(o.x - x, o.z - z) < 1.0) return;
    objects.push(makeObject(id++, type, x, z, rot == null ? randRange(rng, 0, Math.PI * 2) : rot, rng()));
  };
  // scatter n of `type` inside a disc/annulus, or anywhere in bounds
  const scatter = (type, n, rMin = 0, rMax = G - 2) => {
    for (let i = 0; i < n; i++) {
      const ang = rng() * Math.PI * 2, rad = rMin + rng() * (rMax - rMin);
      add(type, Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
  };
  return { rng, G, objects, j, add, scatter, done: () => ({ objects, total: objects.length }) };
}
const HALF_PI = Math.PI / 2;

// Farm: crop fields with haybale rows, sheep/cow paddocks, tractors on the dirt
// roads, barns at the field corners, tree-lined edge. Fields match the farm texture.
function farmLayout(def) {
  const p = makePlacer(def); const { rng, G, j, add, scatter } = p;
  for (const [fx, fz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) {
    for (let r = -6; r <= 6; r += 3) for (let c = -6; c <= 6; c += 4) {
      if (rng() > 0.45) add('haybale', fx + c + j(0.5), fz + r + j(0.4), j(0.3));
    }
    add('barn', fx + j(1), fz - 8.6 + j(0.4), j(0.06));           // barn at each field's edge
    add('tractor', fx - 8.4 + j(0.5), fz + j(2), HALF_PI + j(0.3));
  }
  // livestock paddocks on the road axes between fields
  for (const [cx, cz, type] of [[0, -13, 'sheep'], [0, 13, 'cow'], [-13, 0, 'cow'], [13, 0, 'sheep']]) {
    for (let i = 0; i < 7; i++) add(type, cx + j(3.4), cz + j(3.4));
  }
  scatter('smalltree', Math.round(G * 0.5), 6, G - 3);
  const edge = G - 2;
  for (let t = -edge; t <= edge + 0.01; t += 6) {
    add('bigtree', -edge, t); add('bigtree', edge, t);
    add('bigtree', t, -edge); add('bigtree', t, edge);
  }
  return p.done();
}

// Beach: the sea lies beyond x = +shoreline (no objects out there). Boats at the
// waterline, umbrella+deckchair pairs on the sand, huts along the boardwalk,
// lighthouse(s) at the shore corners, trees inland. Matches the beach texture.
function beachLayout(def) {
  const p = makePlacer(def); const { rng, G, j, add } = p;
  const SHORE = def.shoreline || 12;
  for (let z = -G + 3; z <= G - 3; z += 4.5) add('boat', SHORE - 1 + j(0.7), z + j(1), j(0.4)); // waterline
  const n = Math.round(G * 1.1);
  for (let i = 0; i < n; i++) {                       // umbrella + chair pairs on the sand
    const x = randRange(rng, -G + 6, SHORE - 4), z = randRange(rng, -G + 3, G - 3);
    add('umbrella', x, z);
    if (rng() > 0.35) add('deckchair', x + 1 + j(0.4), z + j(0.8));
  }
  for (let z = -G + 5; z <= G - 5; z += 6.5) add('beachhut', -4.5 + j(0.4), z + j(1), HALF_PI + j(0.05)); // along boardwalk
  add('lighthouse', SHORE - 2, -G + 4);
  add('lighthouse', SHORE - 2, G - 4);
  for (let i = 0; i < Math.round(G * 0.8); i++) {     // trees inland of the boardwalk
    add(rng() > 0.5 ? 'bigtree' : 'smalltree', randRange(rng, -G + 2, -7), randRange(rng, -G + 2, G - 2));
  }
  return p.done();
}

// Winter: pine forest patches, snowmen + sleds in the open, cabins in clearings,
// a lodge (or two) as the big prize. Matches the snowy texture.
function winterLayout(def) {
  const p = makePlacer(def); const { rng, G, j, add, scatter } = p;
  for (const [cx, cz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) { // forest patches
    for (let i = 0; i < 12; i++) add(rng() > 0.4 ? 'pinetree' : 'bigpine', cx + j(6.5), cz + j(6.5));
    add('cabin', cx + j(2), cz + j(2), j(0.1));
  }
  scatter('snowman', Math.round(G * 0.45), 5, G - 4);
  scatter('sled', Math.round(G * 0.3), 5, G - 4);
  add('lodge', 0 + j(1.5), -14 + j(1), j(0.06));
  if (G >= 28) add('lodge', j(1.5), 14 + j(1), j(0.06));
  const edge = G - 2;
  for (let t = -edge; t <= edge + 0.01; t += 5) {
    add('bigpine', -edge, t); add('bigpine', edge, t);
    add('bigpine', t, -edge); add('bigpine', t, edge);
  }
  return p.done();
}

// Desert: cactus/rock scrub, wagons along the trail cross, a saloon main street,
// watertower(s) as the finale prize. Matches the sandy texture.
function desertLayout(def) {
  const p = makePlacer(def); const { rng, G, j, add, scatter } = p;
  scatter('cactus', Math.round(G * 1.0), 5, G - 3);
  scatter('rock', Math.round(G * 0.8), 5, G - 3);
  scatter('bigcactus', Math.round(G * 0.4), 7, G - 3);
  for (const t of [-15, -8, 8, 15]) {                  // wagons along the trail cross
    add('wagon', t + j(1), 3.2 + j(0.5), j(0.2));
    add('wagon', -3.2 + j(0.5), t + j(1), HALF_PI + j(0.2));
  }
  for (const z of [-12, -6, 6, 12]) add('saloon', 8.5 + j(0.5), z + j(0.6), HALF_PI + j(0.04)); // main street
  add('watertower', -10 + j(1), -10 + j(1));
  if (G >= 28) add('watertower', 12 + j(1), 12 + j(1));
  return p.done();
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
