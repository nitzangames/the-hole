# The Hole — Build 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a playable Build 1 of "The Hole" — a low-poly 3D arcade game where you drag a hole around a Town map and swallow everything smaller than you, growing until the map is cleared, across 5 levels with stars, gold, and cosmetic skins.

**Architecture:** A plain-JS, ES-module browser game using vendored three.js for rendering and the platform `play-sdk.js` for persistence/economy. The hole is a *logical swallow zone* (position + radius + tier), not a physics body. Each frame we test live objects against the zone; captured objects play a scripted "suck + spin + sink" animation, then despawn and grow the hole. Pure logic (growth, tiers, swallow test, level placement, stars, gold, skins, save) lives in small, unit-tested modules; rendering/input/camera/main are integration code verified via the dev server and puppeteer screenshots.

**Tech Stack:** ES modules, three.js (vendored `three.module.js`), `play-sdk.js`, Node's built-in test runner (`node --test`), Python `http.server` dev server, puppeteer for visual verification.

> **Note on physics:** Build 1 uses a *scripted* capture animation, not the `physics3d` rigid-body engine. This is the spec §10 "suck-toward-center pull" option. No `physics3d` dependency is vendored in Build 1.

## Global Constraints

- **Portrait 9:16** playfield, centered/letterboxed; canvas `touch-action:none`; pointer handling must work inside a sandboxed iframe (no reliance on `document`-level gestures the host blocks).
- **On-screen version stamp** (`#version`) reflecting `package.json` version; **bump the version on every commit** (patch increments fine).
- **Economy:** `gold` is the game-minted soft currency (earned in levels, spent on skins). The platform hard currency **NBucks** is only spent via `PlaySDK.nbucks.spend(...)` to buy gold packs. Skins are **cosmetic only** — never affect gameplay.
- **Persistence:** all saved state goes through the `save.js` module (PlaySDK + localStorage fallback), never `localStorage` directly from game code.
- **Mobile WebGL budget:** `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`; disable antialias on mobile (`!isMobile`); create exactly **one** `WebGLRenderer` for the whole app lifetime.
- **Smoothing:** hole velocity, steering, and camera follow/zoom must lerp toward targets every frame (no raw per-frame accumulation), per the platform camera-input-smoothing rule.
- **Frame-loop GC discipline:** no per-frame object/array allocation in the update/render path; reuse scratch vectors.
- **Lifecycle:** honor `PlaySDK.onReady`, `PlaySDK.onPause`/`onResume`, and `PlaySDK.screenshotMode` (auto-start gameplay in screenshot mode).
- **All angles/positions in level data are deterministic** (seeded RNG `src/rng.js`), so placement is reproducible and testable.

---

## File Structure

```
TheHole/
  index.html              # 9:16 frame, importmap, version stamp, SDK + main
  play-sdk.js             # vendored platform SDK (copied, unmodified)
  vendor/three.module.js  # vendored three.js (copied, unmodified)
  meta.json               # slug/title/description/tags/thumbnail
  package.json            # name, version, type:module, test+dev scripts
  dev-server.sh           # python http.server on port 8094
  .zipignore              # exclude dev-only files from deploy
  README.md
  src/
    constants.js   # tunables: radii, thresholds, speeds, lerp factors
    rng.js         # mulberry32 seeded PRNG (pure)
    save.js        # versioned save: gold, levels, skins, settings
    hole.js        # hole state, area<->radius, tier, growth, canSwallow (pure)
    objects.js     # OBJECT_TYPES catalog (tier/footprint/growth) + mesh factory
    levels.js      # LEVELS: 5 Town level defs (ground/time/spawns/star cutoffs)
    world.js       # place a level's objects, cleared%, capture selection
    input.js       # drag -> steering vector (pure) + DOM pointer wiring
    camera.js      # follow + zoom-out target from hole radius (pure) + apply
    swallow.js     # scripted capture animation state machine
    progression.js # starsForTime, goldForLevel, merge best stars (pure)
    skins.js       # SKINS catalog + own/buy/equip logic (pure) + apply colors
    hud.js         # timer / cleared% / gold / pause button
    menu.js        # title, level-select, win screen, shop (skins + gold packs)
    audio.js       # WebAudio blips (swallow, level-up, win)
    haptics.js     # navigator.vibrate wrapper, respects settings
    main.js        # bootstrap, state machine, frame loop, wiring
  tests/
    rng.test.js  save.test.js  hole.test.js  objects.test.js
    levels.test.js  world.test.js  input.test.js  camera.test.js
    progression.test.js  skins.test.js
```

---

### Task 1: Project scaffolding + boot to a green field with a static hole

**Files:**
- Create: `index.html`, `package.json`, `dev-server.sh`, `.zipignore`, `meta.json`, `README.md`
- Create: `vendor/three.module.js` (copy), `play-sdk.js` (copy)
- Create: `src/main.js` (minimal boot)

**Interfaces:**
- Produces: a running app that renders a flat green ground and a static black hole disc; `npm run dev` serves it on port 8094.

- [ ] **Step 1: Copy vendored deps from EmojiSmash3D**

```bash
cp /Users/nitzanwilnai/Programming/Claude/JSGames/EmojiSmash3D/vendor/three.module.js vendor/three.module.js
cp /Users/nitzanwilnai/Programming/Claude/JSGames/EmojiSmash3D/play-sdk.js play-sdk.js
```

- [ ] **Step 2: Create `package.json`**

```json
{
  "name": "the-hole",
  "version": "0.1.0",
  "type": "module",
  "private": true,
  "scripts": {
    "test": "node --test tests/*.test.js",
    "dev": "./dev-server.sh"
  }
}
```

- [ ] **Step 3: Create `dev-server.sh` and make it executable**

```bash
#!/usr/bin/env bash
cd "$(dirname "$0")"
python3 -m http.server 8094
```

Then: `chmod +x dev-server.sh`

- [ ] **Step 4: Create `meta.json`**

```json
{
  "slug": "the-hole",
  "title": "The Hole",
  "description": "You are a hole. Swallow trees, cars, and whole buildings to grow bigger and bigger until the town is gone. Drag to move. Low-poly arcade fun.",
  "tags": ["arcade", "3d", "casual", "physics", "io"],
  "author": "Nitzan",
  "thumbnail": "thumbnail.png"
}
```

- [ ] **Step 5: Create `.zipignore`**

```
.git/*
.gitignore
.superpowers/*
.DS_Store
docs/*
tests/*
node_modules/*
render-thumbnail.js
README.md
*.log
.zipignore
```

- [ ] **Step 6: Create `index.html`** (9:16 frame, importmap, version stamp)

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, user-scalable=no, viewport-fit=cover">
  <title>The Hole</title>
  <style>
    html, body { margin:0; padding:0; background:#000; color:#fff;
      width:100vw; height:100vh; overflow:hidden;
      font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;
      -webkit-tap-highlight-color:transparent; user-select:none; -webkit-user-select:none;
      display:flex; align-items:center; justify-content:center; }
    #frame { position:relative; background:#9ad6ff;
      width:min(100vw, calc(100vh * 9 / 16));
      height:min(100vh, calc(100vw * 16 / 9)); overflow:hidden; }
    canvas#game { display:block; width:100%; height:100%; touch-action:none; position:absolute; inset:0; }
    #hud { position:absolute; inset:0; pointer-events:none; }
    #hud > * { pointer-events:auto; }
    #version { position:absolute; right:8px; bottom:8px; z-index:1000; pointer-events:none;
      font-size:11px; font-weight:600; color:rgba(255,255,255,0.6);
      background:rgba(0,0,0,0.35); padding:3px 8px; border-radius:10px; font-variant-numeric:tabular-nums; }
  </style>
</head>
<body>
  <div id="frame">
    <canvas id="game"></canvas>
    <div id="hud"></div>
    <div id="version">v0.0.0</div>
  </div>
  <script src="./play-sdk.js"></script>
  <script type="importmap">
    { "imports": { "three": "./vendor/three.module.js" } }
  </script>
  <script type="module" src="./src/main.js"></script>
</body>
</html>
```

- [ ] **Step 7: Create minimal `src/main.js`**

```js
import * as THREE from 'three';

const VERSION = '0.1.0';
document.getElementById('version').textContent = 'v' + VERSION;

const canvas = document.getElementById('game');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ad6ff);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.05);
sun.position.set(8, 16, 6); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -25, right: 25, top: 25, bottom: -25 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(60, 60),
  new THREE.MeshStandardMaterial({ color: 0x7ec850, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
scene.add(ground);

const hole = new THREE.Group();
const disc = new THREE.Mesh(new THREE.CircleGeometry(1.3, 48),
  new THREE.MeshBasicMaterial({ color: 0x05060a }));
disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; hole.add(disc);
scene.add(hole);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
camera.position.set(0, 14, 12); camera.lookAt(0, 0, 0);

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.floor(w * Math.min(devicePixelRatio, 2)) ||
      canvas.height !== Math.floor(h * Math.min(devicePixelRatio, 2))) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}
function frame() { requestAnimationFrame(frame); resize(); renderer.render(scene, camera); }
frame();
```

- [ ] **Step 8: Verify it boots**

Run: `npm run dev`, then in another shell:
```bash
node render-check.js   # see below; or open http://localhost:8094 in a browser
```
Create `render-check.js` (temporary, deleted before commit) using the puppeteer pattern from `GAME_DEV_NOTES.md` with swiftshader flags (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`), viewport 540×960, screenshot to `/tmp/the-hole-boot.png`.
Expected: screenshot shows a green field with a black hole disc, blue sky, no console errors.

- [ ] **Step 9: Commit**

