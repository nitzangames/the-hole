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

// footprint ≈ the object's visual ground radius (used for the physics body/pivot).
// `swallow` is the radius the hole must exceed to eat it — defaults to footprint,
// but TREES use their thin TRUNK radius (not the wide canopy), so a tree drops in
// as soon as its trunk fits. growth ≈ 0.55·π·footprint². `tier` is content metadata.
export const OBJECT_TYPES = {
  hydrant:   { tier: 1, footprint: 0.30, growth: 0.16, build: buildHydrant },
  trashcan:  { tier: 1, footprint: 0.35, growth: 0.22, build: buildTrashcan },
  smalltree: { tier: 2, footprint: 0.55, swallow: 0.28, growth: 0.5,  build: buildSmallTree },
  bench:     { tier: 2, footprint: 0.75, growth: 1.0,  build: buildBench },
  bigtree:   { tier: 3, footprint: 1.05, swallow: 0.45, growth: 1.9,  build: buildBigTree },
  car:       { tier: 3, footprint: 1.20, growth: 2.5,  build: buildCar },
  house:     { tier: 4, footprint: 1.70, growth: 5.0,  build: buildHouse },
  tower:     { tier: 5, footprint: 2.40, growth: 10.0, build: buildTower },
};
export const TYPE_NAMES = Object.keys(OBJECT_TYPES);

export function buildObjectMesh(THREE, type, variant = Math.random()) {
  return OBJECT_TYPES[type].build(THREE, variant);
}
