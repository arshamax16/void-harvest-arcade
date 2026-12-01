// VOID HARVEST — the game itself: boot, the loop, the state machine and
// every rule that turns flying rocks into a score. One screen, one rule
// learned in ten seconds: shoot rocks, eat the shards, do not get hit.
import { CONFIG } from './config.js';
import { SoundBank } from './audio.js';
import { InputTracker } from './input.js';
import { World } from './world.js';
import { Ship } from './ship.js';
import { AsteroidField } from './asteroids.js';
import { DroneSquad } from './drones.js';
import { BulletPool } from './bullets.js';
import { PickupField, CELL_KIND } from './shards.js';
import { ParticleSystem } from './particles.js';
import { WaveDirector } from './waves.js';
import { Hud } from './hud.js';
import { readStaging } from './staging.js';

const BEST_KEY = 'void-harvest-best';

class Game {
  constructor() {
    this.canvas = document.getElementById('game');
    this.crosshair = document.getElementById('crosshair');
    this.floatLayer = document.getElementById('float-layer');
    this.world = new World(this.canvas);
    this.ship = new Ship(this.world.scene);
    this.rocks = new AsteroidField(this.world.scene);
    this.drones = new DroneSquad(this.world.scene);
    this.bullets = new BulletPool(this.world.scene);
    this.pickups = new PickupField(this.world.scene);
    this.particles = new ParticleSystem(this.world.scene);
    this.waves = new WaveDirector();
    this.hud = new Hud();
    this.audio = new SoundBank();
    this.input = new InputTracker(this.canvas);

    this.state = 'title';
    this.time = 0;
    this.score = 0;
    this.shardCount = 0;
    this.best = this.loadBest();
    this.lives = CONFIG.startLives;
    this.shields = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.fireTimer = 0;
    this.overdriveUntil = 0;
    this.magnetUntil = 0;
    this.worldSpeed = 14;
    this.aimPoint = new THREE.Vector3(0, 0, -40);
    this.raycaster = new THREE.Raycaster();
    this.staging = readStaging();
    this.lastHudScore = -1;

    this.input.onKey('Enter', () => this.confirm());
    this.input.onKey('KeyR', () => { if (this.state === 'over') this.start(); });
    this.input.onKey('KeyP', () => this.togglePause());
    this.input.onKey('Escape', () => this.togglePause());
    this.input.onKey('KeyM', () => {
      const muted = this.audio.toggleMute();
      this.hud.toast(muted ? 'SOUND OFF' : 'SOUND ON');
    });
    this.canvas.addEventListener('mousedown', () => this.audio.ensure());
    window.addEventListener('keydown', () => this.audio.ensure(), { once: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === 'playing') this.togglePause(true);
    });