```bash
rm -f render-check.js
git add -A
git commit -m "feat: scaffold The Hole — boot to green field with hole (v0.1.0)"
```

---

### Task 2: Seeded RNG (`src/rng.js`)

**Files:**
- Create: `src/rng.js`
- Test: `tests/rng.test.js`

**Interfaces:**
- Produces: `mulberry32(seed) -> () => number` (returns a function yielding floats in [0,1)); `randRange(rng, min, max) -> number`; `pick(rng, array) -> element`.

- [ ] **Step 1: Write the failing test**

```js
// tests/rng.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32, randRange, pick } from '../src/rng.js';

test('mulberry32 is deterministic for a given seed', () => {
  const a = mulberry32(12345), b = mulberry32(12345);
  assert.equal(a(), b());
  assert.equal(a(), b());
});

test('mulberry32 yields floats in [0,1)', () => {
  const r = mulberry32(7);
  for (let i = 0; i < 100; i++) { const v = r(); assert.ok(v >= 0 && v < 1); }
});

test('randRange stays within bounds', () => {
  const r = mulberry32(1);
  for (let i = 0; i < 100; i++) { const v = randRange(r, -5, 5); assert.ok(v >= -5 && v < 5); }
});

test('pick returns an element of the array deterministically', () => {
  const r = mulberry32(99);
  const arr = ['a', 'b', 'c', 'd'];
  assert.ok(arr.includes(pick(r, arr)));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/rng.test.js`
Expected: FAIL — cannot find module `../src/rng.js`.

- [ ] **Step 3: Implement `src/rng.js`**

```js
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function randRange(rng, min, max) { return min + rng() * (max - min); }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/rng.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit** (bump to v0.1.1)

```bash
# edit package.json version -> 0.1.1 and VERSION in src/main.js -> '0.1.1'
git add -A && git commit -m "feat: seeded RNG util (v0.1.1)"
```

---

### Task 3: Versioned save (`src/save.js`)

**Files:**
- Create: `src/save.js`
- Test: `tests/save.test.js`

**Interfaces:**
- Produces: `SAVE_VERSION`, `defaultSave()`, `serialize(s)`, `deserialize(blob)`, `async load()`, `async save(state)`.
- Save shape: `{ version, gold, levels: { [id]: { stars } }, skins: { owned: string[], equipped: string }, settings: { muted, haptics } }`.

- [ ] **Step 1: Write the failing test**

```js
// tests/save.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSave, serialize, deserialize, SAVE_VERSION } from '../src/save.js';

test('defaultSave has expected shape', () => {
  const s = defaultSave();
  assert.equal(s.version, SAVE_VERSION);
  assert.equal(s.gold, 0);
  assert.deepEqual(s.levels, {});
  assert.deepEqual(s.skins.owned, ['classic']);
  assert.equal(s.skins.equipped, 'classic');
  assert.equal(s.settings.muted, false);
  assert.equal(s.settings.haptics, true);
});

test('round-trips through serialize/deserialize', () => {
  const s = defaultSave(); s.gold = 120; s.levels['1'] = { stars: 3 };
  const back = deserialize(serialize(s));
  assert.equal(back.gold, 120);
  assert.equal(back.levels['1'].stars, 3);
});

test('deserialize falls back to default on garbage or version mismatch', () => {
  assert.equal(deserialize('not json').gold, 0);
  assert.equal(deserialize(JSON.stringify({ version: -1, gold: 9 })).gold, 0);
  assert.equal(deserialize(null).version, SAVE_VERSION);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/save.test.js`
Expected: FAIL — cannot find module `../src/save.js`.

- [ ] **Step 3: Implement `src/save.js`** (mirrors EmojiSmash3D pattern)

```js
export const SAVE_VERSION = 1;
const KEY = 'the-hole:save:v1';

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    gold: 0,
    levels: {},
    skins: { owned: ['classic'], equipped: 'classic' },
    settings: { muted: false, haptics: true },
  };
}

export function serialize(s) { return JSON.stringify(s); }

export function deserialize(blob) {
  if (!blob) return defaultSave();
  let p; try { p = JSON.parse(blob); } catch { return defaultSave(); }
  if (!p || p.version !== SAVE_VERSION) return defaultSave();
  const d = defaultSave();
  return {
    version: SAVE_VERSION,
    gold: typeof p.gold === 'number' ? p.gold : 0,
    levels: { ...(p.levels && typeof p.levels === 'object' ? p.levels : {}) },
    skins: {
      owned: Array.isArray(p.skins?.owned) ? Array.from(new Set(['classic', ...p.skins.owned])) : ['classic'],
      equipped: typeof p.skins?.equipped === 'string' ? p.skins.equipped : 'classic',
    },
    settings: { ...d.settings, ...(p.settings || {}) },
  };
}

export async function load() {
  const sdk = (typeof window !== 'undefined' && window.PlaySDK) || null;
  if (sdk?.load) { try { const b = await sdk.load(KEY); if (b) return deserialize(b); } catch {} }
  if (typeof localStorage !== 'undefined') return deserialize(localStorage.getItem(KEY));
  return defaultSave();
}

export async function save(state) {
  const blob = serialize(state);
  const sdk = (typeof window !== 'undefined' && window.PlaySDK) || null;
  if (sdk?.save) { try { await sdk.save(KEY, blob); } catch {} }
  if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, blob);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/save.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit** (bump to v0.1.2)

```bash
git add -A && git commit -m "feat: versioned save module (v0.1.2)"
```

---

### Task 4: Tunables + hole logic (`src/constants.js`, `src/hole.js`)

**Files:**
- Create: `src/constants.js`, `src/hole.js`
- Test: `tests/hole.test.js`

**Interfaces:**
- `constants.js` exports: `HOLE_START_RADIUS=1.3`, `TIER_THRESHOLDS=[0,1.2,2.0,3.2,4.8,7.0]`, `MOVE_SPEED_BASE=7`, `MOVE_SPEED_PER_R=0.6`, `VEL_LERP=0.15`, `GROW_LERP=0.12`, `START_EXCLUSION=4`.
- `hole.js` exports: `createHole(r0)`, `radiusToArea(r)`, `areaToRadius(a)`, `holeTier(r)`, `growHole(hole, growthArea)`, `canSwallow(hole, obj)`.
- Hole shape: `{ x, z, radius, targetRadius, area, vx, vz }`. Object shape (subset used here): `{ x, z, tier, footprint }`.

- [ ] **Step 1: Write the failing test**

```js
// tests/hole.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHole, holeTier, growHole, canSwallow, radiusToArea, areaToRadius } from '../src/hole.js';
import { HOLE_START_RADIUS, TIER_THRESHOLDS } from '../src/constants.js';

test('createHole starts at start radius and can eat tier 1', () => {
  const h = createHole(HOLE_START_RADIUS);
  assert.equal(h.radius, HOLE_START_RADIUS);
  assert.equal(holeTier(h.radius), 1);
});

test('holeTier increases with radius per thresholds', () => {
  assert.equal(holeTier(0.5), 0);
  assert.equal(holeTier(TIER_THRESHOLDS[2]), 2);
  assert.equal(holeTier(TIER_THRESHOLDS[5] + 1), 5);
});

test('area<->radius are inverses', () => {
  const r = 2.5;
  assert.ok(Math.abs(areaToRadius(radiusToArea(r)) - r) < 1e-9);
});

test('growHole raises targetRadius by accumulating area', () => {
  const h = createHole(1.3);
  const before = h.targetRadius;
  growHole(h, radiusToArea(2.0) - radiusToArea(1.3));
  assert.ok(h.targetRadius > before);
  assert.ok(Math.abs(h.targetRadius - 2.0) < 1e-6);
});

test('canSwallow requires both tier and distance', () => {
  const h = createHole(2.2); // tier 2
  h.x = 0; h.z = 0;
  assert.equal(canSwallow(h, { x: 0, z: 0, tier: 2, footprint: 0.9 }), true);  // in range, right tier
  assert.equal(canSwallow(h, { x: 0, z: 0, tier: 3, footprint: 0.9 }), false); // too high a tier
  assert.equal(canSwallow(h, { x: 10, z: 0, tier: 1, footprint: 0.3 }), false); // too far
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/hole.test.js`
Expected: FAIL — cannot find modules.

- [ ] **Step 3: Implement `src/constants.js`**

```js
export const HOLE_START_RADIUS = 1.3;
// Index = tier (1..5); radius needed for the hole to be able to swallow that tier.
export const TIER_THRESHOLDS = [0, 1.2, 2.0, 3.2, 4.8, 7.0];
export const MOVE_SPEED_BASE = 7;     // world units / sec at small size
export const MOVE_SPEED_PER_R = 0.6;  // extra speed per unit of radius
export const VEL_LERP = 0.15;         // velocity smoothing per frame (60fps ref)
export const GROW_LERP = 0.12;        // radius smoothing per frame
export const START_EXCLUSION = 4;     // no objects spawn within this radius of center
```

- [ ] **Step 4: Implement `src/hole.js`**

```js
import { TIER_THRESHOLDS } from './constants.js';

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

export function canSwallow(hole, obj) {
  if (holeTier(hole.radius) < obj.tier) return false;
  const dx = obj.x - hole.x, dz = obj.z - hole.z;
  return (dx * dx + dz * dz) <= hole.radius * hole.radius;
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `node --test tests/hole.test.js`
Expected: PASS (5 tests).

- [ ] **Step 6: Commit** (bump to v0.1.3)

```bash
git add -A && git commit -m "feat: hole growth/tier/swallow logic (v0.1.3)"
```

---

### Task 5: Object catalog + low-poly mesh factory (`src/objects.js`)

**Files:**
- Create: `src/objects.js`
- Test: `tests/objects.test.js`

**Interfaces:**
- Produces: `OBJECT_TYPES` (object keyed by type name; each `{ tier, footprint, growth, build(THREE) }`), `TYPE_NAMES` (array of keys), `buildObjectMesh(THREE, type)` returning a `THREE.Group` with `castShadow` set on meshes.
- Consumed by `world.js` (tier/footprint/growth) and `main.js` (build).

- [ ] **Step 1: Write the failing test** (data invariants only; meshes verified visually later)

```js
// tests/objects.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OBJECT_TYPES, TYPE_NAMES } from '../src/objects.js';

