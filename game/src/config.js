// VOID HARVEST — Gold Rush: every tuning number in one place.
// The belt is a gold rush: rocks carry gold veins, linked rocks form
// constellations, and a finished constellation pays a GOLD RUSH bonus.
export const CFG = {
  arena: { x: 26, y: 15 },
  ship: {
    accel: 34, drag: 0.92, maxSpeed: 17, radius: 1.0,
    fireRate: 0.14, invulnTime: 2.0,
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
  // Waves: constellations per wave and drones per wave.
  waves: (n) => ({
    constellations: Math.min(2 + n, 7),
    drones: n < 2 ? 0 : Math.min(n - 1, 5),
    rockSpeed: 1 + n * 0.08,
  }),
};
