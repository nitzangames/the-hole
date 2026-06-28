# The Hole — Design Spec

**Date:** 2026-06-27
**Status:** Approved (design); plan pending
**Slug:** `the-hole`
**Platform:** play.nitzan.games (JSGames / playSDK)

---

## 1. Concept

A 3D arcade game where the player **is a hole in the ground**. You drag to glide the
hole around a low-poly town and swallow everything smaller than you — benches, trees,
cars, houses. Every swallow makes the hole bigger, which unlocks bigger objects, until
the whole map is gone. Inspired by *hole.io* and *Hole* (Playgames), but built as a
**level-progression, clear-the-map** game rather than a competitive arena.

### Core fantasy
"I start as a tiny hole nibbling fire hydrants and end up swallowing entire buildings."
The feeling is **escalating power through growth**.

---

## 2. Design Pillars

1. **The power fantasy of growth.** Every swallow visibly enlarges the hole; the camera
   zooms out as you grow so the world keeps shrinking around you. Growth is the reward.
2. **One-thumb, zero-friction.** Drag anywhere to steer. No buttons, no tutorial wall.
3. **The satisfying clean plate.** Clearing 100% of a map is the goal and the payoff.
   The timer rewards speed (more stars) but never hard-fails the player.

Every mechanic below must serve one of these pillars.

---

## 3. Core Loop

```
drag to steer hole
   → object with footprint smaller than hole AND within current size tier
       → ground support under it is removed; it tumbles in with real physics
       → object despawns below the floor; hole grows a little
   → growth crosses the next tier threshold
       → bigger objects (bench → car → house → tower) become edible
   → all objects swallowed (100%)
       → level complete → stars by remaining time → gold reward
   → spend gold on cosmetic hole skins → next level
```

---

## 4. Mechanics

### 4.1 The hole
- The hole is **not** a physics rigid body. It is a moving **"swallow zone"**: a 2D
  position on the ground plane plus a current **radius** `r`.
- Each frame, for every live object: if the object's footprint center is within `r` of
  the hole center **and** the object's tier ≤ the hole's current tier, the object is
  "captured" — its floor support is removed (or a downward impulse/pull applied) so the
  `physics3d` body tumbles down through the opening.
- Once an object falls below a Y threshold (under the floor), it is despawned and credits
  growth.
- Visual: a black filled disc + thin rim ring on the ground, re-sized as `r` changes.
  The opening should read as a hole, not a sprite.

### 4.2 Growth
- Each swallowed object contributes a growth amount proportional to its size/tier.
- Hole radius grows smoothly (lerp toward target `r`) so growth feels animated, not
  snappy.
- **Tiers** gate what is edible. Each object is tagged with a tier (1..N). The hole has a
  current tier derived from its radius (radius thresholds). An object only falls in once
  `holeTier ≥ objectTier`, even if it geometrically fits — this makes growth feel like
  unlocking, and prevents a tiny hole from "eating" a skyscraper footprint corner.

### 4.3 Objects & tiers (Town world)
Built from primitive low-poly geometry (boxes, cones, cylinders, icosahedrons) — **no
external 3D assets**. Indicative tier ladder:

| Tier | Examples (Town) |
|------|-----------------|
| 1 | fire hydrant, trash can, bush, road cone |
| 2 | bench, mailbox, small tree, lamp post |
| 3 | car, food cart, big tree |
| 4 | small house, bus, kiosk |
| 5 | tall building / apartment block (level-5 finale) |

### 4.4 Level goal & stars
- Goal: **swallow 100% of objects** on the map.
- A countdown timer is shown. Stars are awarded by time remaining at clear:
  - **3★** clear with lots of time left
  - **2★** clear with some time left
  - **1★** cleared after the timer expired
- **No hard fail.** When the timer hits 0 the player keeps playing (capped at 1★) and may
  finish or retry. This keeps the game relaxing and beginner-friendly.

---

## 5. Controls & Camera

