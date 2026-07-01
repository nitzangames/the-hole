// 5 escalating levels. Level 2 is a park town; the rest are grid cities whose
// theme comes from size + tower density: suburb → downtown → uptown → skyline.
export const LEVELS = [
  { id: '1', name: 'City Blocks', ground: 24, time: 150, seed: 101,
    layout: 'grid', blocks: [-14, 0, 14], streets: [-7, 7], towerRatio: 0,
    stars: { three: 75, two: 30 } },

  { id: '2', name: 'Park Town', ground: 26, time: 165, seed: 202, layout: 'park',
    stars: { three: 80, two: 32 } },

  { id: '3', name: 'Downtown', ground: 28, time: 165, seed: 303,
    layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.28,
    stars: { three: 80, two: 34 } },

  { id: '4', name: 'Uptown', ground: 30, time: 175, seed: 404,
    layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.5,
    stars: { three: 85, two: 36 } },

  { id: '5', name: 'Skyline', ground: 28, time: 175, seed: 505,
    layout: 'grid', blocks: [-21, -7, 7, 21], streets: [-14, 0, 14], towerRatio: 0.82,
    stars: { three: 85, two: 36 } },
];
