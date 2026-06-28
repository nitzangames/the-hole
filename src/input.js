export function computeSteer(dx, dy, deadZone, maxLen) {
  const len = Math.hypot(dx, dy);
  if (len <= deadZone) return { sx: 0, sz: 0, mag: 0 };
  const mag = Math.min(1, len / maxLen);
  return { sx: dx / len, sz: dy / len, mag };
}

export function attachInput(canvas, onSteer, onRelease) {
  let active = false, startX = 0, startY = 0;
  const DEAD = 8, MAXLEN = 70;
  function pos(e) { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  canvas.addEventListener('pointerdown', e => {
    active = true; const p = pos(e); startX = p.x; startY = p.y;
    canvas.setPointerCapture(e.pointerId); e.preventDefault();
  });
  canvas.addEventListener('pointermove', e => {
    if (!active) return; const p = pos(e);
    onSteer(computeSteer(p.x - startX, p.y - startY, DEAD, MAXLEN)); e.preventDefault();
  });
  const end = e => { if (!active) return; active = false; onRelease(); e.preventDefault(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
}
