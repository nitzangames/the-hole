import { LEVELS } from './levels.js';
import { SKINS, canBuy, SHAPES, canBuyShape } from './skins.js';
import { GOLD_PACKS } from './progression.js';

export class Menu {
  constructor(root) { this.root = root; }
  _clear() { this.root.innerHTML = ''; }
  _screen() { const s = document.createElement('div'); s.className = 'screen'; this.root.appendChild(s); return s; }
  hide() { this._clear(); }

  showTitle(onPlay) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<div style="flex:1"></div><div style="font-size:64px">🕳️</div>
      <h1>The Hole</h1><p class="sub">Swallow the whole town</p>`;
    const b = document.createElement('button'); b.className = 'menu-btn'; b.textContent = 'Play';
    b.onclick = onPlay; s.appendChild(b);
    const sp = document.createElement('div'); sp.style.flex = '1'; s.appendChild(sp);
  }

  showLevelSelect(save, onPlay, onShop, onToggle) {
    this._clear(); const s = this._screen();
    s.innerHTML = `<h1>Levels</h1><p class="sub">★ ${save.gold}</p>`;
    const grid = document.createElement('div'); grid.className = 'lvl-grid';
    LEVELS.forEach((l, i) => {
      const unlocked = i === 0 || (save.levels[LEVELS[i - 1].id]?.stars > 0);
      const stars = save.levels[l.id]?.stars || 0;
      const card = document.createElement('div'); card.className = 'lvl-card';
      card.innerHTML = `<div style="font-weight:800">${i + 1}</div><div>${l.name}</div>
        <div class="stars">${unlocked ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '🔒'}</div>`;
      if (unlocked) card.onclick = () => onPlay(l); else card.style.opacity = .5;
      grid.appendChild(card);
    });
    s.appendChild(grid);
    const shop = document.createElement('button'); shop.className = 'menu-btn secondary'; shop.textContent = 'Shop';
    shop.onclick = onShop; s.appendChild(shop);
    const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:10px;margin-top:8px';
    const mk = (label, on) => { const b = document.createElement('button'); b.className = 'menu-btn secondary';
      b.style.maxWidth = '160px'; b.textContent = label; b.onclick = on; return b; };
    row.appendChild(mk(save.settings.muted ? '🔇 Muted' : '🔊 Sound', () => onToggle('muted')));
    row.appendChild(mk(save.settings.haptics ? '📳 Haptics' : '📴 Haptics', () => onToggle('haptics')));
    s.appendChild(row);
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
    const grid = document.createElement('div'); grid.className = 'shop-grid';
    for (const skin of SKINS) {
      const owned = save.skins.owned.includes(skin.id);
      const equipped = save.skins.equipped === skin.id;
      const item = document.createElement('div'); item.className = 'shop-item';
      item.innerHTML = `<div class="shop-swatch" style="background:#${skin.disc.toString(16).padStart(6,'0')};
        box-shadow:0 0 0 3px #${skin.rim.toString(16).padStart(6,'0')} inset"></div>
        <div style="font-weight:700">${skin.name}</div>`;
      const btn = document.createElement('button'); btn.className = 'menu-btn';
      if (equipped) { btn.textContent = 'Equipped'; btn.disabled = true; }
      else if (owned) { btn.textContent = 'Equip'; btn.onclick = () => onEquip(skin.id); }
      else { btn.textContent = '★ ' + skin.price; btn.disabled = !canBuy(save, skin.id); btn.onclick = () => onBuy(skin.id); }
      item.appendChild(btn); grid.appendChild(item);
    }
    s.appendChild(grid);
    const shapeSec = document.createElement('p'); shapeSec.className = 'sub'; shapeSec.textContent = 'Hole Shapes';
    s.appendChild(shapeSec);
    const shapeGrid = document.createElement('div'); shapeGrid.className = 'shop-grid';
    for (const sh of SHAPES) {
      const owned = save.shapes.owned.includes(sh.id);
      const equipped = save.shapes.equipped === sh.id;
      const item = document.createElement('div'); item.className = 'shop-item';
      item.innerHTML = `<div style="font-size:40px;line-height:54px">${sh.icon}</div>
        <div style="font-weight:700">${sh.name}</div>`;
      const btn = document.createElement('button'); btn.className = 'menu-btn';
      if (equipped) { btn.textContent = 'Equipped'; btn.disabled = true; }
      else if (owned) { btn.textContent = 'Equip'; btn.onclick = () => onEquipShape(sh.id); }
      else { btn.textContent = '★ ' + sh.price; btn.disabled = !canBuyShape(save, sh.id); btn.onclick = () => onBuyShape(sh.id); }
      item.appendChild(btn); shapeGrid.appendChild(item);
    }
    s.appendChild(shapeGrid);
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
    const close = document.createElement('button'); close.className = 'menu-btn secondary'; close.textContent = 'Back';
    close.onclick = onClose; s.appendChild(close);
  }
}
