import * as THREE from 'three';

// A real "hole in the floor" via the stencil buffer:
//   1. a mask disc marks the hole region in the stencil buffer (no color/depth),
//   2. the ground is drawn everywhere EXCEPT that region (stencil punch),
//   3. a recessed pit (walls + bottom) is drawn only inside the region.
// Falling objects need no stencil: above ground they show normally; below ground
// the opaque ground occludes them everywhere except the hole, so you SEE them
// drop through the opening and tumble down the pit.
const PIT_DEPTH = 3.4;
const REF = 1;

// Ground must skip the hole region. Call on the ground's material.
export function applyGroundStencil(material) {
  material.stencilWrite = true;
  material.stencilRef = REF;
  material.stencilFunc = THREE.NotEqualStencilFunc; // draw where stencil != hole
  material.stencilFail = THREE.KeepStencilOp;
  material.stencilZFail = THREE.KeepStencilOp;
  material.stencilZPass = THREE.KeepStencilOp;
}

export function createHoleView() {
  const group = new THREE.Group();

  // 1) stencil mask — writes REF into the hole disc, no color, no depth.
  const mask = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  Object.assign(mask.material, {
    stencilWrite: true, stencilRef: REF,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  mask.rotation.x = -Math.PI / 2; mask.position.y = 0.02; mask.renderOrder = 1;
  group.add(mask);

  // 2) pit walls (inner surface), only inside the hole region. Tapers inward.
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x6b573f, roughness: 1, side: THREE.BackSide });
  Object.assign(wallMat, { stencilWrite: true, stencilRef: REF, stencilFunc: THREE.EqualStencilFunc });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.45, PIT_DEPTH, 64, 1, true), wallMat);
  walls.position.y = -PIT_DEPTH / 2; walls.renderOrder = 3;
  group.add(walls);

  // 3) dark bottom of the pit (skin-tinted so the void reads as themed).
  const botMat = new THREE.MeshStandardMaterial({ color: 0x140d08, roughness: 1 });
  Object.assign(botMat, { stencilWrite: true, stencilRef: REF, stencilFunc: THREE.EqualStencilFunc });
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.45, 48), botMat);
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = -PIT_DEPTH + 0.05; bottom.renderOrder = 3;
  group.add(bottom);

  // 4) surface rim ring (skin-tinted) for a crisp edge.
  const rim = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.0, 64),
    new THREE.MeshBasicMaterial({ color: 0x161922 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.035; rim.renderOrder = 4;
  group.add(rim);

  function update(hole) {
    group.position.set(hole.x, 0, hole.z);
    const r = hole.radius;
    mask.scale.set(r, r, 1);
    walls.scale.set(r, 1, r);
    bottom.scale.set(r, r, 1);
    rim.scale.set(r, r, 1);
  }
  function setSkin(discHex, rimHex) {
    rim.material.color.setHex(rimHex);
    botMat.color.setHex(discHex); // themed glow at the bottom of the pit
  }

  return { group, update, setSkin };
}
