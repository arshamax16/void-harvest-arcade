// The wave director: places each wave's constellations around the arena
// (never on top of the ship), drips drones in from the edges, and calls
// the wave clear when the belt is empty.
import { CFG } from './config.js';

export class Director {
  constructor(rockField, drones) {
    this.rockField = rockField;
    this.drones = drones;
    this.wave = 1;
    this.dronesToSpawn = 0;
    this.droneTimer = 0;
    this.speedMul = 1;
  }

  startWave(n, shipX, shipY) {
    this.wave = n;
    const spec = CFG.waves(n);
    this.speedMul = spec.rockSpeed;
    const bounds = CFG.arena;
    for (let c = 0; c < spec.constellations; c++) {
      // Scatter constellation centres, keeping clear of the ship.
      let cx = 0, cy = 0;
      for (let tries = 0; tries < 12; tries++) {
        cx = (Math.random() * 2 - 1) * (bounds.x - 6);
        cy = (Math.random() * 2 - 1) * (bounds.y - 4);
        if (Math.hypot(cx - shipX, cy - shipY) > 9) break;
      }
      const count = CFG.rock.linkMin + Math.floor(Math.random() * (CFG.rock.linkMax - CFG.rock.linkMin + 1));
      this.rockField.spawnConstellation(cx, cy, count, this.speedMul);
    }
    this.dronesToSpawn = spec.drones;
    this.droneTimer = 2.5;
  }

  update(dt, shipX, shipY) {
    if (this.dronesToSpawn > 0) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = 3.5;
        this.dronesToSpawn--;
        const edge = Math.floor(Math.random() * 4);
        const b = CFG.arena;
        let x = 0, y = 0;
        if (edge === 0) { x = -b.x - 2; y = (Math.random() * 2 - 1) * b.y; }
        if (edge === 1) { x = b.x + 2; y = (Math.random() * 2 - 1) * b.y; }
        if (edge === 2) { x = (Math.random() * 2 - 1) * b.x; y = -b.y - 2; }
        if (edge === 3) { x = (Math.random() * 2 - 1) * b.x; y = b.y + 2; }
        this.drones.spawn(x, y);
      }
    }
  }

  get beltClear() {
    return this.rockField.aliveCount === 0 && this.dronesToSpawn === 0;
  }
}
