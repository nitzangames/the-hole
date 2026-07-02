import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SKINS, getSkin, canBuy, buy, equip } from '../src/skins.js';
import { defaultSave } from '../src/save.js';

test('classic skin is free and owned by default', () => {
  const c = getSkin('classic'); assert.equal(c.price, 0);
  assert.ok(defaultSave().skins.owned.includes('classic'));
});

test('canBuy requires enough gold and not already owned', () => {
  const paid = SKINS.find(s => s.price > 0);
  let s = defaultSave();
  assert.equal(canBuy(s, paid.id), false);     // no gold
  s.gold = paid.price;
  assert.equal(canBuy(s, paid.id), true);
  assert.equal(canBuy(s, 'classic'), false);   // already owned
});

test('buy deducts gold and adds ownership; equip switches equipped', () => {
  const paid = SKINS.find(s => s.price > 0);
  let s = defaultSave(); s.gold = paid.price + 5;
  s = buy(s, paid.id);
  assert.equal(s.gold, 5);
  assert.ok(s.skins.owned.includes(paid.id));
  s = equip(s, paid.id);
  assert.equal(s.skins.equipped, paid.id);
});

test('buy throws when unaffordable; equip throws when unowned', () => {
  const paid = SKINS.find(s => s.price > 0);
  const s = defaultSave();
  assert.throws(() => buy(s, paid.id));
  assert.throws(() => equip(s, paid.id));
});

test('shapes: classic owned by default; buy deducts gold; equip switches', async () => {
  const { SHAPES, canBuyShape, buyShape, equipShape } = await import('../src/skins.js');
  const { defaultSave } = await import('../src/save.js');
  let s = defaultSave();
  assert.ok(s.shapes.owned.includes('classic'));
  const paid = SHAPES.find(x => x.price > 0);
  assert.equal(canBuyShape(s, paid.id), false);
  s.gold = paid.price + 10;
  s = buyShape(s, paid.id);
  assert.equal(s.gold, 10);
  s = equipShape(s, paid.id);
  assert.equal(s.shapes.equipped, paid.id);
  assert.throws(() => equipShape(defaultSave(), paid.id));
});
