// `disc` is the pit's void color (the walls gradient is derived from it); `rim` is
// the surface ring that frames the opening.
export const SKINS = [
  { id: 'classic', name: 'Sky',    price: 0,   disc: 0x9ad6ff, rim: 0x10283f },
  { id: 'lava',    name: 'Lava',   price: 120, disc: 0xff6a26, rim: 0x3a1000 },
  { id: 'galaxy',  name: 'Galaxy', price: 200, disc: 0x7d44d6, rim: 0x1d0c3a },
  { id: 'neon',    name: 'Neon',   price: 320, disc: 0x1ed9c2, rim: 0x033c35 },
];

export function getSkin(id) { return SKINS.find(s => s.id === id) || SKINS[0]; }

export function canBuy(save, id) {
  const s = getSkin(id);
  return !save.skins.owned.includes(id) && save.gold >= s.price;
}

export function buy(save, id) {
  if (!canBuy(save, id)) throw new Error('cannot buy ' + id);
  const s = getSkin(id);
  return { ...save, gold: save.gold - s.price, skins: { ...save.skins, owned: [...save.skins.owned, id] } };
}

export function equip(save, id) {
  if (!save.skins.owned.includes(id)) throw new Error('not owned ' + id);
  return { ...save, skins: { ...save.skins, equipped: id } };
}

// Unlockable hole SHAPES (silhouettes; profiles live in hole-shapes.js).
// Cosmetic-plus: the capture region follows the visible outline, but the base
// radius/size gate is unchanged — no shape is stronger than another.
export const SHAPES = [
  { id: 'classic',  name: 'Round',    price: 0,    icon: '⚫' },
  { id: 'cat',      name: 'Cat',      price: 150,  icon: '🐱' },
  { id: 'heart',    name: 'Heart',    price: 200,  icon: '❤️' },
  { id: 'star',     name: 'Star',     price: 250,  icon: '⭐' },
  { id: 'clover',   name: 'Clover',   price: 300,  icon: '🍀' },
  { id: 'drop',     name: 'Drop',     price: 350,  icon: '💧' },
  { id: 'flower',   name: 'Flower',   price: 400,  icon: '🌸' },
  { id: 'triangle', name: 'Triangle', price: 450,  icon: '🔺' },
  { id: 'square',   name: 'Square',   price: 500,  icon: '🟦' },
  { id: 'hexagon',  name: 'Hexagon',  price: 550,  icon: '⬡' },
  { id: 'gear',     name: 'Gear',     price: 600,  icon: '⚙️' },
  { id: 'sun',      name: 'Sun',      price: 700,  icon: '☀️' },
  { id: 'crown',    name: 'Crown',    price: 800,  icon: '👑' },
  { id: 'bunny',    name: 'Bunny',    price: 900,  icon: '🐰' },
  { id: 'bear',     name: 'Bear',     price: 1000, icon: '🐻' },
];

export function getShape(id) { return SHAPES.find(s => s.id === id) || SHAPES[0]; }

export function canBuyShape(save, id) {
  const s = getShape(id);
  return !save.shapes.owned.includes(id) && save.gold >= s.price;
}

export function buyShape(save, id) {
  if (!canBuyShape(save, id)) throw new Error('cannot buy shape ' + id);
  const s = getShape(id);
  return { ...save, gold: save.gold - s.price, shapes: { ...save.shapes, owned: [...save.shapes.owned, id] } };
}

export function equipShape(save, id) {
  if (!save.shapes.owned.includes(id)) throw new Error('shape not owned ' + id);
  return { ...save, shapes: { ...save.shapes, equipped: id } };
}
