export function cameraTarget(holeX, holeZ, radius) {
  const height = 9 + radius * 2.4;
  const back = 7 + radius * 1.8;
  return {
    px: holeX, py: height, pz: holeZ + back,
    lookX: holeX, lookY: 0, lookZ: holeZ,
  };
}

export function applyCamera(camera, t, lerp, v) {
  v.set(t.px, t.py, t.pz);
  camera.position.lerp(v, lerp);
  camera.lookAt(t.lookX, t.lookY, t.lookZ);
}
