// `disc` is the pit's void color (the walls gradient is derived from it); `rim` is
// the surface ring that frames the opening.
export const SKINS = [
  { id: 'classic', name: 'Sky',    price: 0,   disc: 0x4aa3e8, rim: 0x10283f },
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
