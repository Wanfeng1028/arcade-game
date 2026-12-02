// Nova Harvest — deterministic staging for screenshots. ?shot=N freezes the
// game on one composed scene, built from a fixed seed so the same shot
// renders the same pixels every time: the title, a hot mid-wave chase, a
// near-miss dash, and the game-over screen. Nothing here runs during play.
import { WORLD, SHOTS } from './config.js';
import { mulberry32, range } from './random.js';
import { createPlayer, createShard, createSpore, createParticle } from './entities.js';

// Where the URL says which shot, or null for normal play.
export function shotFromUrl() {
  const n = Number(new URLSearchParams(window.location.search).get('shot'));
  return Number.isInteger(n) && n >= 1 && n <= 4 ? n : null;
}

// Scatter a believable field: shards drifting in, spores glowing, a burst
// or two frozen mid-flight, all from the shot's own seed.
function scatterField(game, rng, shards, spores) {
  for (let i = 0; i < shards; i++) {
    const s = createShard(rng, game.wave, i % 4 === 3 ? 'dart' : 'rock');
    s.x = range(rng, 90, WORLD.width - 90);
    s.y = range(rng, 130, WORLD.height - 90); // below the HUD band
    game.shards.push(s);
  }
  for (let i = 0; i < spores; i++) {
    const kind = i === 0 ? 'ember' : 'gold';
    const sp = createSpore(rng, kind, i === 0 && game.shards[0] ? game.shards[0] : null);
    if (sp.y < 130) sp.y = 130 + range(rng, 0, 60); // keep the HUD readable
    game.spores.push(sp);
  }
}

function burst(game, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    game.particles.push(createParticle(x, y, Math.cos(a) * speed, Math.sin(a) * speed, 0.7, 3.5, color));
  }
}

export function applyShot(game, n) {
  const rng = mulberry32(SHOTS.seeds[n]);
  game.rng = rng;
  game.state = 'playing';
  game.shake = 0;
  game.hitStop = 0;
  game.bannerTime = 0;
  game.time = 12.4; // fixed sky: stars twinkle the same way every shot
  game.shards = [];
  game.spores = [];
  game.particles = [];
  game.floaters = [];
  const p = createPlayer();
  game.player = p;

  if (n === 1) {
    // The title screen: the skiff idles under the name, field drifting.
    game.state = 'title';
    game.best = 7320;
    game.wave = 1;
    game.waveQuota = 11;
    game.collectedThisWave = 0;
    p.x = WORLD.width / 2;
    p.y = 560;
    p.angle = -Math.PI / 2;
    scatterField(game, rng, 5, 7);
  } else if (n === 2) {
    // Wave 3, mid-chase: a hot combo, a dash trail, spores ahead.
    game.wave = 3;
    game.waveQuota = 17;
    game.collectedThisWave = 9;
    game.score = 1240;
    game.combo = 7;
    game.comboTimer = 2.1;
    game.multiplier = 2;
    game.lives = 3;
    p.x = 470;
    p.y = 430;
    p.angle = -0.5;
    p.dashTime = 0.1;
    p.dashCooldown = 0.5;
    scatterField(game, rng, 7, 6);
    burst(game, 380, 460, '#5eeaff', 12, 160);
    game.floaters.push({ x: 620, y: 360, text: '+20 x2', color: '#ffd94a', life: 0.7, maxLife: 0.9 });
  } else if (n === 3) {
    // Wave 5, a near miss: the skiff threads a gap, an ember burning close
    // to a shard, the combo at its peak.
    game.wave = 5;
    game.waveQuota = 23;
    game.collectedThisWave = 18;
    game.score = 4860;
    game.combo = 15;
    game.comboTimer = 2.6;
    game.multiplier = 4;
    game.lives = 2;
    game.totalCollected = 41;
    p.x = 640;
    p.y = 380;
    p.angle = 0.35;
    p.thrusting = true;
    scatterField(game, rng, 9, 6);
    const near = game.shards[1];
    if (near) {
      near.x = 700;
      near.y = 330;
    }
    burst(game, 600, 420, '#ff9a3c', 10, 140);
    game.floaters.push({ x: 760, y: 300, text: '+200 x4', color: '#ffd94a', life: 0.7, maxLife: 0.9 });
  } else {
    // Game over: the run's final score, the wreck still sparkling.
    game.state = 'over';
    game.wave = 6;
    game.waveQuota = 26;
    game.collectedThisWave = 18;
    game.score = 7320;
    game.best = 7320;
    game.lives = 0;
    game.totalCollected = 58;
    game.combo = 0;
    game.multiplier = 1;
    scatterField(game, rng, 6, 4);
    burst(game, 640, 360, '#ff5a7a', 26, 220);
    burst(game, 640, 360, '#ffd94a', 14, 150);
  }
  game.frozen = true; // render this one frame and stop: the shot is the scene
}
