function flat(THREE, geo, color) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 }));
  m.castShadow = true; return m;
}
function at(m, x, y, z) { m.position.set(x, y, z); return m; }

// Per-instance variation: `v` is a 0..1 seed; pick() indexes a palette, frac()
// derives extra decorrelated 0..1 values for shape choices.
const pick = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];
const frac = (x) => x - Math.floor(x);
const CAR_COLORS = [0xe8413a, 0x3a78e8, 0x2fa84a, 0xf2b632, 0xe8722a, 0x8e44ad, 0xeef1f2, 0x17a2a2, 0x586170];
const WALL_COLORS = [0xf2ead2, 0xe6d3a8, 0xdcc9b0, 0xf0dede, 0xcfe0e8, 0xe3d5c0, 0xd8cfc0];
const ROOF_COLORS = [0xd14b3a, 0x9a5b3a, 0x5f7484, 0x4a7a4a, 0xb0553a, 0x7a4a5a, 0x3a5a7a];
const LEAF_COLORS = [0x3fa845, 0x358f3c, 0x4fb555, 0x2f9a3f, 0x57a83a];
const TOWER_COLORS = [0xbfcad6, 0xa8b0bf, 0xc9c2b0, 0x9fb0c2];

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
function buildSmallTree(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.16, 0.22, 0.9, 6), 0x8a5a2b), 0, 0.45, 0));
  g.add(at(flat(THREE, new THREE.IcosahedronGeometry(0.6, 0), pick(LEAF_COLORS, v)), 0, 1.2, 0));
  return g;
}
function buildCar(THREE, v = 0) {
  const body = pick(CAR_COLORS, v);
  const g = new THREE.Group();
  const van = frac(v * 6.7) > 0.62; // ~a third are vans
  if (van) {
    g.add(at(flat(THREE, new THREE.BoxGeometry(2.3, 1.15, 1.2), body), 0, 0.85, 0));
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.35, 0.5, 1.05), 0x9fd4e6), 1.0, 1.05, 0)); // windshield
  } else {
    const cabin = new THREE.Color(body).multiplyScalar(0.82).getHex();
    g.add(at(flat(THREE, new THREE.BoxGeometry(2.2, 0.6, 1.1), body), 0, 0.55, 0));
    g.add(at(flat(THREE, new THREE.BoxGeometry(1.1, 0.5, 1.0), cabin), -0.1, 1.05, 0));
  }
  for (const x of [-0.7, 0.7]) for (const z of [-0.55, 0.55]) {
    const w = flat(THREE, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), 0x1a1a1a);
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w);
  }
  return g;
}
function buildBigTree(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.28, 0.38, 1.6, 6), 0x7a4a22), 0, 0.8, 0));
  g.add(at(flat(THREE, new THREE.IcosahedronGeometry(1.2, 0), pick(LEAF_COLORS, frac(v * 2.2))), 0, 2.4, 0));
  return g;
}
function buildHouse(THREE, v = 0) {
  const wall = pick(WALL_COLORS, v);
  const roof = pick(ROOF_COLORS, frac(v * 3.3));
  const g = new THREE.Group();
  const h = frac(v * 5.1) > 0.62 ? 3.4 : 2.0; // some are two-storey
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.4, h, 2.4), wall), 0, h / 2, 0));
  if (frac(v * 7.7) > 0.58) {                  // flat roof with parapet
    g.add(at(flat(THREE, new THREE.BoxGeometry(2.55, 0.35, 2.55), roof), 0, h + 0.15, 0));
  } else {                                      // peaked pyramid roof
    const r = at(flat(THREE, new THREE.ConeGeometry(1.9, 1.3, 4), roof), 0, h + 0.65, 0);
    r.rotation.y = Math.PI / 4; g.add(r);
  }
  return g;
}
function buildTower(THREE, v = 0) {
  const col = pick(TOWER_COLORS, v);
  const h = 7 + Math.floor(frac(v * 3.7) * 5); // 7..11 tall
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(3, h, 3), col), 0, h / 2, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(3.1, 0.4, 3.1), new THREE.Color(col).multiplyScalar(0.7).getHex()), 0, h, 0));
  // window bands for an office look
  for (let y = 1.4; y < h - 0.6; y += 1.6) {
    g.add(at(flat(THREE, new THREE.BoxGeometry(3.06, 0.5, 3.06), 0x3a4650), 0, y, 0));
  }
  return g;
}