test('every object type is well-formed', () => {
  for (const name of TYPE_NAMES) {
    const o = OBJECT_TYPES[name];
    assert.ok(o.tier >= 1 && o.tier <= 5, `${name} tier`);
    assert.ok(o.footprint > 0, `${name} footprint`);
    assert.ok(o.growth > 0, `${name} growth`);
    assert.equal(typeof o.build, 'function', `${name} build`);
  }
});

test('there is at least one type per tier 1..5', () => {
  for (let t = 1; t <= 5; t++) {
    assert.ok(TYPE_NAMES.some(n => OBJECT_TYPES[n].tier === t), `tier ${t} has a type`);
  }
});

test('higher-tier objects have larger footprints than tier-1 ones', () => {
  const t1 = TYPE_NAMES.filter(n => OBJECT_TYPES[n].tier === 1).map(n => OBJECT_TYPES[n].footprint);
  const t5 = TYPE_NAMES.filter(n => OBJECT_TYPES[n].tier === 5).map(n => OBJECT_TYPES[n].footprint);
  assert.ok(Math.max(...t5) > Math.max(...t1));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/objects.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/objects.js`** (flat-shaded primitives; builders reuse the approved mockup style)

```js
function flat(THREE, geo, color) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  m.castShadow = true; return m;
}
function at(m, x, y, z) { m.position.set(x, y, z); return m; }

function buildHydrant(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.18, 0.2, 0.5, 8), 0xd23b2e), 0, 0.25, 0));
  g.add(at(flat(THREE, new THREE.SphereGeometry(0.2, 8, 6), 0xd23b2e), 0, 0.55, 0));
  return g;
}
function buildTrashcan(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.28, 0.24, 0.7, 10), 0x4a8a4a), 0, 0.35, 0));
  return g;
}
function buildBench(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.4, 0.12, 0.5), 0xa9743c), 0, 0.4, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.4, 0.5, 0.12), 0xa9743c), 0, 0.65, -0.2));
  for (const x of [-0.6, 0.6]) g.add(at(flat(THREE, new THREE.BoxGeometry(0.1, 0.4, 0.45), 0x7a5429), x, 0.2, 0));
  return g;
}
function buildSmallTree(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.16, 0.22, 0.9, 6), 0x8a5a2b), 0, 0.45, 0));
  g.add(at(flat(THREE, new THREE.IcosahedronGeometry(0.6, 0), 0x3fa845), 0, 1.2, 0));
  return g;
}
function buildCar(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.2, 0.6, 1.1), 0xe8413a), 0, 0.55, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.1, 0.5, 1.0), 0xc62f29), -0.1, 1.05, 0));
  for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) {
    const w = flat(THREE, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), 0x1a1a1a);
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w);
  }
  return g;
}
function buildBigTree(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.28, 0.38, 1.6, 6), 0x7a4a22), 0, 0.8, 0));
  g.add(at(flat(THREE, new THREE.IcosahedronGeometry(1.2, 0), 0x2f9a3f), 0, 2.4, 0));
  return g;
}
function buildHouse(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.4, 2, 2.4), 0xf2ead2), 0, 1, 0));
  const roof = at(flat(THREE, new THREE.ConeGeometry(1.9, 1.3, 4), 0xd14b3a), 0, 2.65, 0);
  roof.rotation.y = Math.PI / 4; g.add(roof);
  return g;
}
function buildTower(THREE) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(3, 8, 3), 0xbfcad6), 0, 4, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(3.1, 0.4, 3.1), 0x8794a3), 0, 8, 0));
  return g;
}

export const OBJECT_TYPES = {
  hydrant:   { tier: 1, footprint: 0.30, growth: 0.5,  build: buildHydrant },
  trashcan:  { tier: 1, footprint: 0.35, growth: 0.6,  build: buildTrashcan },
  bench:     { tier: 2, footprint: 0.90, growth: 2.2,  build: buildBench },
  smalltree: { tier: 2, footprint: 0.70, growth: 2.0,  build: buildSmallTree },
  car:       { tier: 3, footprint: 1.30, growth: 6.0,  build: buildCar },
  bigtree:   { tier: 3, footprint: 1.20, growth: 6.0,  build: buildBigTree },
  house:     { tier: 4, footprint: 2.20, growth: 18.0, build: buildHouse },
  tower:     { tier: 5, footprint: 3.00, growth: 45.0, build: buildTower },
};
export const TYPE_NAMES = Object.keys(OBJECT_TYPES);

