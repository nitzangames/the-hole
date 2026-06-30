// Real-physics swallow. The world has a static "ground with a hole": a ring of
// static collider wedges that follows + scales with the hole so there is solid
// ground EVERYWHERE except a disc (the hole). Captured objects are dynamic
// rigidbodies that rest on this ground and physically teeter + TIP into the hole
// over its edge — and because the ground covers everything outside the hole, they
// can never be shoved through the floor; they only ever fall through the hole.
// physics3d has no concave collider, so the wedge ring is the stand-in for it.
import { World, Body, Box, Vec3, syncMesh } from 'physics3d';
import { drainImpulse } from './drain.js';

export { drainImpulse };

export const DESPAWN_Y = -45;       // let things fall a long way before cleanup
export const MAX_AGE = 7;           // hard backstop so bodies can't accumulate forever
export const FUNNEL_TOP = -4;       // only funnel toward centre while near the mouth
export const DRAIN_STRENGTH = 7;    // gentle horizontal pull toward the hole axis
export const CARRY = 0.12;          // how strongly the moving hole drags objects along

// Ground ring: N wedges, each a long box whose inner face sits at the hole radius
// and extends outward far enough to cover the whole map (so nothing falls through
// the green). Heavy overlap near the centre is fine; the uncovered disc is the hole.
const GROUND_N = 16;
const GROUND_DEPTH = 70;   // radial length (covers the map outward from the rim)
const GROUND_WIDTH = 32;   // tangential width (tiles the ring with no gaps)
const GROUND_THICK = 0.2;  // VERY thin shelf: top at y=0, negligible vertical face so the
                           // moving ground only gives vertical support (no sideways shove)
const GROUND_GROUP = 0x0002;
const OBJ_GROUP = 0x0001;

export function createSwallowWorld() {
  const world = new World({ gravity: new Vec3(0, -12, 0), fixedDt: 1 / 120 });
  const wedges = [];
  for (let i = 0; i < GROUND_N; i++) {
    const w = new Body({
      shape: new Box(GROUND_WIDTH, GROUND_THICK, GROUND_DEPTH),
      isStatic: true, friction: 0.6,
      position: { x: 0, y: -GROUND_THICK / 2, z: 0 },
      collisionGroup: GROUND_GROUP, collisionMask: OBJ_GROUP, // ground collides with objects only
    });
    world.addBody(w); wedges.push(w);
  }
  world._wedges = wedges;
  return world;
}

// Reposition the ring so its inner edge tracks the hole rim. Skips work when the
// hole hasn't moved (so a stationary hole never nudges resting objects).
export function updateGround(world, hole) {
  const wedges = world._wedges; if (!wedges) return;
  const s = world._groundState || (world._groundState = { x: NaN, z: NaN, r: NaN });
  if (Math.abs(s.x - hole.x) < 1e-3 && Math.abs(s.z - hole.z) < 1e-3 && Math.abs(s.r - hole.radius) < 1e-3) return;
  s.x = hole.x; s.z = hole.z; s.r = hole.radius;
  const R = hole.radius + GROUND_DEPTH / 2; // box centre: inner face lands at hole.radius
  for (let i = 0; i < wedges.length; i++) {
    const th = (i / GROUND_N) * Math.PI * 2;
    wedges[i].setPosition(hole.x + Math.cos(th) * R, -GROUND_THICK / 2, hole.z + Math.sin(th) * R);
    // rotate about Y so the box's long (local Z) axis points radially outward
    const phi = Math.PI / 2 - th;
    wedges[i].setQuaternion(0, Math.sin(phi / 2), 0, Math.cos(phi / 2));
  }
}

// `pivot` is a THREE.Group centred on the object's visual middle (so it tumbles
// about its centre, not its base) — created by the caller and synced to the body.
export function startSwallow(world, obj, pivot, hole) {
  const fp = obj.footprint;
  const cy = fp * 0.8; // collider half-height; pivot/body centre sits here
  const body = new Body({
    shape: new Box(fp * 1.4, fp * 1.6, fp * 1.4),
    position: { x: obj.x, y: cy, z: obj.z },
    mass: Math.max(0.4, fp * fp * 3),
    restitution: 0.04,
    friction: 0.55,
    // collide with the GROUND only, not other captured objects — so the hole can't
    // shove a whole cluster apart; they just rest/tip/fall independently.
    collisionGroup: OBJ_GROUP, collisionMask: GROUND_GROUP,
  });
  // small tumble + inherit the hole's momentum (forward fling while moving); the
  // tip-in itself is done by physics — the body rests on the ground ring and
  // teeters over the rim as its inner half overhangs the hole.
  const rnd = () => (Math.random() - 0.5) * 1.0;
  body.angularVelocity.set(rnd(), rnd(), rnd());
  body.velocity.set(hole.vx || 0, -0.1, hole.vz || 0);
  body.userData = { mesh: pivot };
  world.addBody(body);
  return { body, mesh: pivot, age: 0 };
}

// Advance one frame: keep the ground ring on the hole, funnel objects toward the
// rim near the mouth, step, then free-fall straight down through the hole until
// DESPAWN_Y (or MAX_AGE). Returns records to dispose.
export function stepSwallow(world, records, hole, dt) {
  updateGround(world, hole);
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

// Remove all in-flight bodies (e.g. on level change). The ground ring persists.
export function clearSwallows(world, records) {
  for (const r of records) world.removeBody(r.body);
  records.length = 0;
}
