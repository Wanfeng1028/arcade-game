// Nova Harvest — the things in the world: the harvester ship, the drifting
// void shards, the spores worth chasing, and the sparks they leave behind.
// Plain objects with factory functions; the game owns the rules, these own
// only their shape and their motion.
import { WORLD, PLAYER, SHARD, SPORE } from './config.js';
import { range, pick } from './random.js';

// The harvester: a dart-shaped skiff with a glow engine.
export function createPlayer() {
  return {
    x: WORLD.width / 2,
    y: WORLD.height / 2 + 80,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    invuln: 0,
    dashTime: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    thrusting: false,
    trail: 0, // seconds since the last trail spark
  };
}

// A void shard: a jagged crystal that drifts and bounces off the walls.
// Its outline is a fixed set of radii, so it reads as one rock, not noise.
export function createShard(rng, wave, kind = 'rock') {
  const edge = pick(rng, ['top', 'bottom', 'left', 'right']);
  const margin = 60;
  let x;
  let y;
  if (edge === 'top') {
    x = range(rng, margin, WORLD.width - margin);
    y = -margin;
  } else if (edge === 'bottom') {
    x = range(rng, margin, WORLD.width - margin);
    y = WORLD.height + margin;
  } else if (edge === 'left') {
    x = -margin;
    y = range(rng, margin, WORLD.height - margin);
  } else {
    x = WORLD.width + margin;
    y = range(rng, margin, WORLD.height - margin);
  }
  const speed =
    kind === 'dart'
      ? SHARD.dartSpeed + wave * 6
      : (SHARD.baseSpeed + SHARD.speedPerWave * wave) * range(rng, 0.7, 1.3);
  const angle = Math.atan2(WORLD.height / 2 - y, WORLD.width / 2 - x) + range(rng, -0.5, 0.5);
  const radius = kind === 'dart' ? SHARD.dartRadius : range(rng, SHARD.minRadius, SHARD.maxRadius);
  const points = Math.floor(range(rng, 7, 10));
  const outline = [];
  for (let i = 0; i < points; i++) outline.push(range(rng, 0.62, 1.12));
  return {
    kind,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rotation: range(rng, 0, Math.PI * 2),
    spin: range(rng, -1.2, 1.2),
    outline,
    hue: kind === 'dart' ? 320 : 285, // darts read magenta, rocks violet
  };
}

// A spore: the score. Normal ones glow gold; ember ones burn orange-red,
// spawn near shards, and pay five times as much — the risk is the point.
export function createSpore(rng, kind = 'gold', near = null) {
  let x;
  let y;
  if (near) {
    const a = range(rng, 0, Math.PI * 2);
    const d = range(rng, 70, 130);
    x = near.x + Math.cos(a) * d;
    y = near.y + Math.sin(a) * d;
  } else {
    x = range(rng, 60, WORLD.width - 60);
    y = range(rng, 90, WORLD.height - 60);
  }
  x = Math.max(40, Math.min(WORLD.width - 40, x));
  y = Math.max(70, Math.min(WORLD.height - 40, y));
  return {
    kind, // 'gold' | 'ember'
    x,
    y,
    vx: 0,
    vy: 0,
    radius: SPORE.radius,
    phase: range(rng, 0, Math.PI * 2),
    born: 0,
  };
}

// A spark: one particle of a burst, with a life measured in seconds.
export function createParticle(x, y, vx, vy, life, size, color) {
  return { x, y, vx, vy, life, maxLife: life, size, color };
}

// Floating score text that rises and fades.
export function createFloater(x, y, text, color) {
  return { x, y, text, color, life: 0.9, maxLife: 0.9 };
}

// Circle overlap, the game's only collision test.
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}
