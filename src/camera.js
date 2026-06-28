export function cameraTarget(holeX, holeZ, radius, out = {}) {
  const height = 9 + radius * 2.4;
  const back = 7 + radius * 1.8;
  out.px = holeX; out.py = height; out.pz = holeZ + back;
  out.lookX = holeX; out.lookY = 0; out.lookZ = holeZ;
  return out;
}

export function applyCamera(camera, t, lerp, v) {
  v.set(t.px, t.py, t.pz);
  camera.position.lerp(v, lerp);
  camera.lookAt(t.lookX, t.lookY, t.lookZ);
}
