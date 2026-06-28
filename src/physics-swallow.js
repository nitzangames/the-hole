// Real-physics swallow: a captured object becomes a dynamic rigidbody that falls,
// tumbles, and collides with the other captured objects while a "drain" force pulls
// it toward a sink point under the hole. physics3d has no concave/hole collider, so
// the world has NO ground plane — captured bodies simply fall (and the black hole
// disc + green ground occlude them, reading as "falling in"). Only in-flight
// captured objects are simulated, so cost stays bounded.
import { World, Body, Box, Vec3, syncMesh } from 'physics3d';
import { drainImpulse } from './drain.js';

export { drainImpulse };

export const SINK_DEPTH = 3.5;      // drain sink point this far below the ground
export const DESPAWN_Y = -2.5;      // remove a body/mesh once it has fallen past this
export const DRAIN_STRENGTH = 14;   // inward+downward pull toward the drain (accel)

export function createSwallowWorld() {
  // No ground plane. Gentle gravity so the tip-and-tumble into the mouth is
  // actually visible before the object sinks below the hole disc.
  return new World({ gravity: new Vec3(0, -11, 0), fixedDt: 1 / 120 });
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
  // a little tumble + a gentle lurch toward the hole centre to start the tip-in
  body.angularVelocity.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
  const dx = hole.x - obj.x, dz = hole.z - obj.z, d = Math.hypot(dx, dz) || 1e-6;
  body.velocity.set((dx / d) * 1.0, -0.4, (dz / d) * 1.0);
  body.userData = { mesh: pivot };
  world.addBody(body);
  return { body, mesh: pivot };
}

// Advance the simulation one frame: apply the drain pull, step, sync meshes, and
// return the records that have fallen out of sight so the caller can dispose them.
export function stepSwallow(world, records, hole, dt) {
  const sx = hole.x, sy = -SINK_DEPTH, sz = hole.z;
  for (const r of records) {
    const p = r.body.position;
    const imp = drainImpulse(p.x, p.y, p.z, sx, sy, sz, DRAIN_STRENGTH * dt);
    r.body.velocity.x += imp.x; r.body.velocity.y += imp.y; r.body.velocity.z += imp.z;
  }
  world.step(dt);
  const dead = [];
  for (let i = records.length - 1; i >= 0; i--) {
    const r = records[i];
    syncMesh(r.body, r.mesh);
    if (r.body.position.y < DESPAWN_Y) { world.removeBody(r.body); dead.push(r); records.splice(i, 1); }
  }
  return dead;
}

// Remove all in-flight bodies (e.g. on level change). Caller disposes the meshes.
export function clearSwallows(world, records) {
  for (const r of records) world.removeBody(r.body);
  records.length = 0;
}
