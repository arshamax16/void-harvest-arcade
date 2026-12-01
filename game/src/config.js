// VOID HARVEST — tuning constants. One place for every number the game
// balances on, so a tweak here retunes the whole arcade cabinet.
export const CONFIG = {
  // Arena: the ship flies in this X/Y box at z = 0, camera behind it.
  arenaHalfWidth: 14,
  arenaHalfHeight: 7,
  shipZ: 0,
  cameraZ: 9,
  cameraY: 2.9,
  spawnZ: -95,
  despawnZ: 9,
  // Ship feel.
  shipSpeed: 26,
  shipAccel: 90,
  shipRadius: 0.9,
  shipBankMax: 0.55,
  // Blaster.
  bulletSpeed: 70,
  bulletLife: 1.6,
  bulletRadius: 0.7,
  fireInterval: 0.14,
  // Asteroids.
  asteroidBaseInterval: 1.15,
  asteroidMinInterval: 0.34,
  asteroidBaseSpeed: 7,
  asteroidSpeedPerWave: 1.25,
  asteroidMaxSpeed: 26,
  asteroidMinScale: 0.8,
  asteroidMaxScale: 2.3,
  asteroidSplitScale: 1.45,
  asteroidScore: 25,
  // Drones (from wave 2).
  droneScore: 50,
  droneSpeed: 5.5,
  droneSteer: 3.2,
  // Shards and pickups.
  shardScore: 10,
  shardMagnetRadius: 13,
  // Catch radius 2.75 (was 1.35): ~1.5x the visual contact distance
  // (ship 0.9 + shard ~0.87), so flying through a cluster scoops shards
  // instead of needing pixel-perfect touches. Catch disc ~4x the old one
  // (6% of the arena cross-section vs 1.5%), still far below the magnet's
  // 13-unit pull, which stays the clearly stronger helper.
  shardCollectRadius: 2.75,
  powerupDropChance: 0.16,
  magnetCost: 50,
  magnetSeconds: 8,
  overdriveSeconds: 10,
  shieldMax: 3,
  // Combo: each scoring event inside the window raises the combo; the
  // multiplier is 1 + combo * 0.1, capped at x3. A hit resets it.
  comboWindowSeconds: 4,
  comboStep: 0.1,
  comboMaxMult: 3,
  // Graze: an asteroid that slips past close to the ship pays a bonus.
  grazeRadius: 3.1,
  grazeScore: 15,
  // Gate rings: flying through one pays a fixed bonus, no multiplier.
  gateBonus: 50,
  gateRadius: 6.0,
  // Lives and waves.
  startLives: 3,
  killsPerWave: 12,
  invulnerableSeconds: 2.5,
  // Scoring.
  overdriveMult: 2,
};
