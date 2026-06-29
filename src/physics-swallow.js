// Real-physics swallow: a captured object becomes a dynamic rigidbody that falls,
// tumbles, and collides with the other captured objects while a "drain" force pulls
// it toward a sink point under the hole. physics3d has no concave/hole collider, so
// the world has NO ground plane — captured bodies simply fall (and the black hole
// disc + green ground occlude them, reading as "falling in"). Only in-flight
// captured objects are simulated, so cost stays bounded.
import { World, Body, Box, Vec3, syncMesh } from 'physics3d';
import { drainImpulse } from './drain.js';

export { drainImpulse };

export const DESPAWN_Y = -45;       // let things fall a long way before cleanup
export const MAX_AGE = 7;           // hard backstop so bodies can't accumulate forever
export const FUNNEL_TOP = -4;       // only funnel toward centre while near the mouth
export const DRAIN_STRENGTH = 7;    // gentle horizontal pull toward the hole axis
export const CARRY = 0.12;          // how strongly the moving hole drags objects along
export const SUPPORT_H = 1.0;       // thickness of the per-object rim lip collider

export function createSwallowWorld() {
  // No ground plane — captured bodies fall freely through the map. Gentle gravity so
  // the tip-in is visible, then they keep accelerating down for a long, visible drop.
  return new World({ gravity: new Vec3(0, -12, 0), fixedDt: 1 / 120 });
}

// `pivot` is a THREE.Group centred on the object's visual middle (so it tumbles
// about its centre, not its base) — created by the caller and synced to the body.
export function startSwallow(world, obj, pivot, hole) {
  const fp = obj.footprint;
  const cy = fp * 0.8; // collider half-height; pivot/body centre sits here
  const body = new Body({
    shape: new Box(fp * 1.4, fp * 1.6, fp * 1.4),
    position: { x: obj.x, y: cy, z: obj.z },
    mass: Math.max(0.4, fp * fp * 3), // heavier big things shove lighter ones
    restitution: 0.04,
    friction: 0.55,
  });
  // small tumble + inherit the hole's momentum (forward fling while moving); the
  // actual tip-in is done by physics teetering over the rim lip below.
  const rnd = () => (Math.random() - 0.5) * 1.2;
  body.angularVelocity.set(rnd(), rnd(), rnd());
  body.velocity.set(hole.vx || 0, -0.1, hole.vz || 0);
  body.userData = { mesh: pivot };
  world.addBody(body);

  // Static rim lip under the object's OUTER half: its inner half overhangs the hole,
  // so the rigidbody physically teeters and TIPS in over this edge (true balancing).
  const dx = obj.x - hole.x, dz = obj.z - hole.z, d = Math.hypot(dx, dz) || 1e-6;
  const ox = dx / d, oz = dz / d;
  const s = Math.max(0.9, fp * 1.2);
  const support = new Body({
    shape: new Box(s, SUPPORT_H, s), isStatic: true,
    position: { x: obj.x + ox * fp * 0.55, y: -SUPPORT_H / 2, z: obj.z + oz * fp * 0.55 },
  });
  world.addBody(support);

  return { body, mesh: pivot, support, age: 0 };
}

// Advance the simulation one frame. Near the mouth we funnel objects toward the
// hole's vertical axis (so they go down the shaft, not into the walls); once past
// FUNNEL_TOP they free-fall straight down under gravity — all the way through the
// map until they pass DESPAWN_Y (or hit MAX_AGE). Returns records to dispose.
export function stepSwallow(world, records, hole, dt) {
  for (const r of records) {
    const p = r.body.position;
    if (p.y > FUNNEL_TOP) {
      // horizontal-only pull toward the hole axis (gravity does the falling)
      const imp = drainImpulse(p.x, p.y, p.z, hole.x, p.y, hole.z, DRAIN_STRENGTH * dt);
      const v = r.body.velocity;
      v.x += imp.x; v.z += imp.z;
      // carry: drag objects near the mouth along with the moving hole, so they keep
      // forward momentum (and fling forward as they drop past the lip).
      v.x += ((hole.vx || 0) - v.x) * CARRY;
      v.z += ((hole.vz || 0) - v.z) * CARRY;
    }
    // once it has tipped past the lip, retire the support so it can't snag others
    if (r.support && p.y < -0.4) { world.removeBody(r.support); r.support = null; }
    r.age += dt;
  }
  world.step(dt);
  const dead = [];
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    syncMesh(r.body, r.mesh);
    if (r.body.position.y < DESPAWN_Y || r.age > MAX_AGE) {
      world.removeBody(r.body);
      if (r.support) world.removeBody(r.support);
      dead.push(r); records.splice(i, 1);
    }
  }
  return dead;
}

// Remove all in-flight bodies + their rim lips (e.g. on level change).
export function clearSwallows(world, records) {
  for (const r of records) { world.removeBody(r.body); if (r.support) world.removeBody(r.support); }
  records.length = 0;
}
