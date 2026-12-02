// VOID HARVEST — Gold Rush: boot, the game loop, the state machine, and
// every collision and scoring rule. The one rule: shoot a rock, scoop its
// gold, and follow the links — a finished constellation pays GOLD RUSH.
import { CFG } from './config.js';
import { Stage } from './stage.js';
import { Ship } from './ship.js';
import { RockField } from './rocks.js';
import { ShardField } from './shards.js';
import { BoltPool } from './bolts.js';
import { SparkField } from './sparks.js';
import { DroneSwarm } from './drones.js';
import { Director } from './director.js';
import { Hud } from './hud.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { applyStaging } from './staging.js';

const canvas = document.getElementById('game-canvas');
const stage = new Stage(canvas);
const ship = new Ship(stage.scene);
const rocks = new RockField(stage.scene);
const shards = new ShardField(stage.scene);
const bolts = new BoltPool(stage.scene);
const sparks = new SparkField(stage.scene);
const drones = new DroneSwarm(stage.scene);
const director = new Director(rocks, drones);
const hud = new Hud();
const input = new Input(canvas);
const sfx = new SoundBank();

const G = {
  state: 'title', // title | playing | paused | over
  score: 0,
  lives: CFG.lives,
  shields: 0,
  wave: 1,
  combo: 0,
  comboTimer: 0,
  comboMult: 1,
  maxCombo: 1,
  chain: { linkId: 0, count: 0, timer: 0 },
  bestChain: 0,
  magnetT: 0,
  overdriveT: 0,
  fireTimer: 0,
  waveTimer: 0,
  deathReason: '',
  overAt: 0, // performance.now() when the game-over panel appeared
  best: 0,
  rushFlash: 0,
};

try { G.best = parseInt(localStorage.getItem('voidHarvestBest') || '0', 10) || 0; } catch (e) { G.best = 0; }

function saveBest() {
  try { localStorage.setItem('voidHarvestBest', String(G.best)); } catch (e) { /* private mode */ }
}

function scoreMult() {
  return G.comboMult * (G.overdriveT > 0 ? 2 : 1);
}

function addScore(base, x, y, kind) {
  const pts = Math.round(base * scoreMult());
  G.score += pts;
  hud.setScore(G.score);
  if (x !== undefined) hud.popup(x, y, '+' + pts, kind, project);
  return pts;
}

// Screen projection for floating score popups.
function project(wx, wy) {
  const v = new THREE.Vector3(wx, wy, 0).project(stage.camera);
  if (v.z > 1) return null;
  return {
    x: (v.x + 1) / 2 * window.innerWidth,
    y: (-v.y + 1) / 2 * window.innerHeight,
  };
}

function resetRun() {
  rocks.clear();
  shards.clear();
  bolts.clear();
  sparks.clear();
  drones.clear();
  ship.reset();
  G.score = 0;
  G.lives = CFG.lives;
  G.shields = CFG.ship.startShields;
  G.wave = 1;
  G.combo = 0;
  G.comboTimer = 0;
  G.comboMult = 1;
  G.maxCombo = 1;
  G.chain = { linkId: 0, count: 0, timer: 0 };
  G.bestChain = 0;
  G.magnetT = 0;
  G.overdriveT = 0;
  G.fireTimer = 0;
  G.deathReason = '';
  ship.setShield(G.shields > 0);
  hud.setScore(0);
  hud.setWave(1);
  hud.setLives(G.lives);
  hud.setShields(G.shields, false);
  hud.setCombo(0, 1, 0);
  hud.setChain(0, 1, false);
  hud.setCells(0, 0);
}

function startGame() {
  sfx.ensure();
  resetRun();
  G.state = 'playing';
  hud.hideOverlay();
  director.startWave(1, ship.x, ship.y);
  // Spawn protection: the fresh belt cannot kill before the player reacts.
  ship.invuln = CFG.ship.spawnProtection;
  hud.banner('WAVE 1', 'Follow the gold links — finish a constellation', 2200);
  sfx.wave();
}

