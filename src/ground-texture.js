import * as THREE from 'three';

// Paints the city ground: grass base + an asphalt road grid with light sidewalks
// and dashed centre lines. Roads sit on the ±7 lanes (where cars park) so the
// layout lines up. Purely visual — part of the ground plane, so the hole can't
// pull it. The grid is symmetric, so texture UV orientation doesn't matter.
export function makeGridGroundTexture(ground, streets = [-7, 7]) {
  const SIZE = 1024;
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const s = SIZE / (2 * ground);        // px per world unit
  const toPx = (w) => (w + ground) * s;  // world coord -> canvas px

  const STREETS = streets;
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

// Level 2 park town: a lusher central park with paths, ringed by a road, grass
// blocks outside. Roads on the ±14 ring where cars park.
export function makeParkGroundTexture(ground) {
  const SIZE = 1024;
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const s = SIZE / (2 * ground);
  const toPx = (w) => (w + ground) * s;
  const RING = 14, ROAD = 4.6 * s, SW = 1.5 * s, PARK_R = 12.5 * s;

  // grass base
  g.fillStyle = '#7ec850'; g.fillRect(0, 0, SIZE, SIZE);

  // lusher park disc in the middle
  g.fillStyle = '#71c144';
  g.beginPath(); g.arc(toPx(0), toPx(0), PARK_R, 0, 7); g.fill();

  // park paths: a light cross + a ring path
  g.strokeStyle = '#cdbf9a'; g.lineCap = 'round';
  g.lineWidth = 1.4 * s;
  g.beginPath(); g.moveTo(toPx(-9), toPx(0)); g.lineTo(toPx(9), toPx(0)); g.stroke();
  g.beginPath(); g.moveTo(toPx(0), toPx(-9)); g.lineTo(toPx(0), toPx(9)); g.stroke();
  g.lineWidth = 1.1 * s;
  g.beginPath(); g.arc(toPx(0), toPx(0), 8 * s, 0, 7); g.stroke();

  // grass mottling
  g.fillStyle = 'rgba(90,170,70,0.25)';
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * SIZE, y = Math.random() * SIZE, r = (0.5 + Math.random() * 1.5) * s;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }

  // ring road (square) + sidewalks
  const bands = (color, w) => {
    g.fillStyle = color;
    for (const sx of [-RING, RING]) g.fillRect(toPx(sx) - w / 2, toPx(-RING) - w / 2, w, toPx(RING) - toPx(-RING) + w);
    for (const sz of [-RING, RING]) g.fillRect(toPx(-RING) - w / 2, toPx(sz) - w / 2, toPx(RING) - toPx(-RING) + w, w);
  };
  bands('#c3beb1', ROAD + 2 * SW); // sidewalks
  bands('#565b64', ROAD);          // asphalt

  // dashed centre lines on the ring
  g.strokeStyle = '#e9cf5a'; g.lineWidth = Math.max(2, 0.14 * s); g.setLineDash([0.9 * s, 0.9 * s]);
  for (const sx of [-RING, RING]) { g.beginPath(); g.moveTo(toPx(sx), toPx(-RING)); g.lineTo(toPx(sx), toPx(RING)); g.stroke(); }
  for (const sz of [-RING, RING]) { g.beginPath(); g.moveTo(toPx(-RING), toPx(sz)); g.lineTo(toPx(RING), toPx(sz)); g.stroke(); }
  g.setLineDash([]);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
