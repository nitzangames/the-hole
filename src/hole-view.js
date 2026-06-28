import * as THREE from 'three';

// A real "hole in the floor" via the stencil buffer:
//   1. a mask disc marks the hole region in the stencil buffer (no color/depth),
//   2. the ground is drawn everywhere EXCEPT that region (stencil punch),
//   3. a recessed pit (walls + bottom) is drawn only inside the region.
// Falling objects need no stencil: above ground they show normally; below ground
// the opaque ground occludes them everywhere except the hole, so you SEE them drop
// through the opening and tumble down the pit.
//
// The VISIBLE opening (rim inner edge) is a touch SMALLER than the gameplay catch
// radius, so any object that reaches the visible edge is already being swallowed —
// nothing ever sits inside the opening un-eaten. The pit is an unlit blue gradient
// so it reads like sky/void showing through the ground.
const PIT_DEPTH = 3.4;
const REF = 1;
const RIM_INNER = 0.82; // visible opening as a fraction of the hole radius
const RIM_OUTER = 1.05; // overhangs the stencil punch so there's no seam

export function applyGroundStencil(material) {
  material.stencilWrite = true;
  material.stencilRef = REF;
  material.stencilFunc = THREE.NotEqualStencilFunc; // draw ground where stencil != hole
  material.stencilFail = THREE.KeepStencilOp;
  material.stencilZFail = THREE.KeepStencilOp;
  material.stencilZPass = THREE.KeepStencilOp;
}

// Vertical gradient texture (top = light at rim, bottom = dark deep) for the pit walls.
function makeWallTexture(topColor, botColor) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#' + topColor.getHexString());
  g.addColorStop(1, '#' + botColor.getHexString());
  x.fillStyle = g; x.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
}
const lighten = (hex, t) => new THREE.Color(hex).lerp(new THREE.Color(0xffffff), t);
const darken  = (hex, t) => new THREE.Color(hex).lerp(new THREE.Color(0x000000), t);

export function createHoleView() {
  const group = new THREE.Group();

  // 1) stencil mask — writes REF into the hole disc (no color, no depth).
  const mask = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false }));
  Object.assign(mask.material, {
    stencilWrite: true, stencilRef: REF,
    stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
  });
  mask.rotation.x = -Math.PI / 2; mask.position.y = 0.02; mask.renderOrder = 1;
  group.add(mask);

  // 2) pit walls — unlit blue gradient (sky showing through), only inside the hole.
  const wallMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide });
  Object.assign(wallMat, { stencilWrite: true, stencilRef: REF, stencilFunc: THREE.EqualStencilFunc });
  const walls = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.5, PIT_DEPTH, 64, 1, true), wallMat);
  walls.position.y = -PIT_DEPTH / 2; walls.renderOrder = 3;
  group.add(walls);

  // 3) deep bottom of the pit.
  const botMat = new THREE.MeshBasicMaterial({ color: 0x1b3a6b });
  Object.assign(botMat, { stencilWrite: true, stencilRef: REF, stencilFunc: THREE.EqualStencilFunc });
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(0.5, 48), botMat);
  bottom.rotation.x = -Math.PI / 2; bottom.position.y = -PIT_DEPTH + 0.05; bottom.renderOrder = 3;
  group.add(bottom);

  // 4) surface rim ring — frames the opening; inner edge < hole radius (see note above).
  const rim = new THREE.Mesh(new THREE.RingGeometry(RIM_INNER, RIM_OUTER, 64),
    new THREE.MeshBasicMaterial({ color: 0x123 }));
  rim.rotation.x = -Math.PI / 2; rim.position.y = 0.012; rim.renderOrder = 4;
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
    const top = lighten(discHex, 0.30), bot = darken(discHex, 0.40);
    const tex = makeWallTexture(top, bot);
    if (wallMat.map) wallMat.map.dispose();
    wallMat.map = tex; wallMat.color.setHex(0xffffff); wallMat.needsUpdate = true;
    botMat.color.copy(darken(discHex, 0.55));
    rim.material.color.setHex(rimHex);
  }

  return { group, update, setSkin };
}
