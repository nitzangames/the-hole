export class Hud {
  constructor(root) {
    root.innerHTML = `
      <div class="hud-row hud-top">
        <div class="hud-pill" id="hud-timer">0:00</div>
        <div class="hud-pill hud-gold" id="hud-gold">★ 0</div>
        <button class="hud-btn" id="hud-pause">⏸</button>
      </div>
      <div class="hud-progress"><i id="hud-bar"></i></div>`;
    this.timer = root.querySelector('#hud-timer');
    this.gold = root.querySelector('#hud-gold');
    this.bar = root.querySelector('#hud-bar');
    root.querySelector('#hud-pause').addEventListener('click', () => this._pause && this._pause());
  }
  setTimer(sec) {
    const s = Math.max(0, Math.ceil(sec));
    this.timer.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  setPct(p) { this.bar.style.width = Math.round(p * 100) + '%'; }
  setGold(n) { this.gold.textContent = '★ ' + n; }
  onPause(cb) { this._pause = cb; }
}
