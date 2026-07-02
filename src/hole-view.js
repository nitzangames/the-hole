import * as THREE from 'three';
import { getProfile } from './hole-shapes.js';

// A real "hole in the floor" via the stencil buffer:
//   1. a mask (any silhouette) marks the hole region in the stencil buffer,
//   2. the ground is drawn everywhere EXCEPT that region (stencil punch).
// Nothing is drawn inside the hole, so the scene's sky background shows straight
// through it — a flat window to the sky. Falling objects use no stencil: above
// ground they show normally; below ground the opaque ground occludes them except
// through the opening, so you SEE them drop through against the sky.
//
// The opening's silhouette comes from a polar profile (hole-shapes.js) — the SAME
// profile canSwallow uses, so the visible opening is exactly the capture region.
const REF = 1;
const SEGS = 256;      // outline samples (a 256-gon circle for 'classic')
const RIM_OUT = 0.06;  // rim band overhang outside the opening
const RIM_IN = 0.035;  // rim band reach inside the opening (covers the seam)

export function applyGroundStencil(material) {
  material.stencilWrite = true;
  material.stencilRef = REF;
  material.stencilFunc = THREE.NotEqualStencilFunc; // draw ground where stencil != hole
  material.stencilFail = THREE.KeepStencilOp;
  material.stencilZFail = THREE.KeepStencilOp;
  material.stencilZPass = THREE.KeepStencilOp;
}

function polarPoints(fn, offset = 0) {
  const pts = [];
  for (let i = 0; i < SEGS; i++) {
    const th = (i / SEGS) * Math.PI * 2;
    const r = fn(th) + offset;
    pts.push(new THREE.Vector2(Math.cos(th) * r, Math.sin(th) * r));
  }
  return pts;
}
function maskGeometry(fn) {
  return new THREE.ShapeGeometry(new THREE.Shape(polarPoints(fn)));
}
function rimGeometry(fn) {
  const outer = new THREE.Shape(polarPoints(fn, RIM_OUT));
  outer.holes.push(new THREE.Path(polarPoints(fn, -RIM_IN).reverse()));
  return new THREE.ShapeGeometry(outer);
}

export function createHoleView() {
  const group = new THREE.Group();

  // 1) stencil mask — writes REF into the opening (no color, no depth) so the
  //    ground is punched out there and the sky background shows through.
  const mask = new THREE.Mesh(maskGeometry(getProfile('classic')),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  Object.assign(mask.material, {
    stencilWrite: true, stencilRef: REF,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  mask.rotation.x = -Math.PI / 2; mask.position.y = 0.02; mask.renderOrder = 1;
  group.add(mask);

  // 2) surface rim — a thin band following the silhouette.
  const rim = new THREE.Mesh(rimGeometry(getProfile('classic')),
    new THREE.MeshBasicMaterial({ color: 0x123 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.012; rim.renderOrder = 4;
  group.add(rim);

  function update(hole) {
    group.position.set(hole.x, 0, hole.z);
    const r = hole.radius;
    mask.scale.set(r, r, 1);
    rim.scale.set(r, r, 1);
  }
  // The interior is the sky background, so skins only tint the rim.
  function setSkin(discHex, rimHex) {
    rim.material.color.setHex(rimHex);
  }
  // Swap the opening's silhouette (rebuilds mask + rim geometry).
  function setShape(shapeId) {
    const fn = getProfile(shapeId);
    mask.geometry.dispose(); mask.geometry = maskGeometry(fn);
    rim.geometry.dispose(); rim.geometry = rimGeometry(fn);
  }

  return { group, update, setSkin, setShape };
}