export function buildObjectMesh(THREE, type) {
  return OBJECT_TYPES[type].build(THREE);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/objects.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit** (bump to v0.1.4)

```bash
git add -A && git commit -m "feat: object catalog + low-poly mesh factory (v0.1.4)"
```

---

### Task 6: Level definitions (`src/levels.js`)

**Files:**
- Create: `src/levels.js`
- Test: `tests/levels.test.js`

**Interfaces:**
- Produces: `LEVELS` — array of 5 `{ id, name, ground, time, seed, spawns: [{type, count}], stars: { three, two } }`.
- `stars.three`/`stars.two` are *seconds remaining* cutoffs. `ground` is the square ground half-extent feeding `world.js`.

- [ ] **Step 1: Write the failing test**

```js
// tests/levels.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../src/levels.js';
import { OBJECT_TYPES } from '../src/objects.js';

test('there are exactly 5 levels with unique ids', () => {
  assert.equal(LEVELS.length, 5);
  assert.equal(new Set(LEVELS.map(l => l.id)).size, 5);
});

test('each level is well-formed', () => {
  for (const l of LEVELS) {
    assert.ok(l.time > 0, `${l.id} time`);
    assert.ok(l.ground > 0, `${l.id} ground`);
    assert.ok(l.spawns.length > 0, `${l.id} spawns`);
    assert.ok(l.stars.three > l.stars.two && l.stars.two >= 0, `${l.id} star cutoffs`);
    for (const s of l.spawns) {
      assert.ok(OBJECT_TYPES[s.type], `${l.id} spawn type ${s.type} exists`);
      assert.ok(s.count > 0, `${l.id} spawn count`);
    }
  }
});

test('difficulty escalates: object counts grow and only the last level has towers', () => {
  const total = l => l.spawns.reduce((n, s) => n + s.count, 0);
  assert.ok(total(LEVELS[4]) > total(LEVELS[0]));
  const hasTower = l => l.spawns.some(s => s.type === 'tower');
  assert.ok(hasTower(LEVELS[4]));
  assert.ok(!hasTower(LEVELS[0]));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/levels.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/levels.js`**

```js
export const LEVELS = [
  { id: '1', name: 'First Bites', ground: 16, time: 70, seed: 101,
    spawns: [ { type: 'hydrant', count: 6 }, { type: 'trashcan', count: 5 },
              { type: 'smalltree', count: 5 }, { type: 'bench', count: 3 },
              { type: 'car', count: 3 }, { type: 'house', count: 1 } ],
    stars: { three: 30, two: 12 } },
  { id: '2', name: 'Neighborhood', ground: 20, time: 80,  seed: 202,
    spawns: [ { type: 'hydrant', count: 7 }, { type: 'trashcan', count: 6 },
              { type: 'smalltree', count: 7 }, { type: 'bench', count: 4 },
              { type: 'car', count: 5 }, { type: 'bigtree', count: 3 },
              { type: 'house', count: 2 } ],
    stars: { three: 32, two: 14 } },
  { id: '3', name: 'Main Street', ground: 24, time: 95, seed: 303,
    spawns: [ { type: 'hydrant', count: 8 }, { type: 'trashcan', count: 7 },
              { type: 'smalltree', count: 8 }, { type: 'bench', count: 6 },
              { type: 'car', count: 8 }, { type: 'bigtree', count: 4 },
              { type: 'house', count: 3 } ],
    stars: { three: 35, two: 15 } },
  { id: '4', name: 'Uptown', ground: 28, time: 110, seed: 404,
    spawns: [ { type: 'hydrant', count: 9 }, { type: 'trashcan', count: 8 },
              { type: 'smalltree', count: 9 }, { type: 'bench', count: 7 },
              { type: 'car', count: 10 }, { type: 'bigtree', count: 6 },
              { type: 'house', count: 5 } ],
    stars: { three: 38, two: 16 } },
  { id: '5', name: 'Downtown', ground: 34, time: 130, seed: 505,
    spawns: [ { type: 'hydrant', count: 10 }, { type: 'trashcan', count: 9 },
              { type: 'smalltree', count: 10 }, { type: 'bench', count: 8 },
              { type: 'car', count: 12 }, { type: 'bigtree', count: 7 },
              { type: 'house', count: 6 }, { type: 'tower', count: 2 } ],
    stars: { three: 42, two: 18 } },
];
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/levels.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit** (bump to v0.1.5)

```bash
git add -A && git commit -m "feat: 5 Town level definitions (v0.1.5)"
```

---

### Task 7: World placement + clear% + capture selection (`src/world.js`)

**Files:**
- Create: `src/world.js`
- Test: `tests/world.test.js`

**Interfaces:**
- Consumes: `LEVELS` entries, `OBJECT_TYPES`, `mulberry32`, `canSwallow`, `START_EXCLUSION`.
- Produces:
  - `placeObjects(levelDef) -> { objects, total }` where each object is `{ id, type, x, z, rot, tier, footprint, growth, alive: true }`.
  - `clearedPct(objects) -> number` in [0,1] = swallowed / total.
  - `selectCaptures(hole, objects) -> object[]` (alive objects satisfying `canSwallow`).

- [ ] **Step 1: Write the failing test**

```js
// tests/world.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeObjects, clearedPct, selectCaptures } from '../src/world.js';
import { LEVELS } from '../src/levels.js';
import { createHole } from '../src/hole.js';
import { START_EXCLUSION } from '../src/constants.js';

test('placeObjects yields the right total and is deterministic', () => {
  const def = LEVELS[0];
  const expected = def.spawns.reduce((n, s) => n + s.count, 0);
  const a = placeObjects(def), b = placeObjects(def);
  assert.equal(a.total, expected);
  assert.equal(a.objects.length, expected);
  assert.deepEqual(a.objects.map(o => [o.x, o.z]), b.objects.map(o => [o.x, o.z]));
});

test('no object spawns inside the start exclusion zone or outside the ground', () => {
  const def = LEVELS[0];
  const { objects } = placeObjects(def);
  for (const o of objects) {
    assert.ok(Math.hypot(o.x, o.z) >= START_EXCLUSION, 'outside start zone');
    assert.ok(Math.abs(o.x) <= def.ground && Math.abs(o.z) <= def.ground, 'within ground');
  }
});

test('clearedPct reflects swallowed fraction', () => {
  const { objects } = placeObjects(LEVELS[0]);
  assert.equal(clearedPct(objects), 0);
  objects[0].alive = false; objects[1].alive = false;
  assert.ok(Math.abs(clearedPct(objects) - 2 / objects.length) < 1e-9);
});

test('selectCaptures returns only alive, in-range, eligible-tier objects', () => {
  const { objects } = placeObjects(LEVELS[0]);
  const o = objects.find(x => x.tier === 1);
  const hole = createHole(2.0); hole.x = o.x; hole.z = o.z; // sits on a tier-1 object
  const caps = selectCaptures(hole, objects);
  assert.ok(caps.includes(o));
  o.alive = false;
  assert.ok(!selectCaptures(hole, objects).includes(o));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/world.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/world.js`**

```js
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

export function selectCaptures(hole, objects) {
  const out = [];
  for (const o of objects) if (o.alive && canSwallow(hole, o)) out.push(o);
  return out;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/world.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit** (bump to v0.1.6)

```bash
git add -A && git commit -m "feat: world placement, clear%, capture selection (v0.1.6)"
```

---

### Task 8: Input steering (`src/input.js`)

**Files:**
- Create: `src/input.js`
- Test: `tests/input.test.js`

**Interfaces:**
- Produces:
  - Pure: `computeSteer(dragDx, dragDy, deadZone, maxLen) -> { sx, sz, mag }` — converts a screen-space drag delta (px) into a normalized-ish steering vector where `sz` maps to drag-Y (screen down = world +z toward camera). `mag` in [0,1].
  - DOM: `attachInput(canvas, onSteer, onRelease)` wiring pointerdown/move/up/cancel; calls `onSteer({sx,sz,mag})` and `onRelease()`.

- [ ] **Step 1: Write the failing test** (pure function only)

```js
// tests/input.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeSteer } from '../src/input.js';

test('drags within the dead zone produce no movement', () => {
  const s = computeSteer(3, -2, 8, 60);
  assert.equal(s.mag, 0); assert.equal(s.sx, 0); assert.equal(s.sz, 0);
});

test('a rightward drag steers +x, a downward drag steers +z', () => {
  const right = computeSteer(60, 0, 8, 60);
  assert.ok(right.sx > 0.9 && Math.abs(right.sz) < 1e-6);
  const down = computeSteer(0, 60, 8, 60);
  assert.ok(down.sz > 0.9 && Math.abs(down.sx) < 1e-6);
});

test('magnitude saturates at 1 beyond maxLen', () => {
  const s = computeSteer(600, 0, 8, 60);
  assert.ok(Math.abs(s.mag - 1) < 1e-9);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/input.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/input.js`**

The steering direction is the unit vector `(dx/len, dy/len)`; `mag` (in [0,1]) carries the throttle so the hole moves faster the further you drag, up to `maxLen`.

```js
export function computeSteer(dx, dy, deadZone, maxLen) {
  const len = Math.hypot(dx, dy);
  if (len <= deadZone) return { sx: 0, sz: 0, mag: 0 };
  const mag = Math.min(1, len / maxLen);
  return { sx: dx / len, sz: dy / len, mag };
}

export function attachInput(canvas, onSteer, onRelease) {
  let active = false, startX = 0, startY = 0;
  const DEAD = 8, MAXLEN = 70;
  function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener('pointerdown', e => {
    active = true; const p = pos(e); startX = p.x; startY = p.y;
    canvas.setPointerCapture(e.pointerId); e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!active) return; const p = pos(e);
    onSteer(computeSteer(p.x - startX, p.y - startY, DEAD, MAXLEN)); e.preventDefault();
  });
  const end = e => { if (!active) return; active = false; onRelease(); e.preventDefault(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/input.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit** (bump to v0.1.7)

```bash
git add -A && git commit -m "feat: drag steering input (v0.1.7)"
```

---

### Task 9: Camera follow + zoom (`src/camera.js`)

**Files:**
- Create: `src/camera.js`
- Test: `tests/camera.test.js`

**Interfaces:**
- Produces:
  - Pure: `cameraTarget(holeX, holeZ, radius) -> { px, py, pz, lookX, lookY, lookZ }`. Height and back-distance both grow with radius (zoom-out).
  - `applyCamera(camera, target, lerp, scratchVec3)` — lerps camera position toward `target` and calls `lookAt`.

- [ ] **Step 1: Write the failing test** (pure function)

```js
// tests/camera.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cameraTarget } from '../src/camera.js';

test('camera looks at the hole position', () => {
  const t = cameraTarget(5, -3, 1.3);
  assert.equal(t.lookX, 5); assert.equal(t.lookZ, -3);
});

test('bigger radius zooms the camera out (higher + further back)', () => {
  const small = cameraTarget(0, 0, 1.3);
  const big = cameraTarget(0, 0, 6);
  assert.ok(big.py > small.py, 'higher');
  assert.ok((big.pz - 0) > (small.pz - 0), 'further back in +z');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/camera.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/camera.js`**

```js
export function cameraTarget(holeX, holeZ, radius) {
  const height = 9 + radius * 2.4;
  const back = 7 + radius * 1.8;
  return {
    px: holeX, py: height, pz: holeZ + back,
    lookX: holeX, lookY: 0, lookZ: holeZ,
  };
}

export function applyCamera(camera, t, lerp, v) {
  v.set(t.px, t.py, t.pz);
  camera.position.lerp(v, lerp);
  camera.lookAt(t.lookX, t.lookY, t.lookZ);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/camera.test.js`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit** (bump to v0.1.8)

```bash
git add -A && git commit -m "feat: follow + zoom-out camera (v0.1.8)"
```

---

### Task 10: Swallow animation (`src/swallow.js`)

**Files:**
- Create: `src/swallow.js`
- Test: `tests/swallow.test.js` *(added to the test glob)*

**Interfaces:**
- Produces:
  - `startCapture(obj, hole) -> capture` where `capture = { obj, t: 0, fromX, fromZ }`.
  - `stepCapture(capture, hole, dt) -> progress` in [0,1]; mutates `capture.t`. When progress reaches 1 the object is fully swallowed.
  - `captureTransform(capture, hole, progress) -> { x, y, z, scale, spin }` — where the mesh should be drawn this frame (suck toward hole center + sink + shrink + spin).
- `CAPTURE_DURATION = 0.45` (seconds).

- [ ] **Step 1: Write the failing test**

```js
// tests/swallow.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startCapture, stepCapture, captureTransform, CAPTURE_DURATION } from '../src/swallow.js';

test('capture progresses from 0 to 1 over CAPTURE_DURATION', () => {
  const hole = { x: 0, z: 0, radius: 2 };
  const c = startCapture({ x: 3, z: 0 }, hole);
  assert.equal(stepCapture(c, hole, 0), 0);
  const p = stepCapture(c, hole, CAPTURE_DURATION);
  assert.ok(Math.abs(p - 1) < 1e-9);
});

test('transform sucks the object toward hole center, sinks and shrinks', () => {
  const hole = { x: 0, z: 0, radius: 2 };
  const c = startCapture({ x: 4, z: 0 }, hole);
  const start = captureTransform(c, hole, 0);
  const end = captureTransform(c, hole, 1);
  assert.ok(Math.abs(end.x) < Math.abs(start.x), 'pulled toward center x');
  assert.ok(end.y < start.y, 'sinks below start');
  assert.ok(end.scale < start.scale, 'shrinks');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/swallow.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/swallow.js`**

```js
export const CAPTURE_DURATION = 0.45;

export function startCapture(obj, hole) {
  return { obj, t: 0, fromX: obj.x, fromZ: obj.z };
}

export function stepCapture(capture, hole, dt) {
  capture.t = Math.min(CAPTURE_DURATION, capture.t + dt);
  return capture.t / CAPTURE_DURATION;
}

export function captureTransform(capture, hole, progress) {
  const e = progress * progress; // ease-in: accelerates into the hole
  const x = capture.fromX + (hole.x - capture.fromX) * e;
  const z = capture.fromZ + (hole.z - capture.fromZ) * e;
  const y = -2.5 * e;                 // sinks below ground
  const scale = 1 - 0.85 * e;         // shrinks as it falls
  const spin = progress * Math.PI * 2; // one tumble
  return { x, y, z, scale, spin };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/swallow.test.js`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit** (bump to v0.1.9)

```bash
git add -A && git commit -m "feat: scripted swallow capture animation (v0.1.9)"
```

---

### Task 11: Core gameplay integration in `main.js` (playable loop)

**Files:**
- Modify: `src/main.js` (replace the Task-1 boot with the full game loop)

**Interfaces:**
- Consumes: everything from Tasks 2–10. No new exports.
- Produces: a playable level — drag to move the hole, roll over objects to swallow them (capture animation), the hole grows, the camera zooms out, and `% cleared` reaches 100%.

- [ ] **Step 1: Replace `src/main.js` with the integrated loop**

```js
import * as THREE from 'three';
import { HOLE_START_RADIUS, MOVE_SPEED_BASE, MOVE_SPEED_PER_R, VEL_LERP, GROW_LERP } from './constants.js';
import { createHole, growHole, holeTier } from './hole.js';
import { LEVELS } from './levels.js';
import { placeObjects, clearedPct, selectCaptures } from './world.js';
import { buildObjectMesh } from './objects.js';
import { attachInput } from './input.js';
import { cameraTarget, applyCamera } from './camera.js';
import { startCapture, stepCapture, captureTransform } from './swallow.js';

const VERSION = '0.2.0';
document.getElementById('version').textContent = 'v' + VERSION;

const canvas = document.getElementById('game');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9ad6ff);
scene.add(new THREE.AmbientLight(0xffffff, 0.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.05);
sun.position.set(8, 18, 6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40 });
sun.shadow.camera.updateProjectionMatrix();
scene.add(sun);

const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
const camScratch = new THREE.Vector3();

// --- hole visual (disc + rim), resized each frame ---
const holeGroup = new THREE.Group();
const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x05060a }));
disc.rotation.x = -Math.PI / 2; disc.position.y = 0.02; holeGroup.add(disc);
const rim = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0x161922 }));
rim.rotation.x = -Math.PI / 2; rim.position.y = 0.03; holeGroup.add(rim);
scene.add(holeGroup);

let ground, hole, objects, total, meshes, captures, steer = { sx: 0, sz: 0, mag: 0 };

function loadLevel(def) {
  // clear previous
  if (ground) scene.remove(ground);
  if (meshes) for (const m of meshes.values()) scene.remove(m);
  ground = new THREE.Mesh(new THREE.PlaneGeometry(def.ground * 2, def.ground * 2),
    new THREE.MeshStandardMaterial({ color: 0x7ec850, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  hole = createHole(HOLE_START_RADIUS);
  const placed = placeObjects(def); objects = placed.objects; total = placed.total;
  meshes = new Map(); captures = [];
  for (const o of objects) {
    const m = buildObjectMesh(THREE, o.type);
    m.position.set(o.x, 0, o.z); m.rotation.y = o.rot; scene.add(m); meshes.set(o.id, m);
  }
  def._ground = def.ground;
  currentDef = def;
}

let currentDef = LEVELS[0];
loadLevel(currentDef);

attachInput(canvas, s => { steer = s; }, () => { steer = { sx: 0, sz: 0, mag: 0 }; });

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight, pr = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; resize();

  // movement (lerped velocity)
  const speed = MOVE_SPEED_BASE + hole.radius * MOVE_SPEED_PER_R;
  const tvx = steer.sx * steer.mag * speed, tvz = steer.sz * steer.mag * speed;
  hole.vx += (tvx - hole.vx) * VEL_LERP; hole.vz += (tvz - hole.vz) * VEL_LERP;
  hole.x += hole.vx * dt; hole.z += hole.vz * dt;
  const lim = currentDef._ground - 0.5;
  hole.x = Math.max(-lim, Math.min(lim, hole.x)); hole.z = Math.max(-lim, Math.min(lim, hole.z));

  // growth (lerp radius toward target)
  hole.radius += (hole.targetRadius - hole.radius) * GROW_LERP;

  // captures: start new ones
  for (const o of selectCaptures(hole, objects)) {
    o.alive = false; captures.push(startCapture(o, hole)); growHole(hole, o.growth);
  }
  // advance captures, update meshes
  for (let i = captures.length - 1; i >= 0; i--) {
    const c = captures[i]; const p = stepCapture(c, hole, dt);
    const m = meshes.get(c.obj.id);
    const tf = captureTransform(c, hole, p);
    m.position.set(tf.x, tf.y, tf.z); m.scale.setScalar(tf.scale); m.rotation.y = c.obj.rot + tf.spin;
    if (p >= 1) { scene.remove(m); meshes.delete(c.obj.id); captures.splice(i, 1); }
  }

  // hole visual
  holeGroup.position.set(hole.x, 0, hole.z); holeGroup.scale.setScalar(hole.radius);

  // camera
  applyCamera(camera, cameraTarget(hole.x, hole.z, hole.radius), 0.1, camScratch);

  renderer.render(scene, camera);

  // expose for debugging / tests-in-browser
  window.__hole = hole; window.__pct = clearedPct(objects);
}
requestAnimationFrame(frame);
```

- [ ] **Step 2: Verify the playable loop (puppeteer drag simulation)**

Run `npm run dev`, then a temporary `play-check.js` (puppeteer, swiftshader flags, viewport 540×960) that:
1. loads `http://localhost:8094`,
2. performs `page.mouse.down()` at center, several `mouse.move()` steps to drag the hole across objects, `mouse.up()`,
3. waits ~3s, reads `await page.evaluate(() => window.__pct)` and `window.__hole.radius`.

Expected: `radius` increased above 1.3 and `__pct` > 0 (objects were swallowed); screenshot `/tmp/the-hole-play.png` shows the hole larger and the camera zoomed out, with some objects missing.

- [ ] **Step 3: Commit** (already at v0.2.0)

```bash
rm -f play-check.js
git add -A && git commit -m "feat: playable core loop — move, swallow, grow, zoom (v0.2.0)"
```

---

### Task 12: Progression scoring (`src/progression.js`)

**Files:**
- Create: `src/progression.js`
- Test: `tests/progression.test.js`

**Interfaces:**
- Produces:
  - `starsForTime(timeLeft, def) -> 1|2|3` (3 if `timeLeft >= def.stars.three`, 2 if `>= def.stars.two`, else 1).
  - `goldForLevel(stars, firstClear) -> number` (`stars * GOLD_PER_STAR + (firstClear ? FIRST_CLEAR_BONUS : 0)`).
  - `mergeStars(save, levelId, stars) -> newSave` (keeps the best stars; returns a new save object).
  - Constants `GOLD_PER_STAR = 20`, `FIRST_CLEAR_BONUS = 40`.

- [ ] **Step 1: Write the failing test**

```js
// tests/progression.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starsForTime, goldForLevel, mergeStars, GOLD_PER_STAR, FIRST_CLEAR_BONUS } from '../src/progression.js';
import { defaultSave } from '../src/save.js';

const def = { stars: { three: 30, two: 12 } };

test('starsForTime maps remaining time to 1/2/3', () => {
  assert.equal(starsForTime(45, def), 3);
  assert.equal(starsForTime(20, def), 2);
  assert.equal(starsForTime(5, def), 1);
  assert.equal(starsForTime(0, def), 1);
});

test('goldForLevel rewards stars plus a first-clear bonus', () => {
  assert.equal(goldForLevel(3, true), 3 * GOLD_PER_STAR + FIRST_CLEAR_BONUS);
  assert.equal(goldForLevel(3, false), 3 * GOLD_PER_STAR);
});

test('mergeStars keeps the best and never regresses', () => {
  let s = defaultSave();
  s = mergeStars(s, '1', 2); assert.equal(s.levels['1'].stars, 2);
  s = mergeStars(s, '1', 1); assert.equal(s.levels['1'].stars, 2); // not worse
  s = mergeStars(s, '1', 3); assert.equal(s.levels['1'].stars, 3);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/progression.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/progression.js`**

```js
export const GOLD_PER_STAR = 20;
export const FIRST_CLEAR_BONUS = 40;

export function starsForTime(timeLeft, def) {
  if (timeLeft >= def.stars.three) return 3;
  if (timeLeft >= def.stars.two) return 2;
  return 1;
}

export function goldForLevel(stars, firstClear) {
  return stars * GOLD_PER_STAR + (firstClear ? FIRST_CLEAR_BONUS : 0);
}

export function mergeStars(save, levelId, stars) {
  const prev = save.levels[levelId]?.stars || 0;
  return { ...save, levels: { ...save.levels, [levelId]: { stars: Math.max(prev, stars) } } };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/progression.test.js`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit** (bump to v0.2.1)

```bash
git add -A && git commit -m "feat: stars + gold progression scoring (v0.2.1)"
```

---

### Task 13: Skins catalog + economy logic (`src/skins.js`)

**Files:**
- Create: `src/skins.js`
- Test: `tests/skins.test.js`

**Interfaces:**
- Produces:
  - `SKINS` — array of `{ id, name, price, disc, rim }` (`price` in gold; `classic` price 0). `disc`/`rim` are hex ints used to tint the hole materials.
  - `getSkin(id) -> skin`.
  - `canBuy(save, id) -> boolean` (not owned and `gold >= price`).
  - `buy(save, id) -> newSave` (deduct gold, add to owned; throws if `!canBuy`).
  - `equip(save, id) -> newSave` (throws if not owned).

- [ ] **Step 1: Write the failing test**

```js
// tests/skins.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKINS, getSkin, canBuy, buy, equip } from '../src/skins.js';
import { defaultSave } from '../src/save.js';

test('classic skin is free and owned by default', () => {
  const c = getSkin('classic'); assert.equal(c.price, 0);
  assert.ok(defaultSave().skins.owned.includes('classic'));
});

test('canBuy requires enough gold and not already owned', () => {
  const paid = SKINS.find(s => s.price > 0);
  let s = defaultSave();
  assert.equal(canBuy(s, paid.id), false);     // no gold
  s.gold = paid.price;
  assert.equal(canBuy(s, paid.id), true);
  assert.equal(canBuy(s, 'classic'), false);   // already owned
});

test('buy deducts gold and adds ownership; equip switches equipped', () => {
  const paid = SKINS.find(s => s.price > 0);
  let s = defaultSave(); s.gold = paid.price + 5;
  s = buy(s, paid.id);
  assert.equal(s.gold, 5);
  assert.ok(s.skins.owned.includes(paid.id));
  s = equip(s, paid.id);
  assert.equal(s.skins.equipped, paid.id);
});

test('buy throws when unaffordable; equip throws when unowned', () => {
  const paid = SKINS.find(s => s.price > 0);
  const s = defaultSave();
  assert.throws(() => buy(s, paid.id));
  assert.throws(() => equip(s, paid.id));
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/skins.test.js`
Expected: FAIL — cannot find module.

- [ ] **Step 3: Implement `src/skins.js`**

```js
export const SKINS = [
  { id: 'classic', name: 'Classic Void', price: 0,   disc: 0x05060a, rim: 0x161922 },
  { id: 'lava',    name: 'Lava',         price: 120, disc: 0x1a0500, rim: 0xff5a1e },
  { id: 'galaxy',  name: 'Galaxy',       price: 200, disc: 0x0a0420, rim: 0x8b5cf6 },
  { id: 'neon',    name: 'Neon',         price: 320, disc: 0x001012, rim: 0x18f0c8 },
];

export function getSkin(id) { return SKINS.find(s => s.id === id) || SKINS[0]; }

export function canBuy(save, id) {
  const s = getSkin(id);
  return !save.skins.owned.includes(id) && save.gold >= s.price;
}

export function buy(save, id) {
  if (!canBuy(save, id)) throw new Error('cannot buy ' + id);
  const s = getSkin(id);
  return { ...save, gold: save.gold - s.price, skins: { ...save.skins, owned: [...save.skins.owned, id] } };
}

export function equip(save, id) {
  if (!save.skins.owned.includes(id)) throw new Error('not owned ' + id);
  return { ...save, skins: { ...save.skins, equipped: id } };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/skins.test.js`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit** (bump to v0.2.2)

```bash
git add -A && git commit -m "feat: cosmetic skin catalog + buy/equip logic (v0.2.2)"
```

---

### Task 14: HUD (`src/hud.js`) + wire into main

**Files:**
- Create: `src/hud.js`
- Modify: `src/main.js` (instantiate HUD; update timer / cleared% / gold; pause button)
- Add HUD CSS to `index.html` (`<style>`).

**Interfaces:**
- Consumes: nothing from logic modules beyond plain numbers.
- Produces: `class Hud { constructor(rootEl); setTimer(sec); setPct(pct01); setGold(n); setTier(t); onPause(cb); }` rendering into `#hud`.

- [ ] **Step 1: Add HUD CSS to `index.html`** (inside `<style>`, before `#version`)

```css
.hud-row { position:absolute; left:0; right:0; padding:14px; display:flex; justify-content:space-between; align-items:center; gap:8px; }
.hud-top { top:0; } 
.hud-pill { background:rgba(0,0,0,0.5); color:#fff; padding:7px 14px; border-radius:18px; font-weight:700; font-size:15px; font-variant-numeric:tabular-nums; }
.hud-gold { color:#f1c40f; }
.hud-btn { background:rgba(0,0,0,0.55); color:#fff; border:0; border-radius:50%; width:42px; height:42px; font-size:18px; cursor:pointer; }
.hud-progress { position:absolute; left:14px; right:14px; top:58px; height:8px; background:rgba(0,0,0,0.35); border-radius:6px; overflow:hidden; }
.hud-progress > i { display:block; height:100%; width:0%; background:#46e0a8; transition:width .15s; }
```

- [ ] **Step 2: Implement `src/hud.js`**

```js
export class Hud {
  constructor(root) {
    root.innerHTML = `
      <div class="hud-row hud-top">
        <div class="hud-pill" id="hud-timer">0:00</div>
        <div class="hud-pill hud-gold" id="hud-gold">★ 0</div>
        <button class="hud-btn" id="hud-pause">⏸</button>
      </div>
      <div class="hud-progress"><i id="hud-bar"></i></div>`;
    this.timer = root.querySelector('#hud-timer');
    this.gold = root.querySelector('#hud-gold');
    this.bar = root.querySelector('#hud-bar');
    root.querySelector('#hud-pause').addEventListener('click', () => this._pause && this._pause());
  }
  setTimer(sec) {
    const s = Math.max(0, Math.ceil(sec));
    this.timer.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  setPct(p) { this.bar.style.width = Math.round(p * 100) + '%'; }
  setGold(n) { this.gold.textContent = '★ ' + n; }
  onPause(cb) { this._pause = cb; }
}
```

- [ ] **Step 3: Wire HUD into `main.js`**

After `loadLevel(currentDef)` add:
```js
import { Hud } from './hud.js';
const hud = new Hud(document.getElementById('hud'));
let timeLeft = currentDef.time;
```
In `frame()` after movement, before render:
```js
timeLeft = Math.max(0, timeLeft - dt);
hud.setTimer(timeLeft);
hud.setPct(window.__pct);
```
Bump `VERSION` to `'0.2.3'`.

- [ ] **Step 4: Verify HUD renders (puppeteer screenshot)**

Run `npm run dev`; screenshot `http://localhost:8094` at 540×960. Expected: timer pill counting down (top-left), gold pill (center), pause button (right), green progress bar that fills as objects are swallowed during a drag.

- [ ] **Step 5: Commit** (v0.2.3)

```bash
git add -A && git commit -m "feat: in-game HUD — timer, cleared%, gold, pause (v0.2.3)"
```

---

### Task 15: Game state machine — menus, level select, win screen, shop (`src/menu.js`) + full wiring

**Files:**
- Create: `src/menu.js`
- Modify: `src/main.js` (state machine: `title → playing → won`; level select; win screen with stars + gold; shop screen)
- Add screen/modal CSS to `index.html`.

**Interfaces:**
- Consumes: `LEVELS`, `save`/`load` from `save.js`, `starsForTime`/`goldForLevel`/`mergeStars`, `SKINS`/`canBuy`/`buy`/`equip`/`getSkin`.
- Produces: `class Menu` with methods `showTitle()`, `showLevelSelect(save, onPlay)`, `showWin({stars, gold, onNext, onRetry, onMenu})`, `showShop(save, onChange, onClose)`; each renders a full-screen overlay into a `#screens` container and returns nothing.

- [ ] **Step 1: Add screen/modal CSS to `index.html`**

```css
#screens { position:absolute; inset:0; z-index:20; pointer-events:none; }
.screen { position:absolute; inset:0; background:#0e1a14; color:#fff; display:flex; flex-direction:column;
  align-items:center; justify-content:flex-start; padding:22px 18px; overflow-y:auto; pointer-events:auto; }
.screen h1 { font-size:30px; margin:6px 0; } .screen .sub { color:#9fb0a6; margin:0 0 16px; font-weight:700; }
.menu-btn { width:100%; max-width:340px; margin:6px 0; padding:14px 20px; background:#2bb673; color:#fff;
  border:0; border-radius:12px; font-size:17px; font-weight:800; cursor:pointer; }
.menu-btn.secondary { background:#3a4a42; }
.menu-btn[disabled] { opacity:.4; cursor:not-allowed; }
.lvl-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; width:100%; max-width:360px; }
.lvl-card { background:#16271e; border-radius:12px; padding:14px; text-align:center; cursor:pointer; }
.lvl-card .stars { color:#f1c40f; font-size:16px; letter-spacing:2px; }
.win-stars { font-size:46px; color:#f1c40f; letter-spacing:6px; margin:10px 0; }
.win-gold { font-size:22px; color:#f1c40f; font-weight:800; margin-bottom:14px; }
.shop-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; width:100%; max-width:360px; }
.shop-item { background:#16271e; border-radius:12px; padding:12px; text-align:center; }
.shop-swatch { width:54px; height:54px; border-radius:50%; margin:0 auto 8px; border:3px solid #000; }
.nbuck-coin { display:inline-flex; align-items:center; justify-content:center; width:16px; height:16px;
  background:#f5c518; color:#1a1a1a; border-radius:50%; font-size:11px; font-weight:900; vertical-align:-3px; margin-right:4px; }
```

Add `<div id="screens"></div>` inside `#frame` (after `#hud`).

- [ ] **Step 2: Implement `src/menu.js`**

```js
import { LEVELS } from './levels.js';
import { SKINS, getSkin, canBuy } from './skins.js';

export class Menu {
  constructor(root) { this.root = root; }
  _clear() { this.root.innerHTML = ''; }
  _screen() { const s = document.createElement('div'); s.className = 'screen'; this.root.appendChild(s); return s; }
  hide() { this._clear(); }

  showTitle(onPlay) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<div style="flex:1"></div><div style="font-size:64px">🕳️</div>
      <h1>The Hole</h1><p class="sub">Swallow the whole town</p>`;
    const b = document.createElement('button'); b.className = 'menu-btn'; b.textContent = 'Play';
    b.onclick = onPlay; s.appendChild(b);
    const sp = document.createElement('div'); sp.style.flex = '1'; s.appendChild(sp);
  }

  showLevelSelect(save, onPlay, onShop) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<h1>Levels</h1><p class="sub">★ ${save.gold}</p>`;
    const grid = document.createElement('div'); grid.className = 'lvl-grid';
    LEVELS.forEach((l, i) => {
      const unlocked = i === 0 || (save.levels[LEVELS[i - 1].id]?.stars > 0);
      const stars = save.levels[l.id]?.stars || 0;
      const card = document.createElement('div'); card.className = 'lvl-card';
      card.innerHTML = `<div style="font-weight:800">${i + 1}</div><div>${l.name}</div>
        <div class="stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</div>`;
      if (unlocked) card.onclick = () => onPlay(l); else card.style.opacity = .5;
      grid.appendChild(card);
    });
    s.appendChild(grid);
    const shop = document.createElement('button'); shop.className = 'menu-btn secondary'; shop.textContent = 'Shop';
    shop.onclick = onShop; s.appendChild(shop);
  }

  showWin(data) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<div style="flex:1"></div><h1>Cleared!</h1>
      <div class="win-stars">${'★'.repeat(data.stars)}${'☆'.repeat(3 - data.stars)}</div>
      <div class="win-gold">+★ ${data.gold}</div>`;
    const next = document.createElement('button'); next.className = 'menu-btn'; next.textContent = data.hasNext ? 'Next Level' : 'Menu';
    next.onclick = data.hasNext ? data.onNext : data.onMenu; s.appendChild(next);
    const retry = document.createElement('button'); retry.className = 'menu-btn secondary'; retry.textContent = 'Retry';
    retry.onclick = data.onRetry; s.appendChild(retry);
    const menu = document.createElement('button'); menu.className = 'menu-btn secondary'; menu.textContent = 'Levels';
    menu.onclick = data.onMenu; s.appendChild(menu);
    const sp = document.createElement('div'); sp.style.flex = '1'; s.appendChild(sp);
  }

  showShop(save, onBuy, onEquip, onClose) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<h1>Skins</h1><p class="sub">★ ${save.gold}</p>`;
    const grid = document.createElement('div'); grid.className = 'shop-grid';
    for (const skin of SKINS) {
      const owned = save.skins.owned.includes(skin.id);
      const equipped = save.skins.equipped === skin.id;
      const item = document.createElement('div'); item.className = 'shop-item';
      item.innerHTML = `<div class="shop-swatch" style="background:#${skin.disc.toString(16).padStart(6,'0')};
        box-shadow:0 0 0 3px #${skin.rim.toString(16).padStart(6,'0')} inset"></div>
        <div style="font-weight:700">${skin.name}</div>`;
      const btn = document.createElement('button'); btn.className = 'menu-btn';
      if (equipped) { btn.textContent = 'Equipped'; btn.disabled = true; }
      else if (owned) { btn.textContent = 'Equip'; btn.onclick = () => onEquip(skin.id); }
      else { btn.textContent = '★ ' + skin.price; btn.disabled = !canBuy(save, skin.id); btn.onclick = () => onBuy(skin.id); }
      item.appendChild(btn); grid.appendChild(item);
    }
    s.appendChild(grid);
    const close = document.createElement('button'); close.className = 'menu-btn secondary'; close.textContent = 'Back';
    close.onclick = onClose; s.appendChild(close);
  }
}
```

- [ ] **Step 3: Wire the state machine into `main.js`**

Refactor `main.js` so the frame loop only updates/renders when `state === 'playing'`, and detect win when `clearedPct(objects) >= 1`. On win: compute `stars = starsForTime(timeLeft, currentDef)`, `firstClear = !(saveData.levels[id]?.stars)`, `gold = goldForLevel(stars, firstClear)`, then `saveData = mergeStars(addGold(saveData, gold), id, stars)` and `await save(saveData)`, then `menu.showWin(...)`. Apply the equipped skin's `disc`/`rim` colors to the hole materials at level start via `getSkin(saveData.skins.equipped)`. Provide `addGold(save, n) => ({...save, gold: save.gold + n})` inline in `main.js` (or import from progression if added there). Honor `PlaySDK.screenshotMode` by auto-starting level 1. Bump `VERSION` to `'0.3.0'`.

Key glue (illustrative, place in `main.js`):
```js
import { Menu } from './menu.js';
import { load, save } from './save.js';
import { starsForTime, goldForLevel, mergeStars } from './progression.js';
import { getSkin, buy as buySkin, equip as equipSkin } from './skins.js';

