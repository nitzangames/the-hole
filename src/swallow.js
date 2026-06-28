export const CAPTURE_DURATION = 0.45;

export function startCapture(obj, hole) {
  return { obj, t: 0, fromX: obj.x, fromZ: obj.z };
}

export function stepCapture(capture, hole, dt) {
  capture.t = Math.min(CAPTURE_DURATION, capture.t + dt);
  return capture.t / CAPTURE_DURATION;
}

export function captureTransform(capture, hole, progress) {
  const e = progress * progress; // ease-in: accelerates into the hole
  const x = capture.fromX + (hole.x - capture.fromX) * e;
  const z = capture.fromZ + (hole.z - capture.fromZ) * e;
  const y = -2.5 * e;                 // sinks below ground
  const scale = 1 - 0.85 * e;         // shrinks as it falls
  const spin = progress * Math.PI * 2; // one tumble
  return { x, y, z, scale, spin };
}
