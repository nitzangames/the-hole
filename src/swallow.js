export const CAPTURE_DURATION = 0.45;

export function startCapture(obj, hole) {
  return { obj, t: 0, fromX: obj.x, fromZ: obj.z };
}

export function stepCapture(capture, hole, dt) {
  capture.t = Math.min(CAPTURE_DURATION, capture.t + dt);
  return capture.t / CAPTURE_DURATION;
}

export function captureTransform(capture, hole, progress, out = {}) {
  const e = progress * progress; // ease-in: accelerates into the hole
  out.x = capture.fromX + (hole.x - capture.fromX) * e;
  out.z = capture.fromZ + (hole.z - capture.fromZ) * e;
  out.y = -2.5 * e;                 // sinks below ground
  out.scale = 1 - 0.85 * e;         // shrinks as it falls
  out.spin = progress * Math.PI * 2; // one tumble
  return out;
}
