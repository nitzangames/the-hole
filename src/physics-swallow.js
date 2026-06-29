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
export const DRAIN_STRENGTH = 12;   // horizontal pull toward the hole axis
export const CARRY = 0.14;          // how strongly the moving hole drags objects along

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
    restitution: 0.12,
    friction: 0.7,
  });
  // Tip the object's top toward the hole so it rotates and tumbles in over the edge
  // (axis perpendicular to the toward-hole direction), instead of dropping flat or
  // sitting sliced. Overhanging objects get a stronger inward snap so they pull into
  // the opening before they'd sink behind the ground. Plus the hole's own momentum.
  const dx = hole.x - obj.x, dz = hole.z - obj.z, d = Math.hypot(dx, dz) || 1e-6;
  const hx = dx / d, hz = dz / d;
  const overhang = Math.max(0, d - hole.radius);
  const inward = 1.2 + overhang * 3.5;
  const tip = 4.5;
  const rnd = () => (Math.random() - 0.5) * 1.5;
  body.angularVelocity.set(hz * tip + rnd(), rnd(), -hx * tip + rnd());
  body.velocity.set(hx * inward + (hole.vx || 0), -0.2, hz * inward + (hole.vz || 0));
  body.userData = { mesh: pivot };
  world.addBody(body);
  return { body, mesh: pivot, age: 0 };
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
