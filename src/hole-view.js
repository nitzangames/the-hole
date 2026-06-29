import * as THREE from 'three';

// A real "hole in the floor" via the stencil buffer:
//   1. a mask disc marks the hole region in the stencil buffer (no color/depth),
//   2. the ground is drawn everywhere EXCEPT that region (stencil punch).
// Nothing is drawn inside the hole, so the scene's sky background shows straight
// through it — a flat window to the sky, no deep pit. Falling objects use no
// stencil: above ground they show normally; below ground the opaque ground occludes
// them everywhere except the hole, so you still SEE them drop through against the sky.
//
// The VISIBLE opening (rim inner edge) is a touch SMALLER than the gameplay catch
// radius, so any object that reaches the visible edge is already being swallowed —
// nothing ever sits inside the opening un-eaten.
const REF = 1;
const RIM_INNER = 0.97; // visible opening ~ the hole radius (thin outline)
const RIM_OUTER = 1.03; // thin ring that still overhangs the stencil punch (no seam)

export function applyGroundStencil(material) {
  material.stencilWrite = true;
  material.stencilRef = REF;
  material.stencilFunc = THREE.NotEqualStencilFunc; // draw ground where stencil != hole
  material.stencilFail = THREE.KeepStencilOp;
  material.stencilZFail = THREE.KeepStencilOp;
  material.stencilZPass = THREE.KeepStencilOp;
}

export function createHoleView() {
  const group = new THREE.Group();

  // 1) stencil mask — writes REF into the hole disc (no color, no depth) so the
  //    ground is punched out there and the sky background shows through.
  const mask = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  Object.assign(mask.material, {
    stencilWrite: true, stencilRef: REF,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  mask.rotation.x = -Math.PI / 2; mask.position.y = 0.02; mask.renderOrder = 1;
  group.add(mask);

  // 2) surface rim ring — frames the opening; inner edge < hole radius (see note above).
  const rim = new THREE.Mesh(new THREE.RingGeometry(RIM_INNER, RIM_OUTER, 64),
    new THREE.MeshBasicMaterial({ color: 0x123 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.012; rim.renderOrder = 4;
  group.add(rim);

  function update(hole) {
    group.position.set(hole.x, 0, hole.z);
    const r = hole.radius;
    mask.scale.set(r, r, 1);
    rim.scale.set(r, r, 1);
  }
  // The interior is the sky background, so skins only tint the rim now.
  function setSkin(discHex, rimHex) {
    rim.material.color.setHex(rimHex);
  }

  return { group, update, setSkin };
}
