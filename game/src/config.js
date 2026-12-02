// Nova Harvest — tuning constants. One place for every number the game
// balances on, so a wave or a feel tweak never means hunting through logic.
export const WORLD = { width: 1280, height: 720 };

export const PLAYER = {
  radius: 14,
  accel: 1500, // px/s^2 while a thrust key is held
  maxSpeed: 340, // px/s
  damping: 2.4, // velocity decay per second with no thrust
  dashSpeed: 920, // px/s during a dash
  dashTime: 0.18, // seconds a dash lasts
  dashCooldown: 1.1, // seconds between dashes
  invulnTime: 2.0, // seconds of mercy after a hit
  startLives: 3,
};

export const SPORE = {
  radius: 10,
  magnetRadius: 120, // spores inside this drift toward the ship
  magnetAccel: 900,
  basePoints: 10,
  emberPoints: 50, // ember spores: rare, risky, worth five
  bobAmp: 3,
  bobSpeed: 2.2,
};

export const SHARD = {
  minRadius: 17,
  maxRadius: 34,
  baseSpeed: 46, // px/s at wave 1, before the wave bonus
  speedPerWave: 9,
  dartSpeed: 230, // small fast "dart" shards from wave 3 on
  dartRadius: 11,
};

export const COMBO = {
  window: 3.0, // seconds between pickups before the chain breaks
  perMultiplier: 4, // pickups needed for each +x1 step
  maxMultiplier: 8,
};

export const WAVES = {
  quotaBase: 8, // spores to clear wave 1, before the per-wave bonus
  quotaPerWave: 3,
  shardsBase: 3, // shards on the field at wave 1
  shardsPerWave: 1,
  maxShards: 14,
  clearBonusPerWave: 100, // wave-clear bonus is 100 * wave
  emberBase: 0.08, // chance a new spore is an ember at wave 1
  emberPerWave: 0.03,
  emberMax: 0.3,
};

export const FX = {
  shakeOnHit: 14, // px of screen shake when a shard lands
  shakeOnDash: 3,
  hitStop: 0.09, // seconds the world freezes on a hit
  pickupBurst: 10, // particles per pickup
  hitBurst: 26,
};

export const SHOTS = {
  // ?shot=N staging seeds: the same shot always stages the same scene.
  seeds: { 1: 1101, 2: 2202, 3: 3303, 4: 4404 },
};