// Gable roof: two sloped slabs meeting at a ridge that runs along the x axis.
// wallTop = top of the walls; depth = building size along z; slabs overhang a bit.
function gableRoof(THREE, g, { width, depth, wallTop, color, pitch = 0.64, thick = 0.14 }) {
  const half = depth / 2;
  const ridgeY = wallTop + half * Math.tan(pitch);
  const len = half / Math.cos(pitch) + 0.3;
  for (const s of [-1, 1]) {
    const slab = flat(THREE, new THREE.BoxGeometry(width, thick, len), color);
    slab.rotation.x = s * pitch;
    slab.position.set(0, ridgeY - (len / 2) * Math.sin(pitch), s * (len / 2) * Math.cos(pitch));
    g.add(slab);
  }
}

// ---------- Farm ----------
function buildHaybale(THREE, v = 0) {
  const g = new THREE.Group();
  const b = flat(THREE, new THREE.CylinderGeometry(0.4, 0.4, 0.6, 10), 0xe0c060);
  b.rotation.z = Math.PI / 2; b.position.y = 0.4; g.add(b);
  return g;
}
function buildSheep(THREE, v = 0) {
  const white = frac(v * 4.3) > 0.25;
  const wool = white ? 0xf0ede4 : 0x3a332e, face = white ? 0x40382f : 0x241f1b;
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.6, 0.45, 0.4), wool), 0, 0.45, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.22, 0.22, 0.22), face), 0.35, 0.55, 0));
  for (const x of [-0.18, 0.18]) for (const z of [-0.12, 0.12])
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.08, 0.25, 0.08), face), x, 0.12, z));
  return g;
}
function buildCow(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.95, 0.55, 0.5), 0xf0ede4), 0, 0.62, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.3, 0.28, 0.34), 0xf0ede4), 0.58, 0.78, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.3, 0.25, 0.28), 0x241f1b), -0.15, 0.68, 0.12)); // patch
  for (const x of [-0.3, 0.3]) for (const z of [-0.15, 0.15])
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.1, 0.35, 0.1), 0x40382f), x, 0.17, z));
  return g;
}
function buildTractor(THREE, v = 0) {
  const body = frac(v * 3.1) > 0.5 ? 0x2fa84a : 0xd23b2e;
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.5, 0.7, 0.9), body), 0, 0.75, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.7, 0.6, 0.8), 0x30363d), -0.3, 1.4, 0));
  const wb = flat(THREE, new THREE.CylinderGeometry(0.5, 0.5, 0.25, 10), 0x1a1a1a);
  wb.rotation.x = Math.PI / 2; wb.position.set(-0.45, 0.5, 0); g.add(wb);
  const wf = flat(THREE, new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), 0x1a1a1a);
  wf.rotation.x = Math.PI / 2; wf.position.set(0.55, 0.3, 0); g.add(wf);
  return g;
}
function buildBarn(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.6, 1.8, 2.2), 0xb03a2e), 0, 0.9, 0));
  gableRoof(THREE, g, { width: 3.0, depth: 2.2, wallTop: 1.75, color: 0x8a4a3a, pitch: 0.7 });
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.9, 1.0, 0.05), 0xf0ede4), 0, 0.5, 1.11)); // door
  return g;
}