- **Input:** drag anywhere on screen. The hole accelerates toward the drag direction;
  release eases velocity back to zero. Velocity and steering are **lerped toward targets**
  (per the platform camera-input-smoothing rule) so motion is smooth even at high frame
  rates. Pointer handling must work inside the sandboxed iframe (platform convention).
- **Camera:** angled top-down, follows the hole position, and **smoothly zooms out** (lerp
  on distance/height) as the hole radius grows — the primary feedback for "I'm getting
  huge."

---

## 6. Art Direction

**Low-poly bright** (flat-shaded, vivid) — the classic hole.io look, chosen from a 4-way
three.js mockup comparison. Bright sky, saturated greens, flat-shaded primitives with
shadows. All geometry is generated procedurally from three.js primitives.

---

## 7. Economy

Follows platform convention (game-minted soft currency; NBucks only buys currency packs):

- **Gold** is earned per level, scaled by stars earned.
- **Shop** sells **cosmetic hole skins** only (e.g. Classic Void, Lava, Galaxy, Neon).
  Skins change the look of the hole disc/rim; **no gameplay effect** (no pay-to-win).
- **NBucks** (platform hard currency) only buys gold packs in the shop.

---

## 8. Technical Architecture

Mirrors existing platform 3D games (e.g. EmojiSmash3D).

- `index.html` — 9:16 portrait frame, importmap, on-screen `#version` stamp.
- `play-sdk.js` — vendored platform SDK (economy, lifecycle).
- `vendor/three.module.js` — vendored three.js.
- `physics3d/` — reuse the existing custom physics engine for object tumble/fall.
- `meta.json`, `package.json`, `.zipignore`, `dev-server.sh` — platform scaffolding.

### Modules (`src/`)
| File | Responsibility |
|------|----------------|
| `main.js` | bootstrap, game state machine, frame loop |
| `hole.js` | hole position, radius/growth, swallow-zone test, tier |
| `objects.js` | low-poly object factory + tier metadata |
| `world.js` | spawn a level's objects, track remaining count / % cleared |
| `levels.js` | the 5 Town level definitions (layout, timer, finale object) |
| `camera.js` | follow + zoom-out (lerped) |
| `input.js` | drag → steering vector (lerped) |
| `progression.js` / `save.js` | stars per level, unlocks, persistence |
| `economy.js` / `shop.js` | gold balance, skin catalog, purchases via playSDK |
| `hud.js` | timer, % cleared, gold, pause |
| `menu.js` | level select, win screen, shop entry |
| `audio.js`, `haptics.js` | feedback |

### The swallow mechanic (key interaction)
The hole is a logical zone, not a body. Each frame: test live objects against
`distance(objectFootprint, holeCenter) < holeRadius && objectTier <= holeTier`. Captured
objects have floor support removed so `physics3d` makes them fall/tumble; below a Y
threshold they despawn and add to growth + cleared-count. This keeps physics cost bounded
(only falling objects are dynamic) and gives the satisfying tumble.

### Performance / platform rules
- Mobile WebGL budget: cap `setPixelRatio`, disable AA on mobile, avoid churning
  `WebGLRenderer`s across screens.
- GC discipline in the frame loop (reuse vectors, no per-frame allocation).
- Battery: pause/throttle when menus are open or tab hidden; suspend audio.

---

## 9. Build 1 Scope

**In:**
- One world: **Town**.
- **5 hand-tuned levels** (escalating size; finale objects from house → tall building).
- Full core loop: drag-steer, grow, swallow, % cleared, timer, stars, win screen.
- Gold economy + cosmetic skin shop (a few skins).
- Save/progression for stars and unlocked levels.

**Explicitly NOT in Build 1 (future builds):**
- AI opponent holes / competitive mode.
- Additional worlds (Farm, Beach, City, Space).
- Power-ups / consumables.
- Online leaderboards.

---

## 10. Open Questions / Tuning (resolve during implementation)

- Exact radius→tier thresholds and per-object growth values (playtest tuning).
- Per-level timer durations and 3★/2★ time cutoffs.
- Skin catalog final list and gold prices.
- Capture feel: instant floor-removal vs. a short "suck toward center" pull for juicier
  swallows.
