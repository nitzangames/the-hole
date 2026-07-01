import * as THREE from 'three';

// Paints the city ground: grass base + an asphalt road grid with light sidewalks
// and dashed centre lines. Roads sit on the ±7 lanes (where cars park) so the
// layout lines up. Purely visual — part of the ground plane, so the hole can't
// pull it. The grid is symmetric, so texture UV orientation doesn't matter.
export function makeCityGroundTexture(ground) {
  const SIZE = 1024;
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const s = SIZE / (2 * ground);        // px per world unit
  const toPx = (w) => (w + ground) * s;  // world coord -> canvas px

  const STREETS = [-7, 7];
  const ROAD = 4.6 * s;      // asphalt width
  const SW = 1.5 * s;        // sidewalk width each side

  // grass base + faint mottling for a bit of life
  g.fillStyle = '#7ec850'; g.fillRect(0, 0, SIZE, SIZE);
  g.fillStyle = 'rgba(90,170,70,0.28)';
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * SIZE, y = Math.random() * SIZE, r = (0.5 + Math.random() * 1.6) * s;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }

  // sidewalks (light bands, drawn wide first so roads sit inside them)
  g.fillStyle = '#c3beb1';
  for (const sx of STREETS) g.fillRect(toPx(sx) - ROAD / 2 - SW, 0, ROAD + 2 * SW, SIZE);
  for (const sz of STREETS) g.fillRect(0, toPx(sz) - ROAD / 2 - SW, SIZE, ROAD + 2 * SW);

  // asphalt roads on top (clean intersections)
  g.fillStyle = '#565b64';
  for (const sx of STREETS) g.fillRect(toPx(sx) - ROAD / 2, 0, ROAD, SIZE);
  for (const sz of STREETS) g.fillRect(0, toPx(sz) - ROAD / 2, SIZE, ROAD);

  // dashed yellow centre lines
  g.strokeStyle = '#e9cf5a'; g.lineWidth = Math.max(2, 0.14 * s);
  g.setLineDash([0.9 * s, 0.9 * s]);
  for (const sx of STREETS) { g.beginPath(); g.moveTo(toPx(sx), 0); g.lineTo(toPx(sx), SIZE); g.stroke(); }
  for (const sz of STREETS) { g.beginPath(); g.moveTo(0, toPx(sz)); g.lineTo(SIZE, toPx(sz)); g.stroke(); }
  g.setLineDash([]);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