// ---------- Beach ----------
function buildUmbrella(THREE, v = 0) {
  const tops = [0xe8413a, 0x3a78e8, 0xf2b632, 0x17a2a2];
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.04, 0.04, 1.3, 6), 0xd8cfc0), 0, 0.65, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.75, 0.4, 8), pick(tops, v)), 0, 1.35, 0));
  return g;
}
function buildDeckchair(THREE, v = 0) {
  const cloth = pick([0xe8413a, 0x3a78e8, 0x2fa84a, 0xf2b632], frac(v * 2.7));
  const g = new THREE.Group();
  const seat = flat(THREE, new THREE.BoxGeometry(0.9, 0.08, 0.5), cloth);
  seat.rotation.z = -0.35; seat.position.y = 0.35; g.add(seat);
  const back = flat(THREE, new THREE.BoxGeometry(0.5, 0.08, 0.5), cloth);
  back.rotation.z = 0.9; back.position.set(-0.45, 0.55, 0); g.add(back);
  return g;
}
function buildBoat(THREE, v = 0) {
  const hull = pick([0x3a78e8, 0xe8413a, 0xf0ede4, 0x2fa84a], v);
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.2, 0.55, 0.95), hull), 0, 0.45, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.6, 0.25, 0.65), 0xd8cfc0), 0.05, 0.85, 0));
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), 0x8a5a2b), 0.2, 1.7, 0)); // mast
  return g;
}
function buildBeachhut(THREE, v = 0) {
  const wall = pick([0xf2b632, 0x8fd0e8, 0xf0dede, 0xa8e6a1], v);
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.8, 1.5, 1.8), wall), 0, 0.75, 0));
  const roof = at(flat(THREE, new THREE.ConeGeometry(1.5, 0.8, 4), 0xf0ede4), 0, 1.9, 0);
  roof.rotation.y = Math.PI / 4; g.add(roof);
  return g;
}
function buildLighthouse(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.7, 1.0, 4.4, 12), 0xf0ede4), 0, 2.2, 0));
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.72, 0.82, 0.9, 12), 0xd23b2e), 0, 1.3, 0));
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.74, 0.84, 0.9, 12), 0xd23b2e), 0, 3.1, 0));
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.5, 0.5, 0.6, 10), 0x30363d), 0, 4.7, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.55, 0.5, 10), 0xd23b2e), 0, 5.25, 0));
  return g;
}

// ---------- Winter ----------
function buildSnowman(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.SphereGeometry(0.4, 10, 8), 0xf4f8fb), 0, 0.38, 0));
  g.add(at(flat(THREE, new THREE.SphereGeometry(0.28, 10, 8), 0xf4f8fb), 0, 0.95, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.07, 0.3, 6), 0xe8722a), 0.3, 0.98, 0)).children;
  const nose = g.children[2]; nose.rotation.z = -Math.PI / 2;
  return g;
}
function buildPinetree(THREE, v = 0) {
  const snow = frac(v * 3.9) > 0.4;
  const leaf = snow ? 0x4a7a5a : pick(LEAF_COLORS, v);
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.12, 0.16, 0.5, 6), 0x6a4a2b), 0, 0.25, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.55, 1.0, 8), leaf), 0, 0.95, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.4, 0.8, 8), snow ? 0xe8f2f8 : leaf), 0, 1.55, 0));
  return g;
}
function buildBigPine(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.2, 0.28, 0.9, 6), 0x5a3f24), 0, 0.45, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(1.0, 1.6, 8), 0x2f6a44), 0, 1.6, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.75, 1.3, 8), 0x3a7a50), 0, 2.5, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(0.5, 1.0, 8), 0xe8f2f8), 0, 3.3, 0)); // snowy top
  return g;
}
function buildSled(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.0, 0.08, 0.55), 0xb03a2e), 0, 0.25, 0));
  for (const z of [-0.24, 0.24]) {
    g.add(at(flat(THREE, new THREE.BoxGeometry(1.15, 0.08, 0.08), 0x8a5a2b), 0, 0.1, z));
  }
  return g;
}
function buildCabin(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.2, 1.5, 2.0), 0x7a4a22), 0, 0.75, 0));
  gableRoof(THREE, g, { width: 2.5, depth: 2.0, wallTop: 1.45, color: 0xe8f2f8 }); // snowy roof
  return g;
}
function buildLodge(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(3.4, 2.4, 2.6), 0x8a5a2b), 0, 1.2, 0));
  gableRoof(THREE, g, { width: 3.8, depth: 2.6, wallTop: 2.35, color: 0xe8f2f8, pitch: 0.68, thick: 0.18 });
  g.add(at(flat(THREE, new THREE.BoxGeometry(0.5, 1.3, 0.5), 0x5a4a3a), 1.1, 3.1, 0.55)); // chimney
  return g;
}

