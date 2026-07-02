import { LEVELS } from './levels.js';
import { SKINS, canBuy, SHAPES, canBuyShape, getSkin } from './skins.js';
import { getProfile } from './hole-shapes.js';
import { GOLD_PACKS } from './progression.js';

const hex = (c) => '#' + c.toString(16).padStart(6, '0');

// Draw a hole shape's silhouette (its polar profile) onto a canvas, coloured with
// the given skin — so the shop shows the actual pit, not an emoji stand-in.
// World mapping matches hole-view: x = cos(t)*r (right), z = -sin(t)*r (up screen).
function shapeCanvas(profileId, skin, px = 72) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  cv.width = px * dpr; cv.height = px * dpr;
  cv.style.width = cv.style.height = px + 'px';
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  const prof = getProfile(profileId), cx = px / 2, cy = px / 2;
  // fit the profile's max reach inside the canvas (leave room for the rim ring)
  const STEPS = 128; let maxR = 0;
  for (let k = 0; k < STEPS; k++) maxR = Math.max(maxR, prof((k / STEPS) * Math.PI * 2));
  const scale = (px / 2 - 4) / maxR;
  ctx.beginPath();
  for (let k = 0; k <= STEPS; k++) {
    const t = (k / STEPS) * Math.PI * 2, r = prof(t) * scale;
    const x = cx + Math.cos(t) * r, y = cy - Math.sin(t) * r;
    k === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = hex(skin.disc); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = hex(skin.rim); ctx.stroke();
  return cv;
}

export class Menu {
  constructor(root) { this.root = root; }
  _clear() { this.root.innerHTML = ''; }
  _screen() { const s = document.createElement('div'); s.className = 'screen'; this.root.appendChild(s); return s; }
  hide() { this._clear(); }

