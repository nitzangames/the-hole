export const GOLD_PACKS = [
  { id: 'small',  gold: 100,  nbucks: 5  },
  { id: 'medium', gold: 450,  nbucks: 15 },
  { id: 'large',  gold: 1600, nbucks: 40 },
];

export const GOLD_PER_STAR = 20;
export const FIRST_CLEAR_BONUS = 40;

export function starsForTime(timeLeft, def) {
  if (timeLeft >= def.stars.three) return 3;
  if (timeLeft >= def.stars.two) return 2;
  return 1;
}

export function goldForLevel(stars, firstClear) {
  return stars * GOLD_PER_STAR + (firstClear ? FIRST_CLEAR_BONUS : 0);
}

export function mergeStars(save, levelId, stars) {
  const prev = save.levels[levelId]?.stars || 0;
  return { ...save, levels: { ...save.levels, [levelId]: { stars: Math.max(prev, stars) } } };
}