// ---------- Desert ----------
function buildCactus(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.16, 0.18, 1.0, 8), 0x3a8a4a), 0, 0.5, 0));
  if (frac(v * 4.1) > 0.4) {
    const arm = flat(THREE, new THREE.CylinderGeometry(0.1, 0.1, 0.45, 8), 0x3a8a4a);
    arm.position.set(0.28, 0.75, 0); g.add(arm);
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.24, 0.1, 0.18), 0x3a8a4a), 0.2, 0.55, 0));
  }
  return g;
}
function buildBigCactus(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.24, 0.28, 2.0, 8), 0x2f7a40), 0, 1.0, 0));
  for (const [sx, sy] of [[0.42, 1.3], [-0.42, 0.9]]) {
    g.add(at(flat(THREE, new THREE.CylinderGeometry(0.13, 0.13, 0.8, 8), 0x2f7a40), sx, sy + 0.3, 0));
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.36, 0.14, 0.22), 0x2f7a40), sx * 0.65, sy, 0));
  }
  return g;
}
function buildRock(THREE, v = 0) {
  const g = new THREE.Group();
  const col = pick([0xb8a488, 0xa89478, 0xc2b098], v);
  g.add(at(flat(THREE, new THREE.IcosahedronGeometry(0.45, 0), col), 0, 0.3, 0));
  g.children[0].scale.y = 0.65;
  return g;
}
function buildWagon(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(1.7, 0.5, 0.95), 0x8a5a2b), 0, 0.65, 0));
  const top = flat(THREE, new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10, 1, false, 0, Math.PI), 0xf0ede4);
  top.rotation.z = Math.PI / 2; top.position.y = 0.95; g.add(top);
  for (const x of [-0.55, 0.55]) for (const z of [-0.5, 0.5]) {
    const w = flat(THREE, new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10), 0x5a3f24);
    w.rotation.x = Math.PI / 2; w.position.set(x, 0.3, z); g.add(w);
  }
  return g;
}
function buildSaloon(THREE, v = 0) {
  const g = new THREE.Group();
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.6, 1.8, 2.0), 0xb8845a), 0, 0.9, 0));
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.8, 0.9, 0.12), 0xa9743c), 0, 2.2, 1.0)); // false front
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.7, 0.15, 2.3), 0x8a5a2b), 0, 1.85, 0));  // flat roof
  g.add(at(flat(THREE, new THREE.BoxGeometry(2.4, 0.1, 0.8), 0x8a5a2b), 0, 0.65, 1.3)); // porch
  return g;
}
function buildWatertower(THREE, v = 0) {
  const g = new THREE.Group();
  for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]])
    g.add(at(flat(THREE, new THREE.BoxGeometry(0.12, 2.6, 0.12), 0x6a4a2b), x, 1.3, z));
  g.add(at(flat(THREE, new THREE.CylinderGeometry(0.95, 0.85, 1.3, 12), 0x8a5a2b), 0, 3.2, 0));
  g.add(at(flat(THREE, new THREE.ConeGeometry(1.05, 0.6, 12), 0x5a3f24), 0, 4.15, 0));
  return g;
}

