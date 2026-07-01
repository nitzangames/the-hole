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

export function buildObjectMesh(THREE, type) {
  return OBJECT_TYPES[type].build(THREE);
}
