// Screenshot staging (?shot=...): puts the game into an honest, reachable
// state for the entry's own screenshots — no DOM edits, the real game in a
// real state. ?shot=title | play | over, with wave/score/lives/combo/chain
// and cell flags. The play state spawns a busy belt, lights a chain, and
// bursts a GOLD RUSH shower so the cover shows the hook.
export function applyStaging(ctx) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return;
  const num = (k, d) => {
    const v = parseInt(params.get(k) || '', 10);
    return Number.isFinite(v) ? v : d;
  };
  const { G, hud, director, rocks, shards, drones, ship, stage, startGame, gameOver } = ctx;

  if (shot === 'title') {
    return; // title screen is the boot state already
  }

  if (shot === 'over') {
    G.score = num('score', 9840);
    G.wave = num('wave', 6);
    G.bestChain = num('chain', 5);
    G.maxCombo = 3.2;
    G.lives = 0;
    hud.setScore(G.score);
    hud.setWave(G.wave);
    hud.setLives(0);
    // A few drifting rocks and shards behind the game-over panel.
    gameOver('CRUSHED BY A ROCK');
    return;
  }

  if (shot === 'play') {
    startGame();
    G.score = num('score', 8420);
    G.wave = num('wave', 6);
    G.lives = num('lives', 3);
    G.shields = num('shields', 1);
    G.combo = num('combo', 17);
    G.comboTimer = 2.2;
    G.comboMult = Math.min(1 + (G.combo - 1) * 0.1, 5);
    if (params.get('magnet') === '1') G.magnetT = 9;
    if (params.get('overdrive') === '1') G.overdriveT = 7;
    hud.setScore(G.score);
    hud.setWave(G.wave);
    hud.setLives(G.lives);
    hud.setShields(G.shields, G.overdriveT > 0);
    ship.setShield(G.shields > 0);
    // Rebuild a busy wave-6 belt around the ship and light the chain.
    rocks.clear();
    shards.clear();
    drones.clear();
    director.startWave(G.wave, ship.x, ship.y);
    // A live chain: pretend the first constellation already has links.
    const firstLink = rocks.links.keys().next().value;
    if (firstLink !== undefined) {
      G.chain = { linkId: firstLink, count: num('chain', 3), timer: 3.5 };
      G.bestChain = Math.max(G.bestChain, G.chain.count);
    }
    // Gold shower near the ship so the hook reads at a glance.
    shards.burst(ship.x + 5, ship.y + 3, 14, 1.4);
    shards.burst(ship.x - 6, ship.y - 2, 10, 1.2);
    if (num('drones', 0) > 0) {
      drones.spawn(ship.x + 10, ship.y - 6);
      drones.spawn(ship.x - 11, ship.y + 5);
    }
    // A fresh fracture burst right in frame for the cover.
    const near = rocks.rocks[0];
    if (near) {
      stage.burstFlash(near.x, near.y, 4);
    }
    // No stale WAVE 1 banner over the staged wave.
    hud.hideBanner();
    return;
  }
}