  // Level select doubles as the main menu (no separate title screen).
  showLevelSelect(save, onPlay, onShop, onToggle) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<h1>🕳️ The Hole</h1><p class="sub">★ ${save.gold}</p>`;
    // top action bar — always reachable without scrolling; icon-only toggles
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;width:100%;max-width:360px;margin:0 0 12px';
    const shop = document.createElement('button'); shop.className = 'menu-btn secondary';
    shop.style.cssText = 'flex:1;margin:0;max-width:none'; shop.textContent = 'Shop'; shop.onclick = onShop;
    const icon = (glyph, on) => { const b = document.createElement('button'); b.className = 'menu-btn secondary';
      b.style.cssText = 'flex:0 0 64px;margin:0;max-width:none;font-size:28px;padding:8px 0;line-height:1';
      b.textContent = glyph; b.onclick = on; return b; };
    row.appendChild(shop);
    row.appendChild(icon(save.settings.muted ? '🔇' : '🔊', () => onToggle('muted')));
    row.appendChild(icon(save.settings.haptics ? '📳' : '📴', () => onToggle('haptics')));
    s.appendChild(row);
    // pager: one level at a time with prev/next — scales to any number of levels
    const isUnlocked = (i) => i === 0 || (save.levels[LEVELS[i - 1].id]?.stars > 0);
    let furthest = 0;
    for (let i = 0; i < LEVELS.length; i++) if (isUnlocked(i)) furthest = i;
    if (this._lvlIdx == null || this._lvlIdx >= LEVELS.length) this._lvlIdx = furthest;

    const pager = document.createElement('div');
    pager.style.cssText = 'display:flex;align-items:stretch;gap:10px;width:100%;max-width:360px;margin:14px 0 0';
    const arrow = (label) => { const b = document.createElement('button'); b.className = 'menu-btn secondary';
      b.style.cssText = 'flex:0 0 56px;margin:0;max-width:none;font-size:22px;padding:0'; b.textContent = label; return b; };
    const prev = arrow('‹');
    const card = document.createElement('div'); card.className = 'lvl-card';
    card.style.cssText = 'flex:1;display:flex;flex-direction:column;justify-content:center;gap:6px;padding:26px 14px';
    const next = arrow('›');
    pager.appendChild(prev); pager.appendChild(card); pager.appendChild(next);
    s.appendChild(pager);

    const play = document.createElement('button'); play.className = 'menu-btn';
    play.style.marginTop = '14px';
    s.appendChild(play);

    const render = () => {
      const i = this._lvlIdx, l = LEVELS[i];
      const unlocked = isUnlocked(i);
      const stars = save.levels[l.id]?.stars || 0;
      card.innerHTML = `
        <div style="font-size:13px;color:#9fb0a6;font-weight:700">LEVEL ${i + 1} / ${LEVELS.length}</div>
        <div style="font-size:24px;font-weight:800">${l.name}</div>
        <div class="stars" style="font-size:22px">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</div>
        ${unlocked ? '' : `<div style="font-size:12px;color:#9fb0a6">Clear level ${i} to unlock</div>`}`;
      play.textContent = unlocked ? 'Play' : '🔒 Locked';
      play.disabled = !unlocked;
      play.onclick = unlocked ? () => onPlay(l) : null;
      prev.disabled = i === 0;
      next.disabled = i === LEVELS.length - 1;
    };
    prev.onclick = () => { if (this._lvlIdx > 0) { this._lvlIdx--; render(); } };
    next.onclick = () => { if (this._lvlIdx < LEVELS.length - 1) { this._lvlIdx++; render(); } };
    render();
  }

  showWin(data) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<div style="flex:1"></div><h1>Cleared!</h1>
      <div class="win-stars">${'★'.repeat(data.stars)}${'☆'.repeat(3 - data.stars)}</div>
      <div class="win-gold">+★ ${data.gold}</div>`;
    const next = document.createElement('button'); next.className = 'menu-btn'; next.textContent = data.hasNext ? 'Next Level' : 'Menu';
    next.onclick = data.hasNext ? data.onNext : data.onMenu; s.appendChild(next);
    const retry = document.createElement('button'); retry.className = 'menu-btn secondary'; retry.textContent = 'Retry';
    retry.onclick = data.onRetry; s.appendChild(retry);
    const menu = document.createElement('button'); menu.className = 'menu-btn secondary'; menu.textContent = 'Levels';
    menu.onclick = data.onMenu; s.appendChild(menu);
    const sp = document.createElement('div'); sp.style.flex = '1'; s.appendChild(sp);
  }

  showShop(save, onBuy, onEquip, onBuyShape, onEquipShape, onBuyPack, onClose) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<h1>Shop</h1><p class="sub">★ ${save.gold}</p>`;
    // back button at the top — no scrolling to leave the shop
    const back = document.createElement('button'); back.className = 'menu-btn secondary';
    back.style.cssText = 'width:100%;max-width:360px;margin:0 0 4px';
    back.textContent = '← Back';
    back.onclick = onClose; s.appendChild(back);

    const section = (label) => { const p = document.createElement('p'); p.className = 'sub';
      p.style.margin = '10px 0 6px'; p.textContent = label; s.appendChild(p); };
    // one-item pager: shows the current selection with prev/next arrows
    const pager = () => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:stretch;gap:10px;width:100%;max-width:360px';
      const arrow = (t) => { const b = document.createElement('button'); b.className = 'menu-btn secondary';
        b.style.cssText = 'flex:0 0 48px;margin:0;max-width:none;font-size:20px;padding:0'; b.textContent = t; return b; };
      const prev = arrow('‹'), next = arrow('›');
      const card = document.createElement('div'); card.className = 'shop-item';
      card.style.cssText = 'flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:12px';
      row.appendChild(prev); row.appendChild(card); row.appendChild(next);
      s.appendChild(row);
      return { prev, next, card };
    };
    const wire = (p, items, getIdx, setIdx, renderCard) => {
      const render = () => {
        const i = Math.min(Math.max(getIdx(), 0), items.length - 1); setIdx(i);
        renderCard(p.card, items[i], i);
        p.prev.disabled = i === 0; p.next.disabled = i === items.length - 1;
      };
      p.prev.onclick = () => { setIdx(getIdx() - 1); render(); };
      p.next.onclick = () => { setIdx(getIdx() + 1); render(); };
      render();
    };
    const actionBtn = (owned, equipped, price, affordable, onBuyIt, onEquipIt) => {
      const btn = document.createElement('button'); btn.className = 'menu-btn';
      btn.style.margin = '4px 0 0';
      if (equipped) { btn.textContent = 'Equipped'; btn.disabled = true; }
      else if (owned) { btn.textContent = 'Equip'; btn.onclick = onEquipIt; }
      else { btn.textContent = '★ ' + price; btn.disabled = !affordable; btn.onclick = onBuyIt; }
      return btn;
    };

    // skins — defaults to the equipped one
    if (this._skinIdx == null) this._skinIdx = Math.max(0, SKINS.findIndex(k => k.id === save.skins.equipped));
    section('Skins');
    wire(pager(), SKINS, () => this._skinIdx, (i) => { this._skinIdx = i; }, (card, skin, i) => {
      card.innerHTML = `<div style="font-size:11px;color:#9fb0a6;font-weight:700">${i + 1} / ${SKINS.length}</div>
        <div class="shop-swatch" style="background:#${skin.disc.toString(16).padStart(6, '0')};
          box-shadow:0 0 0 3px #${skin.rim.toString(16).padStart(6, '0')} inset"></div>
        <div style="font-weight:700">${skin.name}</div>`;
      card.appendChild(actionBtn(save.skins.owned.includes(skin.id), save.skins.equipped === skin.id,
        skin.price, canBuy(save, skin.id), () => onBuy(skin.id), () => onEquip(skin.id)));
    });

    // hole shapes — defaults to the equipped one
    if (this._shapeIdx == null) this._shapeIdx = Math.max(0, SHAPES.findIndex(k => k.id === save.shapes.equipped));
    section('Hole Shapes');
    const equippedSkin = getSkin(save.skins.equipped);
    wire(pager(), SHAPES, () => this._shapeIdx, (i) => { this._shapeIdx = i; }, (card, sh, i) => {
      card.innerHTML = `<div style="font-size:11px;color:#9fb0a6;font-weight:700">${i + 1} / ${SHAPES.length}</div>`;
      card.appendChild(shapeCanvas(sh.id, equippedSkin));
      const name = document.createElement('div'); name.style.fontWeight = '700'; name.textContent = sh.name;
      card.appendChild(name);
      card.appendChild(actionBtn(save.shapes.owned.includes(sh.id), save.shapes.equipped === sh.id,
        sh.price, canBuyShape(save, sh.id), () => onBuyShape(sh.id), () => onEquipShape(sh.id)));
    });

    const sec = document.createElement('p'); sec.className = 'sub'; sec.textContent = 'Get Gold';
    s.appendChild(sec);
    const packs = document.createElement('div'); packs.className = 'shop-grid';
    for (const p of GOLD_PACKS) {
      const item = document.createElement('div'); item.className = 'shop-item';
      item.innerHTML = `<div style="font-size:22px">★ ${p.gold}</div>`;
      const btn = document.createElement('button'); btn.className = 'menu-btn';
      btn.innerHTML = `<span class="nbuck-coin">N</span>${p.nbucks}`;
      btn.onclick = () => onBuyPack(p.id);
      item.appendChild(btn); packs.appendChild(item);
    }
    s.appendChild(packs);
  }
}