function gameOver(reason) {
  G.state = 'over';
  G.overAt = performance.now();
  // A Space key held down through the death must not restart the game:
  // only a fresh Space press (after a keyup) counts, and only once the
  // restart guard has elapsed. See the keydown/keyup handlers below.
  spaceUpSinceOver = false;
  G.deathReason = reason;
  const isBest = G.score > G.best;
  if (isBest) { G.best = G.score; saveBest(); }
  sfx.over();
  hud.showGameOver(G.score, G.wave, G.bestChain, G.maxCombo, G.best, isBest);
}

// Invulnerability after a hit: longer on waves 1-2 (2.8 s, the gentle
// early game), the plain CFG value (2.0 s) from wave 3 on, so the late
// game is exactly as hard as before.
function hitInvuln() {
  return CFG.ship.invulnTime * (G.wave <= 2 ? 1.4 : 1);
}

function loseLife(reason, x, y) {
  if (ship.invuln > 0) return;
  if (G.shields > 0) {
    G.shields--;
    ship.setShield(G.shields > 0);
    hud.setShields(G.shields, G.overdriveT > 0);
    ship.invuln = hitInvuln();
    sparks.burst(x, y, 26, 0x7fe7ff, 10);
    sparks.ring(x, y, 5, 0x7fe7ff);
    stage.addShake(0.5);
    sfx.hit();
    hud.popup(x, y, 'SHIELD DOWN', 'chain', project);
    return;
  }
  G.lives--;
  hud.setLives(G.lives);
  ship.invuln = hitInvuln();
  sparks.burst(x, y, 40, 0xff5c1f, 12);
  sparks.ring(x, y, 7, 0xff8a5c);
  stage.addShake(1.0);
  stage.burstFlash(x, y, 3);
  sfx.hit();
  G.combo = 0; G.comboTimer = 0; G.comboMult = 1;
  G.chain = { linkId: 0, count: 0, timer: 0 };
  hud.setCombo(0, 1, 0);
  hud.setChain(0, 1, false);
  if (G.lives <= 0) {
    sparks.burst(ship.x, ship.y, 90, 0xffc233, 14);
    sparks.ring(ship.x, ship.y, 12, 0xffc233);
    ship.group.visible = false;
    gameOver(reason);
  }
}

// A rock is destroyed: fracture it, score the kill, advance the chain,
// and pay GOLD RUSH when its constellation is finished.
function destroyRock(rock, byBolt) {
  const wasLarge = rock.large;
  const linkId = rock.linkId;
  const x = rock.x, y = rock.y;
  rocks.removeRock(rock);
  sfx.fracture();
  sparks.burst(x, y, wasLarge ? 34 : 22, 0xffb020, 11);
  sparks.ring(x, y, wasLarge ? 6 : 4, 0xffc233);
  stage.addShake(wasLarge ? 0.35 : 0.2);
  // Shards burst out of the fracture.
  shards.burst(x, y, wasLarge ? CFG.rock.shardsFromLarge : CFG.rock.shardsFromSmall, 1);
  if (wasLarge) {
    rocks.splitRock(rock, director.speedMul);
  }
  // Cell gamble: a rare power cell drops from a large rock.
  if (wasLarge && Math.random() < CFG.cell.dropChance) shards.dropCell(x, y);
  // Chain: same constellation inside the window keeps the chain alive.
  if (G.chain.linkId === linkId && G.chain.timer > 0) {
    G.chain.count++;
  } else {
    G.chain = { linkId, count: 1, timer: CFG.chain.window };
  }
  G.chain.timer = CFG.chain.window;
  const chainMult = Math.min(1 + (G.chain.count - 1) * CFG.chain.perLink, CFG.chain.cap);
  G.bestChain = Math.max(G.bestChain, G.chain.count);
  if (G.chain.count >= 2) sfx.chainLink();
  addScore(CFG.rockKill * chainMult, x, y, G.chain.count >= 2 ? 'chain' : '');
  hud.setChain(G.chain.count, chainMult, true);
  // Constellation finished: GOLD RUSH — bonus + a shower of shards.
  const link = rocks.links.get(linkId);
  if (!link) {
    const rush = CFG.chain.rushBonus * G.chain.count;
    addScore(rush, x, y, 'rush');
    shards.burst(x, y, 8, 1.6);
    sparks.burst(x, y, 60, 0xffe066, 13);
    sparks.ring(x, y, 11, 0xffe066);
    stage.burstFlash(x, y, 6);
    stage.addShake(0.6);
    sfx.rush();
    hud.banner('★ GOLD RUSH ★', '+' + Math.round(rush * scoreMult()) + ' — constellation cleared', 2000);
    hud.popup(x, y + 2, 'GOLD RUSH!', 'rush', project);
  }
}