    this.hud.showTitle(this.best);
    this.applyStaging();
    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem(BEST_KEY, String(this.best));
    } catch {
      // Best score is a nicety; the game plays on without storage.
    }
  }

  confirm() {
    this.audio.ensure();
    if (this.state === 'title' || this.state === 'over') this.start();
  }

  togglePause(force) {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.hud.showPause(true);
    } else if (this.state === 'paused' && force !== true) {
      this.state = 'playing';
      this.hud.showPause(false);
    }
  }

  start() {
    this.audio.ensure();
    this.audio.click();
    this.score = 0;
    this.shardCount = 0;
    this.lives = CONFIG.startLives;
    this.shields = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.fireTimer = 0;
    this.overdriveUntil = 0;
    this.magnetUntil = 0;
    this.waves.reset();
    this.rocks.clear();
    this.drones.clear();
    this.bullets.clear();
    this.pickups.clear();
    this.ship.reset();
    this.ship.grantInvulnerability(1.5, this.time);
    this.state = 'playing';
    this.hud.showGame();
    this.syncHud(true);
    this.hud.toast('WAVE 1 — HARVEST THE BELT');
  }

  endGame() {
    this.state = 'over';
    this.ship.hide();
    this.audio.gameOver();
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.syncHud(true);
    this.hud.showGameOver(this.score, this.waves.wave, this.best);
  }

  multiplier() {
    let m = Math.min(CONFIG.comboMaxMult, 1 + this.combo * CONFIG.comboStep);
    if (this.time < this.overdriveUntil) m *= CONFIG.overdriveMult;
    return m;
  }

  // Award points for one scoring event: combo climbs, the multiplier
  // applies, the HUD updates. x/y/z place the floating "+N" text.
  award(base, x, y, z, silent) {
    const pts = Math.max(1, Math.round(base * this.multiplier()));
    this.score += pts;
    this.combo++;
    this.comboTimer = CONFIG.comboWindowSeconds;
    if (!silent) this.floatText(`+${pts}`, x, y);
    this.syncHud();
    return pts;
  }

  floatText(text, x, y) {
    const v = new THREE.Vector3(x, y, 0).project(this.world.camera);
    const el = document.createElement('div');
    el.className = 'float-text';
    el.textContent = text;
    el.style.left = `${((v.x + 1) / 2) * 100}%`;
    el.style.top = `${((1 - v.y) / 2) * 100}%`;
    this.floatLayer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
    while (this.floatLayer.children.length > 14) this.floatLayer.firstChild.remove();
  }

  syncHud(force) {
    if (force || this.score !== this.lastHudScore) {
      this.hud.setScore(this.score);
      this.lastHudScore = this.score;
    }
    this.hud.setCombo(this.multiplier(), this.combo, this.combo > 0 ? this.comboTimer / CONFIG.comboWindowSeconds : 0);
    this.hud.setShards(this.shardCount);
    this.hud.setLives(this.lives);
    this.hud.setShields(this.shields);
    this.hud.setWave(this.waves.wave, this.waves.progress());
    const chips = [];
    if (this.time < this.overdriveUntil) chips.push(`OVERDRIVE ×2 — ${Math.ceil(this.overdriveUntil - this.time)}s`);
    if (this.time < this.magnetUntil) chips.push(`MAGNET — ${Math.ceil(this.magnetUntil - this.time)}s`);
    this.hud.setStatus(chips.join('  ·  '), this.time < this.overdriveUntil ? 'overdrive' : 'magnet');
    this.ship.setShieldVisible(this.shields > 0);
  }

  // A hit on the ship: a shield charge eats it, else a life goes and the
  // combo resets. Overdrive runs with the shield down, so it always costs.
  takeHit(x, y, z) {
    if (this.ship.isInvulnerable(this.time)) return;
    this.combo = 0;
    this.comboTimer = 0;
    this.world.addShake(0.7);
    if (this.shields > 0 && this.time >= this.overdriveUntil) {
      this.shields--;
      this.audio.shieldHit();
      this.particles.burst(x, y, z, 26, 9, 0x39ff88, 0.6);
      this.hud.toast('SHIELD DOWN');
      this.ship.grantInvulnerability(CONFIG.invulnerableSeconds, this.time);
    } else {
      this.lives--;
      this.audio.shipLost();
      this.particles.burst(x, y, z, 60, 14, 0xff8c1a, 1.1);
      this.particles.burst(x, y, z, 30, 9, 0x00e5ff, 0.9);
      this.ship.hide();
      this.syncHud(true);
      if (this.lives <= 0) {
        this.endGame();
        return;
      }
      this.hud.toast(`SHIP LOST — ${this.lives} ${this.lives === 1 ? 'LIFE' : 'LIVES'} LEFT`);
      setTimeout(() => {
        if (this.state !== 'playing') return;
        this.ship.reset();
        this.ship.grantInvulnerability(CONFIG.invulnerableSeconds, this.time);
      }, 900);
    }
    this.syncHud(true);
  }

  destroyRock(rock, byBullet) {
    const p = rock.mesh.position;
    this.particles.burst(p.x, p.y, p.z, rock.scale > 1.5 ? 34 : 18, 10, 0xffa14d, 0.8);
    this.particles.burst(p.x, p.y, p.z, 10, 6, 0xffe9a3, 0.5);
    this.audio.explode(rock.scale > 1.5);
    this.world.addShake(rock.scale > 1.5 ? 0.35 : 0.15);
    this.rocks.split(rock, this.waves.wave);
    this.rocks.removeRock(rock);
    this.award(CONFIG.asteroidScore, p.x, p.y, p.z);
    const wave = this.waves.onKill();
    if (wave > 0) {
      this.audio.waveHorn();
      this.hud.toast(`WAVE ${wave} — FASTER. DENSER.`);
    }
    const roll = Math.random();
    if (roll < CONFIG.powerupDropChance) {
      const kinds = ['magnet', 'overdrive', 'shield'];
      this.pickups.dropCell(p.x, p.y, p.z, kinds[Math.floor(Math.random() * kinds.length)]);
    } else {
      this.pickups.dropShards(p.x, p.y, p.z, rock.scale > 1.5 ? 3 : 2);
    }
  }

  destroyDrone(drone) {
    const p = drone.mesh.position;
    this.particles.burst(p.x, p.y, p.z, 30, 11, 0xff3344, 0.8);
    this.audio.explode(false);
    this.world.addShake(0.25);
    this.drones.removeDrone(drone);
    this.award(CONFIG.droneScore, p.x, p.y, p.z);
    this.waves.onKill();
    this.pickups.dropShards(p.x, p.y, p.z, 2);
  }

  collectCell(cell) {
    const p = cell.mesh.position;
    const def = CELL_KIND[cell.kind];
    this.audio.powerup();
    this.particles.burst(p.x, p.y, p.z, 22, 8, def.color, 0.7);
    if (cell.kind === 'magnet') {
      this.score = Math.max(0, this.score - CONFIG.magnetCost);
      this.magnetUntil = this.time + CONFIG.magnetSeconds;
      this.hud.toast('MAGNET ONLINE — SHARDS FLY TO YOU');
    } else if (cell.kind === 'overdrive') {
      this.overdriveUntil = this.time + CONFIG.overdriveSeconds;
      this.hud.toast('OVERDRIVE ×2 — SHIELD DOWN, SCORE DOUBLED');
    } else {
      this.shields = Math.min(CONFIG.shieldMax, this.shields + 1);
      this.hud.toast('+1 SHIELD CHARGE');
    }
    this.pickups.removeCell(cell);
    this.syncHud(true);
  }

  fire() {
    const shipPos = this.ship.group.position;
    // Aim assist: if the cursor sits on (or near) a rock or drone, lead
    // that target — the bolt then goes where the player is pointing, at
    // whatever depth the target flies. Otherwise fire at the aim plane.
    let tx = this.aimPoint.x;
    let ty = this.aimPoint.y;
    let tz = this.aimPoint.z;
    const target = this.nearestTargetUnderCursor();
    if (target) {
      const dist = Math.abs(target.pos.z - shipPos.z);
      const t = dist / CONFIG.bulletSpeed;
      tx = target.pos.x + target.vel.x * t;
      ty = target.pos.y + target.vel.y * t;
      tz = target.pos.z + target.vel.z * t;
    }
    this.audio.shoot();
    this.bullets.fire(
      shipPos.x, shipPos.y + 0.1, shipPos.z - 1.2,
      tx - shipPos.x,
      ty - shipPos.y,
      tz - shipPos.z,
    );
  }

  // The rock or drone whose screen position is nearest the cursor, within
  // a generous pick radius. Bigger rocks are easier to pick up.
  nearestTargetUnderCursor() {
    if (!this.input.mouseSeen) return null;
    const v = new THREE.Vector3();
    let best = null;
    let bestD = 0.3;
    const consider = (pos, vel, radius) => {
      v.copy(pos).project(this.world.camera);
      if (v.z > 1) return;
      const dx = v.x - this.input.mouseX;
      const dy = v.y - this.input.mouseY;
      const d = Math.hypot(dx, dy) - radius * 0.02;
      if (d < bestD) {
        bestD = d;
        best = { pos, vel };
      }
    };
    for (const r of this.rocks.rocks) {
      consider(r.mesh.position, new THREE.Vector3(r.vx, r.vy, r.speed), r.scale);
    }
    for (const d of this.drones.drones) {
      consider(d.mesh.position, new THREE.Vector3(d.vx, d.vy, d.speed), 1);
    }
    return best;
  }

  updateAim() {
    if (!this.input.mouseSeen) {
      this.aimPoint.set(this.ship.x * 0.5, this.ship.y * 0.5, -40);
      return;
    }
    this.raycaster.setFromCamera({ x: this.input.mouseX, y: this.input.mouseY }, this.world.camera);
    const origin = this.raycaster.ray.origin;
    const dir = this.raycaster.ray.direction;
    if (Math.abs(dir.z) < 0.0001) return;
    const t = (-40 - origin.z) / dir.z;
    this.aimPoint.set(origin.x + dir.x * t, origin.y + dir.y * t, -40);
  }

  updatePlaying(dt) {
    this.updateAim();
    this.ship.update(this.input.moveAxis(), dt, this.time, this.time < this.overdriveUntil);

    this.fireTimer -= dt;
    if (this.input.firing() && this.fireTimer <= 0 && this.ship.alive) {
      this.fire();
      this.fireTimer = CONFIG.fireInterval;
    }

    const wave = this.waves.wave;
    this.rocks.update(dt, wave);
    this.drones.update(dt, wave, this.ship.x, this.ship.y, this.time);
    this.bullets.update(dt);
    this.pickups.update(dt, this.ship.x, this.ship.y, this.time < this.magnetUntil);

    // Bullets vs rocks.
    for (const b of this.bullets.bullets) {
      if (!b.active) continue;
      const bp = b.mesh.position;
      for (let i = this.rocks.rocks.length - 1; i >= 0; i--) {
        const rock = this.rocks.rocks[i];
        const rp = rock.mesh.position;
        const rr = rock.scale * 1.05 + CONFIG.bulletRadius;
        const dx = bp.x - rp.x;
        const dy = bp.y - rp.y;
        const dz = bp.z - rp.z;
        if (dx * dx + dy * dy + dz * dz < rr * rr) {
          this.bullets.deactivate(b);
          this.destroyRock(rock, true);
          break;
        }
      }
      if (!b.active) continue;
      for (let i = this.drones.drones.length - 1; i >= 0; i--) {
        const drone = this.drones.drones[i];
        const dp = drone.mesh.position;
        const dx = bp.x - dp.x;
        const dy = bp.y - dp.y;
        const dz = bp.z - dp.z;
        const rr = drone.radius + CONFIG.bulletRadius;
        if (dx * dx + dy * dy + dz * dz < rr * rr) {
          this.bullets.deactivate(b);
          this.destroyDrone(drone);
          break;
        }
      }
      if (!b.active) continue;
      for (let i = this.pickups.cells.length - 1; i >= 0; i--) {
        const cell = this.pickups.cells[i];
        const cp = cell.mesh.position;
        const dx = bp.x - cp.x;
        const dy = bp.y - cp.y;
        const dz = bp.z - cp.z;
        if (dx * dx + dy * dy + dz * dz < 1.4 * 1.4) {
          this.bullets.deactivate(b);
          this.particles.burst(cp.x, cp.y, cp.z, 12, 6, CELL_KIND[cell.kind].color, 0.5);
          this.pickups.removeCell(cell);
          this.award(10, cp.x, cp.y, cp.z, true);
          break;
        }
      }
    }

    // Rocks vs ship, and the graze that pays for a close call.
    if (this.ship.alive) {
      for (let i = this.rocks.rocks.length - 1; i >= 0; i--) {
        const rock = this.rocks.rocks[i];
        const rp = rock.mesh.position;
        const dx = rp.x - this.ship.x;
        const dy = rp.y - this.ship.y;
        const dz = rp.z - this.ship.group.position.z;
        const flat = Math.hypot(dx, dy);
        const rr = rock.scale * 1.0 + CONFIG.shipRadius;
        if (Math.abs(dz) < rr && flat < rr) {
          this.takeHit(this.ship.x, this.ship.y, 0);
          break;
        }
        if (!rock.grazed && rp.z >= 0 && flat < CONFIG.grazeRadius && flat >= rr) {
          rock.grazed = true;
          this.audio.graze();
          this.award(CONFIG.grazeScore, this.ship.x, this.ship.y + 1, 0, true);
          this.hud.toast(`GRAZE +${Math.round(CONFIG.grazeScore * this.multiplier())}`);
        }
        if (rp.z >= 0) rock.grazed = true;
      }
      for (let i = this.drones.drones.length - 1; i >= 0; i--) {
        const drone = this.drones.drones[i];
        const dp = drone.mesh.position;
        const dx = dp.x - this.ship.x;
        const dy = dp.y - this.ship.y;
        const dz = dp.z - this.ship.group.position.z;
        if (dx * dx + dy * dy + dz * dz < (drone.radius + CONFIG.shipRadius) ** 2) {
          this.particles.burst(dp.x, dp.y, dp.z, 24, 10, 0xff3344, 0.7);
          this.drones.removeDrone(drone);
          this.takeHit(this.ship.x, this.ship.y, 0);
          break;
        }
      }
      // Shards and cells vs ship.
      for (let i = this.pickups.shards.length - 1; i >= 0; i--) {
        const shard = this.pickups.shards[i];
        const sp = shard.mesh.position;
        const dx = sp.x - this.ship.x;
        const dy = sp.y - this.ship.y;
        const dz = sp.z - this.ship.group.position.z;
        if (dx * dx + dy * dy + dz * dz < CONFIG.shardCollectRadius ** 2) {
          this.shardCount++;
          this.particles.burst(sp.x, sp.y, sp.z, 8, 5, 0xffc93c, 0.4);
          this.audio.pickup(Math.min(this.combo, 12));
          this.pickups.removeShard(shard);
          this.award(CONFIG.shardScore, sp.x, sp.y, sp.z);
        }
      }
      for (let i = this.pickups.cells.length - 1; i >= 0; i--) {
        const cell = this.pickups.cells[i];
        const cp = cell.mesh.position;
        const dx = cp.x - this.ship.x;
        const dy = cp.y - this.ship.y;
        const dz = cp.z - this.ship.group.position.z;
        if (dx * dx + dy * dy + dz * dz < 1.8 * 1.8) this.collectCell(cell);
      }
    }

    this.rocks.sweepPassed();
    this.drones.sweepPassed();

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.syncHud();
      }
    }
    this.worldSpeed = (13 + wave * 1.4) * (this.time < this.overdriveUntil ? 1.45 : 1);
    this.syncHud();
  }

  updateTitle(dt) {
    this.worldSpeed = 8;
    this.ship.group.position.set(Math.sin(this.time * 0.5) * 2.5, Math.sin(this.time * 0.8) * 0.8, 0);
    this.ship.group.rotation.z = Math.sin(this.time * 0.5) * 0.12;
    if (Math.random() < dt * 0.7) {
      this.rocks.spawnWaveRock(1);
    }
    this.rocks.update(dt, 1);
    this.rocks.sweepPassed();
  }

  // Put the real game into a staged state for its own screenshots.
  applyStaging() {
    const s = this.staging;
    if (!s) return;
    if (s.shot === 'play' || s.shot === 'over') {
      this.start();
      // Staged shots show the game as a player sees it mid-flight, not
      // mid spawn-protection blink: the ship is solid from the first frame.
      this.ship.invulnerableUntil = 0;
      this.score = s.score;
      this.shardCount = s.shards;
      this.lives = s.lives;
      this.shields = s.shields;
      this.combo = s.combo;
      this.comboTimer = s.combo > 0 ? CONFIG.comboWindowSeconds : 0;
      this.waves.wave = s.wave;
      this.waves.killsThisWave = 5;
      if (s.overdrive) this.overdriveUntil = this.time + CONFIG.overdriveSeconds;
      if (s.magnet) this.magnetUntil = this.time + CONFIG.magnetSeconds;
      // A busy belt so the frame reads at a glance.
      for (let i = 0; i < 9; i++) {
        const rock = this.rocks.spawnWaveRock(s.wave);
        rock.mesh.position.z = -12 - Math.random() * 55;
      }
      this.rocks.spawnOne(2.1, -6, 2.5, -26, 9, s.wave);
      this.rocks.spawnOne(1.2, 5, -3, -18, 10, s.wave);
      this.pickups.dropShards(-3, 1.5, -14, 3);
      this.pickups.dropShards(4, -2, -22, 2);
      if (s.wave >= 2) {
        const drone = this.drones.spawnOne(s.wave, 0, 0);
        drone.mesh.position.z = -34;
        drone.mesh.position.x = 6;
        drone.mesh.position.y = 3;
      }
      this.pickups.dropCell(7, 3, -30, 'overdrive');
      this.ship.x = -1.5;
      this.ship.y = -0.5;
      this.syncHud(true);
      if (s.shot === 'over') {
        this.lives = 0;
        this.endGame();
      }
    }
    if (s.shot === 'title') {
      // Busy ambient belt behind the title text: real rocks, shards and
      // a drone, placed with the same spawn functions the game uses.
      // The title screen keeps its own drift on top (updateTitle).
      // Everything is staged toward the EDGES and far away: the centre
      // column (x ~ -4..4) stays clear so the title/rules text reads.
      for (let i = 0; i < 5; i++) {
        const rock = this.rocks.spawnWaveRock(1);
        rock.mesh.position.z = -30 - Math.random() * 45;
        if (Math.abs(rock.mesh.position.x) < 5) {
          rock.mesh.position.x = rock.mesh.position.x < 0 ? -7 : 7;
        }
      }
      this.rocks.spawnOne(2.1, -8, 3.5, -34, 9, 1);
      this.pickups.dropShards(-7, 2.5, -20, 3);
      this.pickups.dropShards(7, -3, -28, 2);
      const drone = this.drones.spawnOne(2, 0, 0);
      drone.mesh.position.z = -34;
      drone.mesh.position.x = 6.5;
      drone.mesh.position.y = 3.5;
    }
  }

  loop(now) {
    requestAnimationFrame((t) => this.loop(t));
    const dt = Math.min(0.05, Math.max(0.001, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    if (this.state === 'playing') this.updatePlaying(dt);
    else if (this.state === 'title') this.updateTitle(dt);
    this.particles.update(dt);
    this.world.update(dt, this.ship.x, this.ship.y, this.worldSpeed, this.time);
    // Gate rings: flying through one pays a fixed +50, no multiplier,
    // no combo change. The world queues the crossings; we drain them here.
    for (const g of this.world.gateEvents) {
      const d = Math.hypot(this.ship.x - g.x, this.ship.y - g.y);
      if (this.state === 'playing' && this.ship.alive && d < CONFIG.gateRadius) {
        this.score += CONFIG.gateBonus;
        this.floatText(`+${CONFIG.gateBonus} GATE`, this.ship.x, this.ship.y + 1.5);
        this.audio.graze();
        this.syncHud(true);
      }
    }
    this.world.gateEvents.length = 0;
    this.world.render();
    this.updateCrosshair();
    this.input.endFrame();
  }

  updateCrosshair() {
    if (!this.input.mouseSeen || this.state !== 'playing') {
      this.crosshair.style.display = 'none';
      return;
    }
    this.crosshair.style.display = 'block';
    this.crosshair.style.left = `${((this.input.mouseX + 1) / 2) * 100}%`;
    this.crosshair.style.top = `${((1 - this.input.mouseY) / 2) * 100}%`;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    // Exposed for automated playtests: the console can read score, lives
    // and wave, and drive the same methods the player uses.
    window.__voidHarvest = new Game();
  } catch (err) {
    document.getElementById('fatal').textContent = `VOID HARVEST failed to start: ${err.message}`;
    document.getElementById('fatal').classList.remove('hidden');
    throw err;
  }
});
