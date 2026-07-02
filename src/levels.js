// 20-level campaign cycling six themes (city grid, park, farm, beach, winter,
// desert) with escalating size/density. Layout params drive the generators in
// world.js; `sky` tints the scene background (and therefore the hole's window).
// stars = seconds remaining at clear for 3★ / 2★.
const s3 = (t) => Math.round(t * 0.5);
const s2 = (t) => Math.round(t * 0.2);
const L = (id, name, def) => ({ id: String(id), name, stars: { three: s3(def.time), two: s2(def.time) }, ...def });

export const LEVELS = [
  L(1,  'City Blocks',  { ground: 24, time: 150, seed: 101, layout: 'grid', blocks: [-14, 0, 14], streets: [-7, 7], towerRatio: 0 }),
  L(2,  'Park Town',    { ground: 26, time: 165, seed: 202, layout: 'park' }),
  L(3,  'Green Acres',  { ground: 26, time: 165, seed: 303, layout: 'farm' }),
  L(4,  'Sunny Sands',  { ground: 26, time: 165, seed: 404, layout: 'beach', shoreline: 12, sky: 0x8fd4f2 }),
  L(5,  'Downtown',     { ground: 28, time: 170, seed: 505, layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.28 }),
  L(6,  'Snowfall',     { ground: 26, time: 170, seed: 606, layout: 'winter', sky: 0xdce9f2 }),
  L(7,  'Dusty Trail',  { ground: 26, time: 170, seed: 707, layout: 'desert', sky: 0xf2c078 }),
  L(8,  'Harvest Hills',{ ground: 30, time: 185, seed: 808, layout: 'farm' }),
  L(9,  'Boardwalk',    { ground: 30, time: 185, seed: 909, layout: 'beach', shoreline: 13, sky: 0x8fd4f2 }),
  L(10, 'Uptown',       { ground: 30, time: 180, seed: 1010, layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.5 }),
  L(11, 'Frostwood',    { ground: 30, time: 190, seed: 1111, layout: 'winter', sky: 0xdce9f2 }),
  L(12, 'High Noon',    { ground: 30, time: 190, seed: 1212, layout: 'desert', sky: 0xf2c078 }),
  L(13, 'Park Grande',  { ground: 32, time: 195, seed: 1313, layout: 'park' }),
  L(14, 'Metro',        { ground: 30, time: 180, seed: 1414, layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.65 }),
  L(15, 'Ranchlands',   { ground: 32, time: 200, seed: 1515, layout: 'farm' }),
  L(16, 'Riviera',      { ground: 32, time: 200, seed: 1616, layout: 'beach', shoreline: 14, sky: 0x8fd4f2 }),
  L(17, 'Winter Village', { ground: 32, time: 205, seed: 1717, layout: 'winter', sky: 0xdce9f2 }),
  L(18, 'Canyon Town',  { ground: 32, time: 205, seed: 1818, layout: 'desert', sky: 0xf2c078 }),
  L(19, 'Megalopolis',  { ground: 32, time: 195, seed: 1919, layout: 'grid', blocks: [-24, -8, 8, 24], streets: [-16, 0, 16], towerRatio: 0.75 }),
  L(20, 'Skyline',      { ground: 30, time: 185, seed: 2020, layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.85 }),
];
