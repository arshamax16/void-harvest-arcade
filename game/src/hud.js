// VOID HARVEST — the HUD: score at the top, lives in a corner, the wave
// number, and the overlays for title, pause and game over. The HUD is DOM
// over the canvas so it stays razor sharp at any size, in the same neon
// art as the world behind it.
export class Hud {
  constructor() {
    this.scoreEl = document.getElementById('score');
    this.comboEl = document.getElementById('combo');
    this.comboBarEl = document.getElementById('combo-bar');
    this.shardsEl = document.getElementById('shards');
    this.livesEl = document.getElementById('lives');
    this.shieldsEl = document.getElementById('shields');
    this.waveEl = document.getElementById('wave');
    this.waveBarEl = document.getElementById('wave-bar');
    this.statusEl = document.getElementById('status');
    this.titleEl = document.getElementById('title-screen');
    this.pauseEl = document.getElementById('pause-screen');
    this.overEl = document.getElementById('gameover-screen');
    this.finalScoreEl = document.getElementById('final-score');
    this.finalWaveEl = document.getElementById('final-wave');
    this.bestScoreEl = document.getElementById('best-score');
    this.titleBestEl = document.getElementById('title-best');
    this.toastEl = document.getElementById('toast');
    this.hudEl = document.getElementById('hud');
    this.toastTimer = null;
  }

  setScore(score) {
    this.scoreEl.textContent = String(score).padStart(6, '0');
  }

  setCombo(mult, combo, frac) {
    if (combo >= 2) {
      this.comboEl.textContent = `COMBO ×${mult.toFixed(1)} — ${combo} CHAIN`;
      this.comboEl.classList.add('hot');
      this.comboBarEl.style.width = `${Math.round((frac || 0) * 100)}%`;
    } else {
      this.comboEl.textContent = '';
      this.comboEl.classList.remove('hot');
      this.comboBarEl.style.width = '0%';
    }
  }

  setShards(n) {
    this.shardsEl.textContent = String(n);
  }

  setLives(lives) {
    let html = '';
    for (let i = 0; i < lives; i++) html += '<span class="ship-icon">▲</span>';
    for (let i = lives; i < 3; i++) html += '<span class="ship-icon lost">▲</span>';
    this.livesEl.innerHTML = html;
  }

  setShields(shields) {
    let html = '';
    for (let i = 0; i < shields; i++) html += '<span class="shield-pip">⬢</span>';
    this.shieldsEl.innerHTML = html;
  }

  setWave(wave, progress) {
    this.waveEl.textContent = `WAVE ${wave}`;
    this.waveBarEl.style.width = `${Math.round(progress * 100)}%`;
  }

  setStatus(text, kind) {
    if (!text) {
      this.statusEl.textContent = '';
      this.statusEl.className = '';
      return;
    }
    this.statusEl.textContent = text;
    this.statusEl.className = kind || '';
  }

  toast(text) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toastEl.classList.remove('show'), 1400);
  }

  showTitle(best) {
    this.titleEl.classList.remove('hidden');
    this.pauseEl.classList.add('hidden');
    this.overEl.classList.add('hidden');
    this.hudEl.classList.add('hidden');
    this.titleBestEl.textContent = best > 0 ? `BEST ${String(best).padStart(6, '0')}` : 'FIRST FLIGHT — GOOD HUNTING';
  }

  showGame() {
    this.titleEl.classList.add('hidden');
    this.pauseEl.classList.add('hidden');
    this.overEl.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
  }

  showPause(on) {
    this.pauseEl.classList.toggle('hidden', !on);
  }

  showGameOver(score, wave, best) {
    this.overEl.classList.remove('hidden');
    this.finalScoreEl.textContent = String(score).padStart(6, '0');
    this.finalWaveEl.textContent = `REACHED WAVE ${wave}`;
    this.bestScoreEl.textContent = `BEST ${String(best).padStart(6, '0')}`;
  }
}
