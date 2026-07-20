import * as THREE from 'three';
import { HOLE_START_RADIUS, MOVE_SPEED_BASE, MOVE_SPEED_PER_R, VEL_LERP, GROW_LERP } from './constants.js';
import { createHole, growHole, holeTier } from './hole.js';
import { LEVELS } from './levels.js';
import { placeObjects, clearedPct, selectCaptures } from './world.js';
import { buildObjectMesh } from './objects.js';
import { attachInput } from './input.js';
import { cameraTarget, applyCamera } from './camera.js';
import { createSwallowWorld, startSwallow, stepSwallow, clearSwallows } from './physics-swallow.js';
import { createHoleView, applyGroundStencil } from './hole-view.js';
import {
  makeGridGroundTexture, makeParkGroundTexture, makeFarmGroundTexture,
  makeBeachGroundTexture, makeWinterGroundTexture, makeDesertGroundTexture,
} from './ground-texture.js';

// layout name -> ground texture factory (reads what it needs off the level def)
const GROUND_TEXTURES = {
  grid:   (def) => makeGridGroundTexture(def.ground, def.streets),
  park:   (def) => makeParkGroundTexture(def.ground),
  farm:   (def) => makeFarmGroundTexture(def.ground),
  beach:  (def) => makeBeachGroundTexture(def.ground, def.shoreline),
  winter: (def) => makeWinterGroundTexture(def.ground),
  desert: (def) => makeDesertGroundTexture(def.ground),
};
import { Hud } from './hud.js';
import { Menu } from './menu.js';
import { load, save, deserialize, serialize, SAVE_KEY } from './save.js';
import { starsForTime, goldForLevel, mergeStars, GOLD_PACKS } from './progression.js';
import { getSkin, buy as buySkin, equip as equipSkin, buyShape, equipShape } from './skins.js';
import { Audio } from './audio.js';
import { vibrate } from './haptics.js';

const VERSION = '0.16.6';
document.getElementById('version').textContent = 'v' + VERSION;

const canvas = document.getElementById('game');
const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isMobile, stencil: true });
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

// --- hole visual: a real stencil-punched pit you can see objects fall into ---
const holeView = createHoleView();
scene.add(holeView.group);

const camTargetScratch = {};
const capturesScratch = [];

// Real-physics swallow world (captured objects tumble + drain into the hole).
const swallowWorld = createSwallowWorld();

let ground, hole, objects, meshes, captures, steer = { sx: 0, sz: 0, mag: 0 };
let currentDef, state = 'title';

function disposeObject3D(obj) {
  obj.traverse(c => {
    if (c.geometry) c.geometry.dispose();
    if (c.material) { Array.isArray(c.material) ? c.material.forEach(m => m.dispose()) : c.material.dispose(); }
  });
}

