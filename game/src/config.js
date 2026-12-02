// VOID HARVEST — Gold Rush: every tuning number in one place.
// The belt is a gold rush: rocks carry gold veins, linked rocks form
// constellations, and a finished constellation pays a GOLD RUSH bonus.
export const CFG = {
  arena: { x: 26, y: 15 },
  ship: {
    accel: 34, drag: 0.92, maxSpeed: 17, radius: 1.0,
    fireRate: 0.14, invulnTime: 2.0,
    // First-hit forgiveness: every run starts with one shield banked.
    startShields: 1,
    // Brief spawn protection at run start and on each wave start, so a
    // fresh belt never kills the ship before the player can react.
    spawnProtection: 2.5,
  },
  bolt: { speed: 42, life: 1.1, radius: 0.55 },
  rock: {
    largeRadius: 2.3, smallRadius: 1.35,
    largeHp: 2, smallHp: 1,
    driftMin: 0.7, driftMax: 2.2,
    shardsFromLarge: 5, shardsFromSmall: 3,
    // Constellation sizes: how many rocks share one gold link.
    linkMin: 3, linkMax: 5,
  },
  shard: {
    collectRadius: 2.75, magnetRadius: 13, magnetPull: 26,
    value: 25, life: 14, drift: 1.6,
  },
  combo: { window: 2.5, perShard: 0.1, cap: 5.0 },
  chain: { window: 4.0, perLink: 0.5, cap: 5.0, rushBonus: 250 },
  rockKill: 50,
  waveClear: 200,
  drone: { speed: 6.5, radius: 0.9, fireEvery: 2.6, orbSpeed: 9 },
  cell: {
    dropChance: 0.14,
    magnetTime: 12, overdriveTime: 10,
  },
  lives: 3,
  // Game-over restart guard: the panel must stay readable for at least
  // this long even while Space is held down (see game.js gameOver()).
  overRestartGuardMs: 1000,
  // Waves: constellations per wave and drones per wave. The rock-speed
  // ramp is gentler on waves 1-2 only (0.80 / 0.95 vs 1.08 / 1.16) and is
  // byte-identical to the old ramp from wave 3 on (1.24, 1.32, ...), so
  // waves 4+ are exactly as hard as before. All early gentleness lives
  // in the shield, spawn protection and early invulnerability instead.
  waves: (n) => ({
    constellations: Math.min(2 + n, 7),
    drones: n < 2 ? 0 : Math.min(n - 1, 5),
    rockSpeed: n < 3 ? 0.65 + n * 0.15 : 1 + n * 0.08,
  }),
};
