// VOID HARVEST — the wave director: one number, the wave, that everything
// else reads. Kills advance it; each wave is faster, denser and (from
// wave 2) hunted by drones.
import { CONFIG } from './config.js';

export class WaveDirector {
  constructor() {
    this.wave = 1;
    this.kills = 0;
    this.killsThisWave = 0;
  }

  reset() {
    this.wave = 1;
    this.kills = 0;
    this.killsThisWave = 0;
  }

  // Call on every kill. Returns the new wave when it advances, else 0.
  onKill() {
    this.kills++;
    this.killsThisWave++;
    if (this.killsThisWave >= CONFIG.killsPerWave) {
      this.killsThisWave = 0;
      this.wave++;
      return this.wave;
    }
    return 0;
  }

  // How far into the current wave, 0..1, for the progress bar.
  progress() {
    return this.killsThisWave / CONFIG.killsPerWave;
  }
}
