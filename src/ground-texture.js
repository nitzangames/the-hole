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

// Shared canvas boilerplate for theme textures.
function themeCanvas(ground, base) {
  const SIZE = 1024;
  const c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d');
  const s = SIZE / (2 * ground);
  const toPx = (w) => (w + ground) * s;
  g.fillStyle = base; g.fillRect(0, 0, SIZE, SIZE);
  return { c, g, s, toPx, SIZE };
}
function mottle(g, SIZE, s, color, n = 240) {
  g.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const x = Math.random() * SIZE, y = Math.random() * SIZE, r = (0.5 + Math.random() * 1.6) * s;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
}
function finish(c) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Farm: green fields with crop-row patches and a dirt road cross.
export function makeFarmGroundTexture(ground) {
  const { c, g, s, toPx, SIZE } = themeCanvas(ground, '#7ec850');
  // crop patches with row stripes at the four block quadrants
  for (const [cx, cz] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) {
    const x0 = toPx(cx - 8), z0 = toPx(cz - 8), w = 16 * s;
    g.fillStyle = '#b8953f'; g.fillRect(x0, z0, w, w);
    g.fillStyle = '#9a7a30';
    for (let i = 0; i < 8; i++) g.fillRect(x0, z0 + i * 2 * s + 0.5 * s, w, 0.7 * s);
  }
  // dirt road cross
  g.fillStyle = '#a08054';
  g.fillRect(toPx(0) - 2.2 * s, 0, 4.4 * s, SIZE);
  g.fillRect(0, toPx(0) - 2.2 * s, SIZE, 4.4 * s);
  mottle(g, SIZE, s, 'rgba(90,170,70,0.25)');
  return finish(c);
}

// Beach: sand with the sea along the +x edge and a boardwalk strip.
export function makeBeachGroundTexture(ground, shoreline = 12) {
  const { c, g, s, toPx, SIZE } = themeCanvas(ground, '#ecd9a0');
  mottle(g, SIZE, s, 'rgba(200,175,120,0.35)', 300);
  // sea: from shoreline to the +x edge (canvas x axis = world x)
  const sx = toPx(shoreline);
  g.fillStyle = '#57b8e8'; g.fillRect(sx, 0, SIZE - sx, SIZE);
  g.fillStyle = '#8fd4f2'; g.fillRect(sx, 0, 1.2 * s, SIZE);          // shallow edge
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(sx - 0.35 * s, 0, 0.35 * s, SIZE); // foam
  // boardwalk strip parallel to the shore
  const bx = toPx(-2);
  g.fillStyle = '#b8905e'; g.fillRect(bx - 1.4 * s, 0, 2.8 * s, SIZE);
  g.fillStyle = '#a07a4a';
  for (let y = 0; y < SIZE; y += 1.1 * s) g.fillRect(bx - 1.4 * s, y, 2.8 * s, 0.18 * s);
  return finish(c);
}

// Winter: snow with icy paths.
export function makeWinterGroundTexture(ground) {
  const { c, g, s, toPx, SIZE } = themeCanvas(ground, '#eef4f8');
  mottle(g, SIZE, s, 'rgba(200,215,228,0.5)', 300);
  g.strokeStyle = '#cfdde8'; g.lineCap = 'round'; g.lineWidth = 2.2 * s;
  g.beginPath(); g.moveTo(toPx(-ground), toPx(0)); g.lineTo(toPx(ground), toPx(0)); g.stroke();
  g.beginPath(); g.moveTo(toPx(0), toPx(-ground)); g.lineTo(toPx(0), toPx(ground)); g.stroke();
  return finish(c);
}

// Desert: warm sand, a dirt trail cross, darker scrub patches.
export function makeDesertGroundTexture(ground) {
  const { c, g, s, toPx, SIZE } = themeCanvas(ground, '#dcb56e');
  mottle(g, SIZE, s, 'rgba(180,140,80,0.4)', 320);
  g.fillStyle = '#b98f52';
  g.fillRect(toPx(0) - 2.2 * s, 0, 4.4 * s, SIZE);
  g.fillRect(0, toPx(0) - 2.2 * s, SIZE, 4.4 * s);
  g.fillStyle = 'rgba(150,110,60,0.35)';
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * SIZE, y = Math.random() * SIZE, r = (2 + Math.random() * 4) * s;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return finish(c);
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