function collectShards(dt) {
  const got = shards.update(dt, ship.x, ship.y, G.magnetT > 0);
  for (const s of got) {
    if (G.comboTimer > 0) G.combo++;
    else G.combo = 1;
    G.comboTimer = CFG.combo.window;
    G.comboMult = Math.min(1 + (G.combo - 1) * CFG.combo.perShard, CFG.combo.cap);
    G.maxCombo = Math.max(G.maxCombo, G.comboMult);
    // No popup per shard: a magnet vacuum would stack dozens on the ship.
    // The combo bar and the rising score already show the harvest.
    G.score += Math.round(CFG.shard.value * scoreMult());
    hud.setScore(G.score);
    sfx.shard();
    sparks.burst(s.x, s.y, 5, 0xffd75e, 5);
  }
  return got.length;
}

function updatePlaying(dt) {
  // Aim: mouse position in world space.
  const aim = stage.screenToWorld(input.mouseX || window.innerWidth / 2, input.mouseY || window.innerHeight / 2);
  ship.update(dt, input, aim.x, aim.y, CFG.ship, CFG.arena);

  // Fire.
  G.fireTimer -= dt;
  if (input.firing && G.fireTimer <= 0) {
    if (bolts.fire(ship.x, ship.y, ship.angle)) {
      G.fireTimer = CFG.ship.fireRate;
      sfx.shoot();
    }
  }
  bolts.update(dt);

  // Timers.
  if (G.comboTimer > 0) {
    G.comboTimer -= dt;
    if (G.comboTimer <= 0) { G.combo = 0; G.comboMult = 1; }
  }
  if (G.chain.timer > 0) {
    G.chain.timer -= dt;
    if (G.chain.timer <= 0) { G.chain = { linkId: 0, count: 0, timer: 0 }; }
  }
  if (G.magnetT > 0) G.magnetT -= dt;
  if (G.overdriveT > 0) G.overdriveT -= dt;
  hud.setCombo(G.combo, G.comboMult, Math.max(0, G.comboTimer / CFG.combo.window));
  hud.setChain(G.chain.count, Math.min(1 + (G.chain.count - 1) * CFG.chain.perLink, CFG.chain.cap), G.chain.timer > 0);
  hud.setCells(Math.max(0, G.magnetT), Math.max(0, G.overdriveT));

  rocks.update(dt, CFG.arena);
  director.update(dt, ship.x, ship.y);
  drones.update(dt, ship.x, ship.y, true);
  sparks.update(dt);
  collectShards(dt);
  // Cells drift; pick up on contact.
  for (const c of [...shards.cells]) {
    if (Math.hypot(c.x - ship.x, c.y - ship.y) < 2.2) {
      shards.cells = shards.cells.filter((x) => x !== c);
      stage.scene.remove(c.mesh);
      sfx.cell();
      if (c.kind === 'magnet') {
        G.magnetT = CFG.cell.magnetTime;
        hud.popup(ship.x, ship.y - 2, 'MAGNET 12s', 'chain', project);
      } else if (c.kind === 'overdrive') {
        G.overdriveT = CFG.cell.overdriveTime;
        if (G.shields > 0) { G.shields = 0; ship.setShield(false); }
        hud.setShields(0, true);
        hud.popup(ship.x, ship.y - 2, 'OVERDRIVE x2 — NO SHIELD', 'chain', project);
      } else {
        G.shields = Math.min(2, G.shields + 1);
        ship.setShield(true);
        hud.setShields(G.shields, G.overdriveT > 0);
        hud.popup(ship.x, ship.y - 2, 'SHIELD BANKED', 'chain', project);
      }
    }
  }

  // Bolts vs rocks and drones.
  for (const b of [...bolts.bolts]) {
    let spent = false;
    for (const r of [...rocks.rocks]) {
      const d = Math.hypot(b.x - r.x, b.y - r.y);
      if (d < r.radius + CFG.bolt.radius) {
        spent = true;
        bolts.bolts = bolts.bolts.filter((x) => x !== b);
        stage.scene.remove(b.mesh);
        r.hp--;
        sparks.burst(b.x, b.y, 8, 0xffd75e, 6);
        if (r.hp <= 0) destroyRock(r, true);
        else sfx.shard();
        break;
      }
    }
    if (spent) continue;
    for (const dr of [...drones.drones]) {
      if (Math.hypot(b.x - dr.x, b.y - dr.y) < CFG.drone.radius + CFG.bolt.radius) {
        bolts.bolts = bolts.bolts.filter((x) => x !== b);
        stage.scene.remove(b.mesh);
        drones.removeDrone(dr);
        sfx.droneDown();
        sparks.burst(dr.x, dr.y, 30, 0xff5c1f, 11);
        sparks.ring(dr.x, dr.y, 5, 0xff8a5c);
        shards.burst(dr.x, dr.y, 4, 1.2);
        addScore(100, dr.x, dr.y, '');
        break;
      }
    }
  }

  // Rocks vs ship.
  if (ship.invuln <= 0) {
    for (const r of [...rocks.rocks]) {
      if (Math.hypot(r.x - ship.x, r.y - ship.y) < r.radius + CFG.ship.radius * 0.8) {
        loseLife('CRUSHED BY A ROCK', ship.x, ship.y);
        // Knock the rock away so it cannot chain-hit during invulnerability.
        r.vx = (r.x - ship.x) * 1.5;
        r.vy = (r.y - ship.y) * 1.5;
        break;
      }
    }
  }
  // Drones vs ship.
  if (ship.invuln <= 0 && G.state === 'playing') {
    for (const dr of [...drones.drones]) {
      if (Math.hypot(dr.x - ship.x, dr.y - ship.y) < CFG.drone.radius + CFG.ship.radius) {
        loseLife('RAMMED BY A HUNTER DRONE', ship.x, ship.y);
        drones.removeDrone(dr);
        break;
      }
    }
  }
  // Enemy orbs vs ship.
  if (ship.invuln <= 0 && G.state === 'playing') {
    for (const o of [...drones.orbs]) {
      if (Math.hypot(o.x - ship.x, o.y - ship.y) < 0.32 + CFG.ship.radius * 0.8) {
        loseLife('BURNED BY A DRONE ORB', ship.x, ship.y);
        drones.orbs = drones.orbs.filter((x) => x !== o);
        stage.scene.remove(o.mesh);
        break;
      }
    }
  }

  // Wave clear: belt empty and no drones left to spawn.
  if (director.beltClear && drones.drones.length === 0) {
    G.wave++;
    const bonus = CFG.waveClear * (G.wave - 1);
    addScore(bonus, ship.x, ship.y + 2, 'rush');
    hud.setWave(G.wave);
    hud.banner('WAVE ' + G.wave, 'Wave bonus +' + Math.round(bonus * scoreMult()), 2000);
    sfx.wave();
    director.startWave(G.wave, ship.x, ship.y);
    // Spawn protection on every wave start, same as at run start.
    ship.invuln = CFG.ship.spawnProtection;
  }

  // Pause.
  if (input.wasPressed('KeyP')) {
    G.state = 'paused';
    hud.showPause();
  }
  if (input.wasPressed('KeyM')) sfx.toggleMute();
}

