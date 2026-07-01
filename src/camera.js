export function cameraTarget(holeX, holeZ, radius, out = {}) {
  // Zoom out as the hole grows so the world keeps shrinking around you.
  const height = 10 + radius * 3.6;
  const back = 8 + radius * 2.8;
  out.px = holeX; out.py = height; out.pz = holeZ + back;
  out.lookX = holeX; out.lookY = 0; out.lookZ = holeZ;
  return out;
}

export function applyCamera(camera, t, lerp, v) {
  v.set(t.px, t.py, t.pz);
  camera.position.lerp(v, lerp);
  camera.lookAt(t.lookX, t.lookY, t.lookZ);
}
