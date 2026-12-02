// Nova Harvest — the game itself: the loop, the state machine, the rules.
// Title -> playing -> paused / game over, with instant restarts. Scoring
// pays for risk: pickups chained inside three seconds raise the combo,
// ember spores parked by the shards pay five times, and clearing a wave
// pays a bonus. Every death has a visible cause: the shard that touched you.
import { WORLD, PLAYER, SPORE, COMBO, WAVES, FX } from './config.js';
import { mulberry32 } from './random.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { createPlayer, createParticle, createFloater, circlesHit } from './entities.js';
import { WaveDirector } from './waves.js';
import { Renderer } from './render.js';
import { shotFromUrl, applyShot } from './shots.js';

const BEST_KEY = 'nova-harvest-best';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.audio = new AudioEngine();
    this.input = new Input(canvas);
    this.waves = new WaveDirector(this);
    this.rng = mulberry32((Math.random() * 0xffffffff) >>> 0);
    this.state = 'title'; // title | playing | paused | over
    this.frozen = false; // a ?shot= staging renders once and stops
    this.time = 0;
    this.score = 0;
    this.best = this.loadBest();
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.lives = PLAYER.startLives;
    this.wave = 1;
    this.waveQuota = 0;
    this.collectedThisWave = 0;
    this.totalCollected = 0;
    this.player = createPlayer();
    this.shards = [];
    this.spores = [];
    this.particles = [];
    this.floaters = [];
    this.banner = '';
    this.bannerTime = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.last = performance.now();
    this.input.onFirstGesture = () => this.audio.ensure();
    this.input.attach();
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
      // A hosted page may refuse storage; the best score is a nicety.
    }
  }

  // A fresh run: new field, new wave, same ship.
  startRun() {
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.multiplier = 1;
    this.lives = PLAYER.startLives;
    this.totalCollected = 0;
    this.player = createPlayer();
    this.shards = [];
    this.spores = [];
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.hitStop = 0;
    this.waves.startWave(1);
    this.state = 'playing';
    this.audio.start();
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused';
    else if (this.state === 'paused') this.state = 'playing';
  }

  // The ship takes a hit: lose a life, lose the combo, get knocked back
  // and made briefly untouchable, and say why with a shake and a thud.
  takeHit(shard) {
    const p = this.player;
    if (p.invuln > 0 || this.state !== 'playing') return;
    this.lives -= 1;
    this.combo = 0;
    this.multiplier = 1;
    this.comboTimer = 0;
    p.invuln = PLAYER.invulnTime;
    this.shake = FX.shakeOnHit;
    this.hitStop = FX.hitStop;
    const dx = p.x - shard.x;
    const dy = p.y - shard.y;
    const d = Math.hypot(dx, dy) || 1;
    p.vx = (dx / d) * 420;
    p.vy = (dy / d) * 420;
    this.burst(p.x, p.y, '#ff5a7a', FX.hitBurst, 260);
    this.audio.hit();
    if (this.lives <= 0) this.endRun();
  }

  endRun() {
    this.state = 'over';
    if (this.score > this.best) {
      this.best = this.score;
      this.saveBest();
    }
    this.audio.gameOver();
  }

  // A spore is gathered: points times the combo, the chain kept alive.
  collectSpore(spore) {
    const isEmber = spore.kind === 'ember';
    const base = isEmber ? SPORE.basePoints * 5 : SPORE.basePoints;
    const points = base * this.multiplier;
    this.score += points;
    this.totalCollected += 1;
    this.collectedThisWave += 1;
    this.combo += 1;
    this.comboTimer = COMBO.window;
    this.multiplier = Math.min(1 + Math.floor(this.combo / COMBO.perMultiplier), COMBO.maxMultiplier);
    const color = isEmber ? '#ff8a5c' : '#ffd94a';
    this.floaters.push(createFloater(spore.x, spore.y - 18, `+${points}${this.multiplier > 1 ? ` x${this.multiplier}` : ''}`, color));
    this.burst(spore.x, spore.y, color, FX.pickupBurst, 170);
    if (isEmber) this.audio.ember(this.combo);
    else this.audio.pickup(this.combo);
    if (this.collectedThisWave >= this.waveQuota) this.waves.clearWave();
    else this.waves.maintainSpores();
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = speed * (0.4 + this.rng() * 0.8);
      this.particles.push(
        createParticle(x, y, Math.cos(a) * v, Math.sin(a) * v, 0.4 + this.rng() * 0.4, 2 + this.rng() * 3, color),
      );
    }
  }

  updatePlaying(dt) {
    const p = this.player;
    const input = this.input;
    // Thrust: WASD or arrows, answered in the same frame it is pressed.
    const t = input.thrustVector();
    p.thrusting = t.x !== 0 || t.y !== 0;
    if (p.dashTime > 0) {
      p.dashTime -= dt;
      p.vx = p.dashX * PLAYER.dashSpeed;
      p.vy = p.dashY * PLAYER.dashSpeed;
    } else {
      p.vx += t.x * PLAYER.accel * dt;
      p.vy += t.y * PLAYER.accel * dt;
      const damp = Math.exp(-PLAYER.damping * dt);
      p.vx *= damp;
      p.vy *= damp;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.maxSpeed) {
        p.vx = (p.vx / speed) * PLAYER.maxSpeed;
        p.vy = (p.vy / speed) * PLAYER.maxSpeed;
      }
    }
    // Dash: a click or Space, toward the mouse, on a cooldown.
    p.dashCooldown = Math.max(0, p.dashCooldown - dt);
    if (input.dashRequested() && p.dashCooldown <= 0 && p.dashTime <= 0) {
      let dx = this.input.mouse.x - p.x;
      let dy = this.input.mouse.y - p.y;
      if (Math.hypot(dx, dy) < 8) {
        dx = t.x;
        dy = t.y;
      }
      if (Math.hypot(dx, dy) < 0.01) {
        dx = Math.cos(p.angle);
        dy = Math.sin(p.angle);
      }
      const d = Math.hypot(dx, dy);
      p.dashX = dx / d;
      p.dashY = dy / d;
      p.dashTime = PLAYER.dashTime;
      p.dashCooldown = PLAYER.dashCooldown;
      this.shake = Math.max(this.shake, FX.shakeOnDash);
      this.audio.dash();
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(p.radius, Math.min(WORLD.width - p.radius, p.x));
    p.y = Math.max(p.radius + 64, Math.min(WORLD.height - p.radius, p.y));
    const moving = Math.hypot(p.vx, p.vy);
    if (moving > 24) p.angle = Math.atan2(p.vy, p.vx);
    p.invuln = Math.max(0, p.invuln - dt);
    // Engine trail while thrusting or dashing.
    p.trail -= dt;
    if ((p.thrusting || p.dashTime > 0) && p.trail <= 0) {
      p.trail = 0.03;
      this.particles.push(
        createParticle(
          p.x - Math.cos(p.angle) * 14,
          p.y - Math.sin(p.angle) * 14,
          -p.vx * 0.15 + (this.rng() - 0.5) * 40,
          -p.vy * 0.15 + (this.rng() - 0.5) * 40,
          0.35,
          2.5,
          p.dashTime > 0 ? '#ffd94a' : '#5eeaff',
        ),
      );
    }
    // The combo clock: let it lapse and the chain breaks.
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
    // Spores drift, magnetize, and pay out on contact.
    for (const sp of this.spores) this.waves.updateSpore(sp, dt);
    for (let i = this.spores.length - 1; i >= 0; i--) {
      const sp = this.spores[i];
      if (circlesHit(p, sp)) {
        this.spores.splice(i, 1);
        this.collectSpore(sp);
      }
    }
    // Shards bounce, and one touch costs a life.
    for (const s of this.shards) {
      this.waves.bounceShard(s, dt);
      if (circlesHit(p, s)) this.takeHit(s);
    }
    this.waves.wrapShards();
    this.audio.updateMusic(dt, true);
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= Math.exp(-2 * dt);
      pt.vy *= Math.exp(-2 * dt);
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.y -= 34 * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    this.shake = Math.max(0, this.shake - 42 * dt);
    this.bannerTime = Math.max(0, this.bannerTime - dt);
  }

  update(dt) {
    this.time += dt;
    if (this.hitStop > 0) {
      this.hitStop -= dt;
      return; // hit-stop: the world holds its breath for a beat
    }
    if (this.state === 'title') {
      this.waves.driftTitle(dt);
      if (this.input.wasPressed('Enter') || this.input.clicked) this.startRun();
    } else if (this.state === 'playing') {
      if (this.input.wasPressed('p', 'P')) this.togglePause();
      else this.updatePlaying(dt);
    } else if (this.state === 'paused') {
      if (this.input.wasPressed('p', 'P')) this.togglePause();
    } else if (this.state === 'over') {
      if (this.input.wasPressed('r', 'R', 'Enter') || this.input.clicked) this.startRun();
    }
    if (this.input.wasPressed('m', 'M')) this.audio.toggleMute();
    this.updateParticles(dt);
  }

  frame(now) {
    const dt = Math.min((now - this.last) / 1000, 0.033);
    this.last = now;
    this.update(dt);
    this.renderer.draw(this);
    this.input.endFrame();
    if (!this.frozen) requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    const shot = shotFromUrl();
    if (shot !== null) {
      applyShot(this, shot);
      this.renderer.draw(this);
      return;
    }
    // Attract mode behind the title: a field already drifting.
    this.waves.startWave(1);
    this.state = 'title';
    requestAnimationFrame((t) => {
      this.last = t;
      this.frame(t);
    });
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
// A handle for automated play-tests: real state, read-only-ish, no cheats
// beyond what the tests need to observe.
window.__nova = game;
game.start();