// footprint ≈ the object's visual ground radius (used for the physics body/pivot).
// `swallow` is the radius the hole must exceed to eat it — defaults to footprint,
// but tall/thin things (trees, poles, towers) use their BASE radius so they drop
// in as soon as the base fits. growth ≈ 0.55·π·footprint². `tier` is content metadata.
export const OBJECT_TYPES = {
  // town
  hydrant:    { tier: 1, footprint: 0.30, growth: 0.16, build: buildHydrant },
  trashcan:   { tier: 1, footprint: 0.35, growth: 0.22, build: buildTrashcan },
  smalltree:  { tier: 2, footprint: 0.55, swallow: 0.28, growth: 0.5,  build: buildSmallTree },
  bench:      { tier: 2, footprint: 0.75, growth: 1.0,  build: buildBench },
  bigtree:    { tier: 3, footprint: 1.05, swallow: 0.45, growth: 1.9,  build: buildBigTree },
  car:        { tier: 3, footprint: 1.20, growth: 2.5,  build: buildCar },
  house:      { tier: 4, footprint: 1.70, growth: 5.0,  build: buildHouse },
  tower:      { tier: 5, footprint: 2.40, growth: 10.0, build: buildTower },
  // farm
  haybale:    { tier: 1, footprint: 0.45, growth: 0.35, build: buildHaybale },
  sheep:      { tier: 1, footprint: 0.40, growth: 0.28, build: buildSheep },
  cow:        { tier: 2, footprint: 0.60, growth: 0.62, build: buildCow },
  tractor:    { tier: 3, footprint: 1.10, growth: 2.1,  build: buildTractor },
  barn:       { tier: 4, footprint: 1.80, growth: 5.6,  build: buildBarn },
  // beach
  umbrella:   { tier: 1, footprint: 0.40, swallow: 0.18, growth: 0.28, build: buildUmbrella },
  deckchair:  { tier: 1, footprint: 0.50, growth: 0.43, build: buildDeckchair },
  boat:       { tier: 3, footprint: 1.25, growth: 2.7,  build: buildBoat },
  beachhut:   { tier: 3, footprint: 1.30, growth: 2.9,  build: buildBeachhut },
  lighthouse: { tier: 5, footprint: 1.60, swallow: 1.05, growth: 4.4,  build: buildLighthouse },
  // winter
  snowman:    { tier: 1, footprint: 0.45, growth: 0.35, build: buildSnowman },
  sled:       { tier: 1, footprint: 0.55, growth: 0.52, build: buildSled },
  pinetree:   { tier: 2, footprint: 0.60, swallow: 0.28, growth: 0.62, build: buildPinetree },
  bigpine:    { tier: 3, footprint: 1.00, swallow: 0.42, growth: 1.7,  build: buildBigPine },
  cabin:      { tier: 4, footprint: 1.55, growth: 4.2,  build: buildCabin },
  lodge:      { tier: 5, footprint: 2.10, growth: 7.6,  build: buildLodge },
  // desert
  cactus:     { tier: 1, footprint: 0.35, swallow: 0.22, growth: 0.25, build: buildCactus },
  rock:       { tier: 1, footprint: 0.50, growth: 0.43, build: buildRock },
  bigcactus:  { tier: 2, footprint: 0.60, swallow: 0.32, growth: 0.62, build: buildBigCactus },
  wagon:      { tier: 3, footprint: 1.10, growth: 2.1,  build: buildWagon },
  saloon:     { tier: 4, footprint: 1.75, growth: 5.3,  build: buildSaloon },
  watertower: { tier: 5, footprint: 1.50, swallow: 1.05, growth: 3.9,  build: buildWatertower },
};
export const TYPE_NAMES = Object.keys(OBJECT_TYPES);

export function buildObjectMesh(THREE, type, variant = Math.random()) {
  return OBJECT_TYPES[type].build(THREE, variant);
}