let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (G.state === 'playing') {
    updatePlaying(dt);
  } else if (G.state === 'title' || G.state === 'over') {
    // Ambient drift behind the overlays: rocks tumble, sparks fade.
    rocks.update(dt, CFG.arena);
    sparks.update(dt);
    shards.update(dt, ship.x, ship.y, false);
    drones.update(dt, ship.x, ship.y, false);
    if (G.state === 'title') {
      ship.group.rotation.z += dt * 0.4;
      ship.group.position.set(Math.sin(now / 1400) * 4, Math.cos(now / 1900) * 2.5, 0);
    }
  }

  stage.update(dt, ship.x, ship.y);
  stage.render();
  input.endFrame();
}

// Game-over restart guard: the panel must stay visible and readable for at
// least CFG.overRestartGuardMs, even while Space is held down. R / Enter /
// click may restart once the guard has elapsed; Space additionally needs a
// fresh press (a keyup since game over), so mashing Space through the death
// can never skip the panel unread. Title-screen start is unaffected.
let spaceUpSinceOver = true;
window.addEventListener('keydown', (e) => {
  if (G.state === 'title' && (e.code === 'Enter' || e.code === 'Space')) startGame();
  else if (G.state === 'over' && performance.now() - G.overAt >= CFG.overRestartGuardMs
    && (e.code === 'KeyR' || e.code === 'Enter' || (e.code === 'Space' && spaceUpSinceOver))) startGame();
  else if (G.state === 'paused' && e.code === 'KeyP') { G.state = 'playing'; hud.hideOverlay(); }
  else if (G.state === 'paused' && e.code === 'KeyR') startGame();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') spaceUpSinceOver = true;
});
window.addEventListener('mousedown', () => {
  if (G.state === 'title') startGame();
  else if (G.state === 'over' && performance.now() - G.overAt >= CFG.overRestartGuardMs) startGame();
  else if (G.state === 'playing') sfx.ensure();
});

