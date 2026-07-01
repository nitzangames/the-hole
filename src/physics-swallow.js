// Real-physics swallow — no colliders, no ground, no pushing.
// An object stays a plain static mesh until its CENTRE is over the hole (see
// canSwallow). Only then does it become a dynamic rigidbody, at which point there
// is nothing beneath it, so it simply tumbles straight down through the opening
// under gravity. Bodies collide with NOTHING (collisionMask 0), so the hole can
// never push, shove, or knock objects around — they only ever fall in.
import { World, Body, Box, Vec3, syncMesh } from 'physics3d';
import { drainImpulse } from './drain.js';

export { drainImpulse };

export const DESPAWN_Y = -45;       // let things fall a long way before cleanup
export const MAX_AGE = 7;           // hard backstop so bodies can't accumulate forever
export const FUNNEL_TOP = -4;       // only funnel toward centre while near the mouth
export const DRAIN_STRENGTH = 7;    // gentle horizontal pull toward the hole axis
export const CARRY = 0.12;          // how strongly the moving hole drags objects along

export function createSwallowWorld() {
  return new World({ gravity: new Vec3(0, -12, 0), fixedDt: 1 / 120 });
}

// `pivot` is a THREE.Group centred on the object's visual middle (so it tumbles
// about its centre, not its base) — created by the caller and synced to the body.
export function startSwallow(world, obj, pivot, hole) {
  const fp = obj.footprint;
  const cy = fp * 0.8; // pivot/body centre height
  const body = new Body({
    shape: new Box(fp * 1.4, fp * 1.6, fp * 1.4),
    position: { x: obj.x, y: cy, z: obj.z },
    mass: Math.max(0.4, fp * fp * 3),
    restitution: 0, friction: 0,
    collisionGroup: 0, collisionMask: 0, // collide with nothing — ballistic only
  });
  const dx = hole.x - obj.x, dz = hole.z - obj.z, d = Math.hypot(dx, dz) || 1e-6;
  const hx = dx / d, hz = dz / d;
  // Momentum toward the hole CENTRE (scaled by off-centre distance) so rim objects
  // converge inward as they drop — a funnel feel — plus the hole's own momentum.
  const inward = d * 1.6;
  body.velocity.set(hx * inward + (hole.vx || 0), -0.3, hz * inward + (hole.vz || 0));
  // Spin: mostly a forward TOPPLE toward the hole (axis ⟂ the fall direction), a
  // little sideways roll, almost no yaw — reads as tipping in, not free-spinning.
  const tip = 2.3, roll = (Math.random() - 0.5) * 0.9, yaw = (Math.random() - 0.5) * 0.4;
  body.angularVelocity.set(hz * tip + hx * roll, yaw, -hx * tip + hz * roll);
  body.userData = { mesh: pivot };
  world.addBody(body);
  return { body, mesh: pivot, age: 0 };
}

// Advance one frame: funnel objects toward the hole axis near the mouth (so they
// stay in the opening as they drop), step, then free-fall through the map until
// DESPAWN_Y (or MAX_AGE). Returns records to dispose.
export function stepSwallow(world, records, hole, dt) {
  for (const r of records) {
    const p = r.body.position;
    if (p.y > FUNNEL_TOP) {
      const imp = drainImpulse(p.x, p.y, p.z, hole.x, p.y, hole.z, DRAIN_STRENGTH * dt);
      const v = r.body.velocity;
      v.x += imp.x; v.z += imp.z;
      v.x += ((hole.vx || 0) - v.x) * CARRY;
      v.z += ((hole.vz || 0) - v.z) * CARRY;
    }
    r.age += dt;
  }
  world.step(dt);
  const dead = [];
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    syncMesh(r.body, r.mesh);
    if (r.body.position.y < DESPAWN_Y || r.age > MAX_AGE) {
      world.removeBody(r.body); dead.push(r); records.splice(i, 1);
    }
  }
  return dead;
}

// Remove all in-flight bodies (e.g. on level change). Caller disposes the meshes.
export function clearSwallows(world, records) {
  for (const r of records) world.removeBody(r.body);
  records.length = 0;
}
