import { OBJECT_TYPES } from './objects.js';
import { mulberry32, randRange } from './rng.js';
import { canSwallow } from './hole.js';
import { START_EXCLUSION } from './constants.js';

export function placeObjects(def) {
  const rng = mulberry32(def.seed);
  const objects = [];
  let id = 0;
  const margin = 1.5; // keep objects off the very edge
  for (const spawn of def.spawns) {
    const meta = OBJECT_TYPES[spawn.type];
    for (let i = 0; i < spawn.count; i++) {
      let x = 0, z = 0;
      for (let tries = 0; tries < 30; tries++) {
        x = randRange(rng, -(def.ground - margin), def.ground - margin);
        z = randRange(rng, -(def.ground - margin), def.ground - margin);
        if (Math.hypot(x, z) >= START_EXCLUSION) break;
      }
      objects.push({
        id: id++, type: spawn.type, x, z, rot: randRange(rng, 0, Math.PI * 2),
        tier: meta.tier, footprint: meta.footprint, growth: meta.growth, alive: true,
      });
    }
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