function loadLevel(def) {
  // clear previous — dispose GPU resources before removal
  if (ground) { if (ground.material.map) ground.material.map.dispose(); disposeObject3D(ground); scene.remove(ground); }
  if (meshes) for (const m of meshes.values()) { disposeObject3D(m); scene.remove(m); }
  if (captures) { for (const r of captures) { disposeObject3D(r.mesh); scene.remove(r.mesh); } clearSwallows(swallowWorld, captures); }
  const groundMat = new THREE.MeshStandardMaterial({ roughness: 1 });
  const tex = GROUND_TEXTURES[def.layout];
  if (tex) groundMat.map = tex(def);
  else groundMat.color.setHex(0x7ec850); // plain grass fallback
  scene.background.setHex(def.sky ?? 0x9ad6ff); // theme sky (also tints the hole's window)
  applyGroundStencil(groundMat); // skip drawing the ground inside the hole region
  ground = new THREE.Mesh(new THREE.PlaneGeometry(def.ground * 2, def.ground * 2), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.renderOrder = 2; scene.add(ground);

  hole = createHole(HOLE_START_RADIUS);
  const placed = placeObjects(def); objects = placed.objects;
  meshes = new Map(); captures = [];
  for (const o of objects) {
    const m = buildObjectMesh(THREE, o.type, o.variant);
    m.position.set(o.x, 0, o.z); m.rotation.y = o.rot; scene.add(m); meshes.set(o.id, m);
  }
  def._ground = def.ground;
  currentDef = def;
}

const hud = new Hud(document.getElementById('hud'));
hud.onPause(() => toLevelSelect());
const menu = new Menu(document.getElementById('screens'));
let saveData = await load();
let timeLeft = 0;
const WIN_DELAY = 2.4; // linger on the cleared field before the win screen
let clearTimer = 0;
const audio = new Audio(); audio.setMuted(saveData.settings.muted);
let lastTier = holeTier(HOLE_START_RADIUS);

attachInput(canvas, s => { steer = s; }, () => { steer = { sx: 0, sz: 0, mag: 0 }; });

function applySkin() {
  const sk = getSkin(saveData.skins.equipped);
  holeView.setSkin(sk.disc, sk.rim);
  holeView.setShape(saveData.shapes.equipped);
  if (hole) hole.shape = saveData.shapes.equipped; // capture reach follows the silhouette
}

function startLevel(def) {
  currentDef = def; loadLevel(def); applySkin();
  timeLeft = def.time; state = 'playing'; menu.hide();
  hud.setGold(saveData.gold);
  lastTier = holeTier(HOLE_START_RADIUS);
}

async function buyGoldPack(packId) {
  const pack = GOLD_PACKS.find(p => p.id === packId); if (!pack) return;
  const sdk = window.PlaySDK;
  if (sdk && !sdk.nbucks?.spend) return;
  const fulfill = async (result) => {
    const receiptId = typeof result?.receiptId === 'string' ? result.receiptId : null;
    if (receiptId && typeof sdk?.updateSave === 'function') {
      const saved = await sdk.updateSave(SAVE_KEY, (currentBlob) => {
        const current = currentBlob ? deserialize(currentBlob) : saveData;
        const currentReceipts = Array.isArray(current.fulfilledNbucksReceipts)
          ? current.fulfilledNbucksReceipts
          : [];
        if (currentReceipts.includes(receiptId)) return serialize(current);
        return serialize({
          ...current,
          gold: current.gold + pack.gold,
          fulfilledNbucksReceipts: [...currentReceipts, receiptId],
        });
      });
      saveData = deserialize(saved);
      return;
    }
    const receipts = Array.isArray(saveData.fulfilledNbucksReceipts)
      ? saveData.fulfilledNbucksReceipts
      : [];
    if (receiptId && receipts.includes(receiptId)) return;
    const previousSave = saveData;
    saveData = {
      ...saveData,
      gold: saveData.gold + pack.gold,
      fulfilledNbucksReceipts: receiptId ? [...receipts, receiptId] : receipts,
    };
    try {
      await save(saveData);
    } catch (error) {
      saveData = previousSave;
      throw error;
    }
  };
  try {
    if (sdk?.nbucks?.spend) {
      await sdk.nbucks.spend({
        amount: pack.nbucks,
        itemDescription: `${pack.gold} gold`,
        itemId: `gold-pack.${pack.id}`,
        fulfill,
      });
    } else {
      await fulfill({});
    }
  } catch {
    return; // user cancelled, insufficient NBucks, or fulfillment failed
  }
  hud.setGold(saveData.gold);
  openShop();
}

function openShop() {
  menu.showShop(saveData,
    id => { saveData = buySkin(saveData, id); save(saveData); openShop(); },
    id => { saveData = equipSkin(saveData, id); save(saveData); applySkin(); openShop(); },
    id => { saveData = buyShape(saveData, id); save(saveData); openShop(); },
    id => { saveData = equipShape(saveData, id); save(saveData); applySkin(); openShop(); },
    buyGoldPack,
    toLevelSelect);
}

function onToggle(key) {
  saveData = { ...saveData, settings: { ...saveData.settings, [key]: !saveData.settings[key] } };
  if (key === 'muted') audio.setMuted(saveData.settings.muted);
  save(saveData); toLevelSelect();
}

function toLevelSelect() {
  state = 'title';
  menu.showLevelSelect(saveData, startLevel, openShop, onToggle);
}

function onWin() {
  state = 'won';
  audio.blip('win'); vibrate([20, 40, 20], saveData.settings.haptics);
  const id = currentDef.id;
  const stars = starsForTime(timeLeft, currentDef);
  const firstClear = !(saveData.levels[id]?.stars);
  const gold = goldForLevel(stars, firstClear);
  saveData = mergeStars({ ...saveData, gold: saveData.gold + gold }, id, stars);
  save(saveData);
  hud.setGold(saveData.gold);
  const idx = LEVELS.findIndex(l => l.id === id);
  menu.showWin({
    stars, gold, hasNext: idx < LEVELS.length - 1,
    onNext: () => startLevel(LEVELS[idx + 1]),
    onRetry: () => startLevel(currentDef),
    onMenu: toLevelSelect,
  });
}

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

  if (state === 'playing' || state === 'clearing') {
    // movement (lerped velocity)
    const speed = MOVE_SPEED_BASE + hole.radius * MOVE_SPEED_PER_R;
    const tvx = steer.sx * steer.mag * speed, tvz = steer.sz * steer.mag * speed;
    hole.vx += (tvx - hole.vx) * VEL_LERP; hole.vz += (tvz - hole.vz) * VEL_LERP;
    hole.x += hole.vx * dt; hole.z += hole.vz * dt;
    const lim = currentDef._ground - 0.5;
    hole.x = Math.max(-lim, Math.min(lim, hole.x)); hole.z = Math.max(-lim, Math.min(lim, hole.z));

    // growth (lerp radius toward target)
    hole.radius += (hole.targetRadius - hole.radius) * GROW_LERP;
    const t = holeTier(hole.radius); if (t > lastTier) { audio.blip('levelup'); vibrate(30, saveData.settings.haptics); lastTier = t; }

    // captures: each swallowed object becomes a physics rigidbody. Reparent its mesh
    // under a pivot centred on its visual middle so it tumbles about its centre.
    for (const o of selectCaptures(hole, objects, capturesScratch)) {
      o.alive = false; growHole(hole, o.growth);
      const m = meshes.get(o.id); meshes.delete(o.id);
      const cy = o.footprint * 0.8;
      const pivot = new THREE.Group();
      pivot.position.set(o.x, cy, o.z);
      scene.remove(m); m.position.set(0, -cy, 0); pivot.add(m); scene.add(pivot);
      captures.push(startSwallow(swallowWorld, o, pivot, hole));
      audio.blip('swallow'); vibrate(12, saveData.settings.haptics);
    }
    // advance physics; dispose bodies/meshes that have fallen out of sight
    const dead = stepSwallow(swallowWorld, captures, hole, dt);
    for (const r of dead) { scene.remove(r.mesh); disposeObject3D(r.mesh); }

    // hole visual (stencil pit follows + scales with the hole)
    holeView.update(hole);

    // camera
    applyCamera(camera, cameraTarget(hole.x, hole.z, hole.radius, camTargetScratch), 0.1, camScratch);

    // HUD (freeze the timer once the level is cleared, so the delay costs no stars)
    if (state === 'playing') timeLeft = Math.max(0, timeLeft - dt);
    hud.setTimer(timeLeft);
    const pct = clearedPct(objects);
    hud.setPct(pct);
    window.__hole = hole; window.__pct = pct;

    renderer.render(scene, camera);

    // level cleared → linger a moment (let the last objects finish falling), then win
    if (state === 'playing' && pct >= 1) { state = 'clearing'; clearTimer = 0; }
    if (state === 'clearing') { clearTimer += dt; if (clearTimer >= WIN_DELAY) onWin(); }
  }
}
requestAnimationFrame(frame);

// Lifecycle: PlaySDK pause/resume + visibility
if (window.PlaySDK) {
  PlaySDK.onPause(() => { state === 'playing' && (state = 'paused'); if (audio.ctx) audio.ctx.suspend(); });
  PlaySDK.onResume(() => { if (state === 'paused') state = 'playing'; last = performance.now(); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && audio.ctx) audio.ctx.suspend(); });

// Boot — level select IS the main menu
if (window.PlaySDK?.screenshotMode) startLevel(LEVELS[0]);
else toLevelSelect();
