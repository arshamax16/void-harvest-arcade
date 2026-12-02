// HUD and overlays: score top centre, hull pips top left, wave top right,
// the combo bar, chain readout, banners, floating score popups, and the
// title / pause / game-over panels.
export class Hud {
  constructor() {
    this.scoreEl = document.getElementById('score');
    this.pipsEl = document.getElementById('lives-pips');
    this.shieldsEl = document.getElementById('shields');
    this.waveEl = document.getElementById('wave');
    this.comboRow = document.getElementById('combo-row');
    this.comboFill = document.getElementById('combo-fill');
    this.chainEl = document.getElementById('chain');
    this.cellsEl = document.getElementById('cells');
    this.bannerEl = document.getElementById('banner');
    this.overlayEl = document.getElementById('overlay');
    this.popupsEl = document.getElementById('popups');
    this._bannerTimer = null;
  }

  setScore(v) { this.scoreEl.textContent = String(Math.floor(v)); }
  setWave(n) { this.waveEl.textContent = String(n); }

  setLives(n) {
    let pips = '';
    for (let i = 0; i < 3; i++) pips += i < n ? '▲' : '<span style="opacity:0.25">▲</span>';
    this.pipsEl.innerHTML = pips;
  }

  setShields(n, overdrive) {
    this.shieldsEl.textContent = overdrive ? 'OVERDRIVE — NO SHIELD' : (n > 0 ? '◆ SHIELD x' + n : '');
  }

  setCombo(combo, mult, frac) {
    if (combo >= 2) {
      this.comboRow.textContent = 'COMBO x' + mult.toFixed(1) + '  ·  ' + combo + ' shards';
      this.comboFill.style.width = Math.round(frac * 100) + '%';
    } else {
      this.comboRow.textContent = '';
      this.comboFill.style.width = '0%';
    }
  }

  setChain(count, mult, active) {
    this.chainEl.textContent = active && count >= 2 ? '⛓ CHAIN x' + mult.toFixed(1) + '  (' + count + ' links)' : '';
  }

  setCells(magnetT, overdriveT) {
    const parts = [];
    if (magnetT > 0) parts.push('🧲 MAGNET ' + Math.ceil(magnetT) + 's');
    if (overdriveT > 0) parts.push('⚡ OVERDRIVE ' + Math.ceil(overdriveT) + 's');
    this.cellsEl.textContent = parts.join('   ');
  }

  banner(main, sub, ms) {
    this.bannerEl.innerHTML = main + (sub ? '<span class="sub">' + sub + '</span>' : '');
    this.bannerEl.style.opacity = '1';
    if (this._bannerTimer) clearTimeout(this._bannerTimer);
    this._bannerTimer = setTimeout(() => { this.bannerEl.style.opacity = '0'; }, ms || 1800);
  }

  hideBanner() {
    if (this._bannerTimer) clearTimeout(this._bannerTimer);
    this.bannerEl.style.opacity = '0';
  }

  popup(worldX, worldY, text, kind, project) {
    const p = project(worldX, worldY);
    if (!p) return;
    const el = document.createElement('div');
    el.className = 'pop' + (kind ? ' ' + kind : '');
    el.textContent = text;
    el.style.left = p.x + 'px';
    el.style.top = p.y + 'px';
    this.popupsEl.appendChild(el);
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      if (t > 0.9) { el.remove(); return; }
      el.style.top = (p.y - t * 46) + 'px';
      el.style.opacity = String(1 - t / 0.9);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  showTitle(best) {
    this.overlayEl.innerHTML =
      '<div class="panel">' +
      '<h1>VOID HARVEST</h1>' +
      '<h2>GOLD RUSH</h2>' +
      '<div class="tag">The belt is alive. Blast the veined rocks, follow the gold links,<br>' +
      'finish a whole constellation for a <b>GOLD RUSH</b> — and scoop every shard<br>' +
      'before the chain goes cold.</div>' +
      (best > 0 ? '<div class="big">BEST ' + best + '</div>' : '') +
      '<div class="cta">CLICK OR PRESS ENTER TO LAUNCH</div>' +
      '<div class="keys">WASD / ARROWS — fly &nbsp;·&nbsp; MOUSE — aim &nbsp;·&nbsp; CLICK / SPACE — fire<br>' +
      'Chain linked rocks for x5 · Dodge the rocks, chase the gold · P pause · M mute</div>' +
      '</div>';
  }

  showPause() {
    this.overlayEl.innerHTML =
      '<div class="panel"><h1 style="font-size:40px">PAUSED</h1>' +
      '<div class="cta">PRESS P TO FLY AGAIN</div></div>';
  }

  showGameOver(score, wave, bestChain, maxCombo, best, isBest) {
    this.overlayEl.innerHTML =
      '<div class="panel">' +
      '<h1 style="font-size:44px">GAME OVER</h1>' +
      '<div class="dead">THE BELT CLAIMS ANOTHER HARVESTER</div>' +
      '<div class="big">FINAL SCORE &nbsp;' + score + '</div>' +
      '<div class="tag">Wave reached: <b>' + wave + '</b> &nbsp;·&nbsp; Best chain: <b>' + bestChain + ' links</b> &nbsp;·&nbsp; Max combo: <b>x' + maxCombo.toFixed(1) + '</b><br>' +
      (isBest ? '★ NEW BEST SCORE ★<br>' : '') +
      'Best score: <b>' + best + '</b></div>' +
      '<div class="cta">PRESS R OR CLICK TO FLY AGAIN</div>' +
      '</div>';
  }

  hideOverlay() {
    this.overlayEl.innerHTML = '';
  }
}
