// Nova Harvest — the wave director. A wave is a quota of spores to gather
// and a field of shards that grows with it; clearing the quota pays a
// bonus and the next wave comes in hotter. Escalation stays readable: one
// more shard, a little more speed, a few more embers near the danger.
import { WORLD, WAVES, SHARD } from './config.js';
import { createShard, createSpore } from './entities.js';
import { range } from './random.js';

export class WaveDirector {
  constructor(game) {
    this.game = game;
  }

  quotaFor(wave) {
    return WAVES.quotaBase + WAVES.quotaPerWave * wave;
  }

  shardCountFor(wave) {
    return Math.min(WAVES.shardsBase + WAVES.shardsPerWave * wave, WAVES.maxShards);
  }

  emberChanceFor(wave) {
    return Math.min(WAVES.emberBase + WAVES.emberPerWave * wave, WAVES.emberMax);
  }

  // Open a wave: fresh quota, top the shard field up to its count, and
  // scatter the first spores. Spores already on the field stay.
  startWave(wave) {
    const g = this.game;
    g.wave = wave;
    g.collectedThisWave = 0;
    g.waveQuota = this.quotaFor(wave);
    g.banner = wave === 1 ? 'WAVE 1 — HARVEST!' : `WAVE ${wave}`;
    g.bannerTime = 1.6;
    const want = this.shardCountFor(wave);
    while (g.shards.length < want) {
      const kind = wave >= 3 && g.shards.filter((s) => s.kind === 'dart').length < Math.floor(wave / 2) ? 'dart' : 'rock';
      g.shards.push(createShard(g.rng, wave, kind));
    }
    while (g.spores.length < 6) this.spawnSpore();
  }

  // One new spore: usually gold in open water, sometimes an ember parked
  // near a shard, where the points are worth the risk.
  spawnSpore() {
    const g = this.game;
    const ember = g.rng() < this.emberChanceFor(g.wave);
    let near = null;
    if (ember && g.shards.length > 0) {
      near = g.shards[Math.floor(g.rng() * g.shards.length)];
    }
    g.spores.push(createSpore(g.rng, ember ? 'ember' : 'gold', near));
  }

  // Keep the field stocked: six spores in play, more embers as waves rise.
  maintainSpores() {
    const g = this.game;
    while (g.spores.length < 6) this.spawnSpore();
  }

  // A shard that has drifted off-screen comes back on the far side, so the
  // field never thins out mid-wave.
  wrapShards() {
    const g = this.game;
    for (const s of g.shards) {
      if (s.x < -80) s.x = WORLD.width + 70;
      if (s.x > WORLD.width + 80) s.x = -70;
      if (s.y < -80) s.y = WORLD.height + 70;
      if (s.y > WORLD.height + 80) s.y = -70;
    }
  }

  // Shard speed creeps up inside a wave, so even a long wave stays tense.
  driftSpeed(wave) {
    return SHARD.baseSpeed + SHARD.speedPerWave * wave;
  }

  // Called when the quota is met: pay the bonus, celebrate, next wave.
  clearWave() {
    const g = this.game;
    const bonus = WAVES.clearBonusPerWave * g.wave;
    g.score += bonus;
    g.floaters.push({ x: WORLD.width / 2, y: 200, text: `WAVE BONUS +${bonus}`, color: '#7ef0ff', life: 1.4, maxLife: 1.4 });
    g.audio.waveClear(g.wave);
    g.banner = `WAVE ${g.wave} CLEAR  +${bonus}`;
    g.bannerTime = 1.8;
    this.startWave(g.wave + 1);
  }

  // A spore drifts gently and, once the ship is close, is pulled toward it.
  updateSpore(spore, dt) {
    const g = this.game;
    spore.born += dt;
    const dx = g.player.x - spore.x;
    const dy = g.player.y - spore.y;
    const d = Math.hypot(dx, dy);
    if (d < 120 && d > 1) {
      const pull = 900 * (1 - d / 120);
      spore.vx += (dx / d) * pull * dt;
      spore.vy += (dy / d) * pull * dt;
    }
    spore.vx *= Math.exp(-2.5 * dt);
    spore.vy *= Math.exp(-2.5 * dt);
    spore.x += spore.vx * dt;
    spore.y += spore.vy * dt;
  }

  // Shards bounce off the walls instead of leaving: the danger stays in.
  bounceShard(shard, dt) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.rotation += shard.spin * dt;
    const m = shard.radius + 4;
    if (shard.x < m) {
      shard.x = m;
      shard.vx = Math.abs(shard.vx);
    }
    if (shard.x > WORLD.width - m) {
      shard.x = WORLD.width - m;
      shard.vx = -Math.abs(shard.vx);
    }
    if (shard.y < m) {
      shard.y = m;
      shard.vy = Math.abs(shard.vy);
    }
    if (shard.y > WORLD.height - m) {
      shard.y = WORLD.height - m;
      shard.vy = -Math.abs(shard.vy);
    }
  }

  // Ambient drift for the title screen's attract mode.
  driftTitle(dt) {
    const g = this.game;
    for (const s of g.shards) this.bounceShard(s, dt);
    for (const sp of g.spores) sp.born += dt;
  }
}