// Expose a small debug/state handle for playtests and screenshots.
window.__voidHarvest = {
  get state() { return G.state; },
  get score() { return G.score; },
  get lives() { return G.lives; },
  get shields() { return G.shields; },
  get wave() { return G.wave; },
  get combo() { return G.combo; },
  get comboMult() { return G.comboMult; },
  get chainCount() { return G.chain.count; },
  get rocks() { return rocks.aliveCount; },
  get shards() { return shards.shards.length; },
  get drones() { return drones.drones.length; },
  get magnetT() { return G.magnetT; },
  get overdriveT() { return G.overdriveT; },
  get best() { return G.best; },
  start: startGame,
  // Debug handle for playtests: take one hit (respects shields/invuln).
  damage() { if (G.state === 'playing') loseLife('DEBUG HIT', ship.x, ship.y); },
  // Debug handle: force the ship's position (playtest steering).
  teleport(x, y) { ship.x = x; ship.y = y; ship.vx = 0; ship.vy = 0; },
};

// Boot: title screen over a live, drifting belt.
hud.setScore(0);
hud.setWave(1);
hud.setLives(G.lives);
hud.setShields(0, false);
hud.showTitle(G.best);
director.startWave(1, 0, 0);
applyStaging({ G, hud, director, rocks, shards, drones, ship, stage, startGame, gameOver, addScore });
requestAnimationFrame(loop);