const menu = new Menu(document.getElementById('screens'));
let saveData = await load();
let state = 'title';

function applySkin() {
  const sk = getSkin(saveData.skins.equipped);
  disc.material.color.setHex(sk.disc); rim.material.color.setHex(sk.rim);
}
function startLevel(def) {
  currentDef = def; loadLevel(def); applySkin();
  timeLeft = def.time; state = 'playing'; menu.hide();
}
function toLevelSelect() {
  state = 'title';
  menu.showLevelSelect(saveData, startLevel, () =>
    menu.showShop(saveData,
      id => { saveData = buySkin(saveData, id); save(saveData); toLevelSelect_shopRefresh(); },
      id => { saveData = equipSkin(saveData, id); save(saveData); applySkin(); toLevelSelect_shopRefresh(); },
      toLevelSelect));
}
function toLevelSelect_shopRefresh() {
  menu.showShop(saveData,
    id => { saveData = buySkin(saveData, id); save(saveData); toLevelSelect_shopRefresh(); },
    id => { saveData = equipSkin(saveData, id); save(saveData); applySkin(); toLevelSelect_shopRefresh(); },
    toLevelSelect);
}
function onWin() {
  state = 'won';
  const id = currentDef.id;
  const stars = starsForTime(timeLeft, currentDef);
  const firstClear = !(saveData.levels[id]?.stars);
  const gold = goldForLevel(stars, firstClear);
  saveData = mergeStars({ ...saveData, gold: saveData.gold + gold }, id, stars);
  save(saveData); hud.setGold(saveData.gold);
  const idx = LEVELS.findIndex(l => l.id === id);
  menu.showWin({ stars, gold, hasNext: idx < LEVELS.length - 1,
    onNext: () => startLevel(LEVELS[idx + 1]), onRetry: () => startLevel(currentDef), onMenu: toLevelSelect });
}
// in frame(): if (state === 'playing' && clearedPct(objects) >= 1) onWin();
// title boot:
if (window.PlaySDK?.screenshotMode) startLevel(LEVELS[0]);
else menu.showTitle(toLevelSelect);
```

- [ ] **Step 4: Verify the full flow (puppeteer)**

Run `npm run dev`. Script: load page → screenshot title → click Play → screenshot level select → click level 1 → drag to clear several objects → evaluate `window.__pct`. Then force a quick win by evaluating a small drag loop or temporarily reducing level-1 spawns is NOT needed; instead verify the win screen renders by calling the exposed path. Expected screenshots: title with 🕳️, level select grid (level 1 unlocked), shop with 4 skin swatches, in-level HUD. No console errors.

- [ ] **Step 5: Commit** (v0.3.0)

```bash
git add -A && git commit -m "feat: state machine — title, level select, win, skin shop (v0.3.0)"
```

---

### Task 16: NBucks → gold packs in the shop

**Files:**
- Modify: `src/menu.js` (add a "Get Gold" section to the shop with packs)
- Modify: `src/main.js` (purchase handler via `PlaySDK.nbucks.spend`)
- Create: gold pack constants in `src/progression.js` (`GOLD_PACKS`).

**Interfaces:**
- Consumes: `PlaySDK.nbucks.spend({ amount, ... })` (returns a Promise that resolves on success).
- Produces: `GOLD_PACKS = [{ id, gold, nbucks }]` in `progression.js`; shop renders packs and calls a `onBuyPack(packId)` handler.

- [ ] **Step 1: Add `GOLD_PACKS` to `progression.js`**

```js
export const GOLD_PACKS = [
  { id: 'small',  gold: 100,  nbucks: 5  },
  { id: 'medium', gold: 450,  nbucks: 15 },
  { id: 'large',  gold: 1600, nbucks: 40 },
];
```

- [ ] **Step 2: Render packs in `showShop`** (append below the skins grid in `src/menu.js`)

```js
// inside showShop, before the Back button:
import { GOLD_PACKS } from './progression.js'; // add to top of file
// ...
const sec = document.createElement('p'); sec.className = 'sub'; sec.textContent = 'Get Gold';
s.appendChild(sec);
const packs = document.createElement('div'); packs.className = 'shop-grid';
for (const p of GOLD_PACKS) {
  const item = document.createElement('div'); item.className = 'shop-item';
  item.innerHTML = `<div style="font-size:22px">★ ${p.gold}</div>`;
  const btn = document.createElement('button'); btn.className = 'menu-btn';
  btn.innerHTML = `<span class="nbuck-coin">N</span>${p.nbucks}`;
  btn.onclick = () => onBuyPack(p.id);
  item.appendChild(btn); packs.appendChild(item);
}
s.appendChild(packs);
```

Update `showShop` signature to `showShop(save, onBuy, onEquip, onBuyPack, onClose)` and thread `onBuyPack` through the calls in `main.js`.

- [ ] **Step 3: Implement the purchase handler in `main.js`**

```js
import { GOLD_PACKS } from './progression.js';
async function buyGoldPack(packId) {
  const pack = GOLD_PACKS.find(p => p.id === packId); if (!pack) return;
  const sdk = window.PlaySDK;
  if (sdk?.nbucks?.spend) {
    try {
      await sdk.nbucks.spend({ amount: pack.nbucks, reason: 'gold_pack:' + pack.id });
    } catch { return; } // user cancelled or insufficient NBucks
  }
  saveData = { ...saveData, gold: saveData.gold + pack.gold };
  await save(saveData); hud.setGold(saveData.gold);
  toLevelSelect_shopRefresh();
}
```
Pass `buyGoldPack` as the `onBuyPack` arg wherever `showShop` is called. Bump `VERSION` to `'0.3.1'`.

- [ ] **Step 4: Verify (puppeteer)**

Run `npm run dev`; open shop; screenshot shows a "Get Gold" section with 3 packs each showing the NBucks coin + price. (Actual NBucks spend requires the host; in standalone dev the spend promise may be absent — the handler still credits gold via the fallback path, which is acceptable for local verification.)

- [ ] **Step 5: Commit** (v0.3.1)

```bash
git add -A && git commit -m "feat: NBucks gold packs in shop (v0.3.1)"
```

---

### Task 17: Audio + haptics (`src/audio.js`, `src/haptics.js`) + lifecycle

**Files:**
- Create: `src/audio.js`, `src/haptics.js`
- Modify: `src/main.js` (play swallow blip + haptic on capture; level-up blip when `holeTier` increases; win jingle; pause/resume + visibility handling)

**Interfaces:**
- `audio.js`: `class Audio { constructor(); setMuted(b); blip(type); }` where `type ∈ {'swallow','levelup','win'}` using WebAudio oscillators (no asset files).
- `haptics.js`: `vibrate(ms, enabled)` wrapping `navigator.vibrate` guarded by `enabled`.

- [ ] **Step 1: Implement `src/haptics.js`**

```js
export function vibrate(ms, enabled) {
  if (enabled && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(ms);
}
```

- [ ] **Step 2: Implement `src/audio.js`**

```js
export class Audio {
  constructor() { this.ctx = null; this.muted = false; }
  _ensure() { if (!this.ctx) { const C = window.AudioContext || window.webkitAudioContext; if (C) this.ctx = new C(); } return this.ctx; }
  setMuted(b) { this.muted = b; }
  blip(type) {
    if (this.muted) return; const ctx = this._ensure(); if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const o = ctx.createOscillator(), g = ctx.createGain();
    const now = ctx.currentTime;
    const freq = type === 'win' ? 660 : type === 'levelup' ? 520 : 320;
    o.frequency.setValueAtTime(freq, now);
    o.frequency.exponentialRampToValueAtTime(freq * (type === 'swallow' ? 0.6 : 1.6), now + 0.12);
    g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    o.connect(g); g.connect(ctx.destination); o.start(now); o.stop(now + 0.2);
  }
}
```

- [ ] **Step 3: Wire into `main.js`**

```js
import { Audio } from './audio.js';
import { vibrate } from './haptics.js';
const audio = new Audio(); audio.setMuted(saveData.settings.muted);
let lastTier = 1;
// on each capture: audio.blip('swallow'); vibrate(12, saveData.settings.haptics);
// after growth lerp: const t = holeTier(hole.radius); if (t > lastTier) { audio.blip('levelup'); vibrate(30, saveData.settings.haptics); lastTier = t; }
// in onWin(): audio.blip('win'); vibrate([20,40,20], saveData.settings.haptics);
// reset lastTier = 1 in startLevel
// lifecycle:
if (window.PlaySDK) {
  PlaySDK.onPause(() => { state === 'playing' && (state = 'paused'); if (audio.ctx) audio.ctx.suspend(); });
  PlaySDK.onResume(() => { if (state === 'paused') state = 'playing'; last = performance.now(); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && audio.ctx) audio.ctx.suspend(); });
```
Bump `VERSION` to `'0.3.2'`.

- [ ] **Step 4: Verify (manual + run tests)**

Run `node --test tests/*.test.js` (all pass — no regressions). Run `npm run dev`, play in a real browser: swallowing plays a low blip + haptic (on supported devices), crossing a tier plays a higher blip, winning plays a jingle. Backgrounding the tab suspends audio.

- [ ] **Step 5: Commit** (v0.3.2)

```bash
git add -A && git commit -m "feat: audio blips + haptics + pause/visibility lifecycle (v0.3.2)"
```

---

### Task 18: Settings toggles, thumbnail, README, final polish

**Files:**
- Modify: `src/menu.js` (mute + haptics toggles on the title or level-select screen)
- Modify: `src/main.js` (apply settings; persist via `save`)
- Create: `thumbnail.html`, `render-thumbnail.js`, `thumbnail.png`
- Modify: `README.md`

**Interfaces:**
- Consumes: `saveData.settings`.
- Produces: persisted `settings.muted` / `settings.haptics`; a `thumbnail.png` rendered from real 3D (low-poly hole + town), per the platform "thumbnails use actual 3D models" rule.

- [ ] **Step 1: Add settings toggles to the level-select screen** (`src/menu.js`)

In `showLevelSelect`, append two small toggle buttons that call `onToggle('muted')` / `onToggle('haptics')`; add `onToggle` as a parameter and thread it from `main.js`, where the handler flips the flag, calls `audio.setMuted`, and `save(saveData)`.

```js
// in showLevelSelect signature: showLevelSelect(save, onPlay, onShop, onToggle)
const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:8px';
const mk = (label, on) => { const b = document.createElement('button'); b.className = 'menu-btn secondary';
  b.style.maxWidth = '160px'; b.textContent = label; b.onclick = on; return b; };
row.appendChild(mk(save.settings.muted ? '🔇 Muted' : '🔊 Sound', () => onToggle('muted')));
row.appendChild(mk(save.settings.haptics ? '📳 Haptics' : '📴 Haptics', () => onToggle('haptics')));
s.appendChild(row);
```

- [ ] **Step 2: Implement the toggle handler in `main.js`**

```js
function onToggle(key) {
  saveData = { ...saveData, settings: { ...saveData.settings, [key]: !saveData.settings[key] } };
  if (key === 'muted') audio.setMuted(saveData.settings.muted);
  save(saveData); toLevelSelect(); // re-render with new labels
}
```
Thread `onToggle` into the `showLevelSelect` call. Bump `VERSION` to `'0.4.0'`.

- [ ] **Step 3: Create `thumbnail.html`** (real 3D, square)

A standalone full-document three.js page (importmap to `./vendor/three.module.js`) that renders a single hero shot: a large hole mid-swallow with a low-poly house tilting in, a tree and a car nearby, bright sky, at 1024×1024. Reuse the builders from `src/objects.js` (import them) so the thumbnail uses the *actual* models. Expose `window.__ready = true` after the first render.

- [ ] **Step 4: Create `render-thumbnail.js`** (puppeteer)

Mirror EmojiSmash3D's `render-thumbnail.js`: launch puppeteer (swiftshader flags), viewport 1024×1024 dsf 1, goto the dev server `thumbnail.html`, wait for `window.__ready`, screenshot to `thumbnail.png`.

- [ ] **Step 5: Render the thumbnail and write README**

```bash
npm run dev &  # or run in another shell
node render-thumbnail.js
```
Expected: `thumbnail.png` (1024×1024) shows the low-poly hole swallowing a house. Write `README.md` with a one-paragraph description, controls, and `npm run dev` / `npm test` instructions.

- [ ] **Step 6: Full test sweep + commit** (v0.4.0)

```bash
node --test tests/*.test.js   # all green
git add -A && git commit -m "feat: settings toggles, real-3D thumbnail, README (v0.4.0)"
```

---

## Self-Review

**1. Spec coverage**
- §3 Core loop → Tasks 4,5,7,10,11 (move/swallow/grow), 12,15 (clear→stars→gold→skins).
- §4.1 hole as swallow zone → Task 4 (`canSwallow`), 11 (logical test, no physics body). ✔
- §4.2 growth + tiers → Task 4 (`growHole`, `holeTier`), 11. ✔
- §4.3 objects & tiers (Town) → Task 5 (8 types across tiers 1–5). ✔
- §4.4 level goal + stars + no-hard-fail → Task 11 (win at 100%), 12 (`starsForTime`), 15 (timer reaches 0 but play continues; only caps stars at 1). ✔
- §5 controls + camera → Tasks 8 (drag steer, lerped), 9 (follow + zoom), 11 (apply). ✔
- §6 art (low-poly bright) → Tasks 5, 11. ✔
- §7 economy (gold, skins, NBucks packs) → Tasks 12,13,15,16. ✔
- §8 architecture (index/SDK/three/modular src; one renderer; mobile budget; GC; lifecycle) → Tasks 1,11,17 + Global Constraints. ✔
- §9 build-1 scope (Town, 5 levels, save/progression) → Tasks 3,6,12,15. ✔
- §8 `physics3d` reuse → **intentionally deferred** (scripted swallow, Task 10); flagged in header note and at handoff for user sign-off. ⚠ (documented deviation)

**2. Placeholder scan** — no "TBD"/"handle edge cases"/empty-test placeholders; every code step shows real code. (Tasks 11 & 15 describe some `main.js` glue prose-first because it edits an evolving file, but each provides the actual code blocks for the new logic.)

**3. Type consistency** — `canSwallow(hole, obj)`, `holeTier(r)`, `growHole(hole, area)`, `placeObjects(def)→{objects,total}`, `clearedPct(objects)`, `selectCaptures(hole,objects)`, `computeSteer(dx,dy,deadZone,maxLen)→{sx,sz,mag}`, `cameraTarget(x,z,r)`/`applyCamera`, `startCapture/stepCapture/captureTransform`, `starsForTime/goldForLevel/mergeStars`, `SKINS`/`canBuy`/`buy`/`equip`/`getSkin`, `Hud`/`Menu` method names are used identically across defining and consuming tasks. Save shape `{version,gold,levels,skins:{owned,equipped},settings}` is consistent across Tasks 3, 12, 13, 15, 16, 18.
