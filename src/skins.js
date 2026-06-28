export const SKINS = [
  { id: 'classic', name: 'Classic Void', price: 0,   disc: 0x05060a, rim: 0x161922 },
  { id: 'lava',    name: 'Lava',         price: 120, disc: 0x1a0500, rim: 0xff5a1e },
  { id: 'galaxy',  name: 'Galaxy',       price: 200, disc: 0x0a0420, rim: 0x8b5cf6 },
  { id: 'neon',    name: 'Neon',         price: 320, disc: 0x001012, rim: 0x18f0c8 },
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
