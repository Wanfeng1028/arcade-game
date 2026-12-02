// Nova Harvest — everything the eye sees, drawn on one canvas: a nebula
// backdrop, glowing spores, jagged shards, the harvester and its trail,
// and the HUD (score top-center, wave top-left, lives top-right) plus the
// title, pause and game-over screens. No images anywhere: every sprite is
// code, so the game ships as text and screenshots are always its own render.
import { WORLD, SPORE } from './config.js';

// A starfield layer: fixed stars with a slow drift and a twinkle phase.
function makeStars(rng, count, depth) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      r: 0.6 + rng() * 1.4,
      phase: rng() * Math.PI * 2,
      speed: 2 + rng() * 5,
      depth,
    });
  }
  return stars;
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // A seeded sky, built once: the backdrop never changes between runs.
    const seed = (n) => {
      let a = n >>> 0;
      return () => {
        a |= 0;
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };
    const rng = seed(20261201);
    this.stars = [...makeStars(rng, 70, 0.3), ...makeStars(rng, 45, 0.6), ...makeStars(rng, 25, 1)];
    this.nebulae = [
      { x: 210, y: 150, r: 260, c: 'rgba(88, 60, 180, 0.20)' },
      { x: 1050, y: 560, r: 300, c: 'rgba(20, 120, 140, 0.16)' },
      { x: 980, y: 120, r: 200, c: 'rgba(190, 60, 120, 0.12)' },
      { x: 320, y: 620, r: 220, c: 'rgba(60, 90, 200, 0.14)' },
    ];
  }

  draw(game) {
    const ctx = this.ctx;
    ctx.save();
    if (game.shake > 0.3) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    this.drawBackground(game.time);
    this.drawSpores(game);
    this.drawShards(game);
    this.drawParticles(game);
    if (game.state !== 'over') this.drawPlayer(game);
    this.drawFloaters(game);
    ctx.restore();
    this.drawHud(game);
    if (game.bannerTime > 0 && game.state === 'playing') this.drawBanner(game);
    if (game.state === 'title') this.drawTitle(game);
    if (game.state === 'paused') this.drawPaused(game);
    if (game.state === 'over') this.drawGameOver(game);
  }

  drawBackground(time) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, WORLD.height);
    grad.addColorStop(0, '#0b0620');
    grad.addColorStop(0.55, '#0d0a2e');
    grad.addColorStop(1, '#05030f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    for (const n of this.nebulae) {
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of this.stars) {
      const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.7 * s.depth + s.phase));
      ctx.globalAlpha = tw * (0.35 + 0.65 * s.depth);
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawSpores(game) {
    const ctx = this.ctx;
    for (const sp of game.spores) {
      const bob = Math.sin(sp.born * SPORE.bobSpeed + sp.phase) * SPORE.bobAmp;
      const y = sp.y + bob;
      const isEmber = sp.kind === 'ember';
      const core = isEmber ? '#ff5a3c' : '#ffd94a';
      const glow = isEmber ? 'rgba(255, 90, 60, 0.55)' : 'rgba(255, 217, 74, 0.45)';
      const r = sp.radius + (isEmber ? 3 : 0);
      const g = ctx.createRadialGradient(sp.x, y, 0, sp.x, y, r * 2.6);
      g.addColorStop(0, glow);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sp.x, y, r * 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(sp.x, y, r * 0.62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      ctx.arc(sp.x - r * 0.18, y - r * 0.18, r * 0.26, 0, Math.PI * 2);
      ctx.fill();
      if (isEmber) {
        ctx.strokeStyle = 'rgba(255, 120, 70, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sp.x, y, r + 5 + Math.sin(sp.born * 4) * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawShards(game) {
    const ctx = this.ctx;
    for (const s of game.shards) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rotation);
      ctx.beginPath();
      const n = s.outline.length;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        const r = s.radius * s.outline[i];
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = s.kind === 'dart' ? '#2a0a2e' : '#1c1038';
      ctx.fill();
      ctx.strokeStyle = `hsl(${s.hue} 95% 62%)`;
      ctx.lineWidth = s.kind === 'dart' ? 2.5 : 2;
      ctx.stroke();
      ctx.fillStyle = `hsla(${s.hue}, 90%, 70%, 0.85)`;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(2.5, s.radius * 0.16), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlayer(game) {
    const ctx = this.ctx;
    const p = game.player;
    if (p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0) return; // mercy blink
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 46);
    glow.addColorStop(0, 'rgba(94, 234, 255, 0.35)');
    glow.addColorStop(1, 'rgba(94, 234, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    if (p.thrusting || p.dashTime > 0) {
      const flick = 14 + Math.random() * 10 + (p.dashTime > 0 ? 14 : 0);
      ctx.fillStyle = p.dashTime > 0 ? '#ffd94a' : '#ff9a3c';
      ctx.beginPath();
      ctx.moveTo(-12, 6);
      ctx.lineTo(-12 - flick, 0);
      ctx.lineTo(-12, -6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#0e2a3a';
    ctx.strokeStyle = '#5eeaff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Dash cooldown ring, drawn under the ship so it never hides the action.
    if (p.dashCooldown > 0) {
      ctx.strokeStyle = 'rgba(94, 234, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCooldown / 1.1));
      ctx.stroke();
    }
  }

  drawParticles(game) {
    const ctx = this.ctx;
    for (const pt of game.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(game) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
    for (const f of game.floaters) {
      const a = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // HUD: score big at top-center, wave at top-left, lives at top-right.
  drawHud(game) {
    const ctx = this.ctx;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(4, 6, 20, 0.45)';
    ctx.fillRect(0, 0, WORLD.width, 64);
    ctx.fillStyle = '#8b93b8';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('WAVE', 28, 26);
    ctx.fillStyle = '#e8ecff';
    ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
    ctx.fillText(String(game.wave), 28, 56);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8b93b8';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('SCORE', WORLD.width / 2, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px "Arial Black", Arial, sans-serif';
    ctx.fillText(String(game.score).padStart(6, '0'), WORLD.width / 2, 56);
    if (game.multiplier > 1) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 17px Arial, sans-serif';
      ctx.fillText(`COMBO x${game.multiplier}`, WORLD.width / 2, 82);
      ctx.fillStyle = 'rgba(255, 217, 74, 0.25)';
      const w = 120 * Math.max(0, game.comboTimer / 3);
      ctx.fillRect(WORLD.width / 2 - 60, 88, w, 4);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8b93b8';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('LIVES', WORLD.width - 28, 26);
    for (let i = 0; i < 3; i++) {
      const x = WORLD.width - 40 - i * 30;
      const y = 46;
      ctx.fillStyle = i < game.lives ? '#ff5a7a' : 'rgba(255, 90, 122, 0.18)';
      ctx.beginPath();
      ctx.moveTo(x, y + 7);
      ctx.bezierCurveTo(x - 9, y - 2, x - 5, y - 9, x, y - 4);
      ctx.bezierCurveTo(x + 5, y - 9, x + 9, y - 2, x, y + 7);
      ctx.fill();
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8b93b8';
    ctx.font = '13px Arial, sans-serif';
    const quota = `HARVEST ${game.collectedThisWave}/${game.waveQuota}`;
    ctx.fillText(quota, 28, 84);
    ctx.fillStyle = 'rgba(139, 147, 184, 0.5)';
    ctx.fillText('M mute · P pause', WORLD.width - 28 - ctx.measureText('M mute · P pause').width, 84);
    ctx.textAlign = 'left';
  }

  drawBanner(game) {
    const ctx = this.ctx;
    const a = Math.min(1, game.bannerTime);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Arial Black", Arial, sans-serif';
    ctx.fillStyle = '#7ef0ff';
    ctx.shadowColor = 'rgba(126, 240, 255, 0.7)';
    ctx.shadowBlur = 24;
    ctx.fillText(game.banner, WORLD.width / 2, 250);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(3, 4, 16, 0.55)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94a';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('A  M A K E . F U N   A R C A D E   G A M E', WORLD.width / 2, 168);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 92px "Arial Black", Arial, sans-serif';
    ctx.shadowColor = 'rgba(94, 234, 255, 0.8)';
    ctx.shadowBlur = 30;
    ctx.fillText('NOVA HARVEST', WORLD.width / 2, 268);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#bfe9ff';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Pilot your skiff through the nebula. Gather starspores, chain combos,', WORLD.width / 2, 322);
    ctx.fillText('and never kiss a void shard. Ember spores pay five times — beside the danger.', WORLD.width / 2, 350);
    ctx.fillStyle = '#5eeaff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('CLICK  or  PRESS ENTER  to launch', WORLD.width / 2, 448);
    ctx.fillStyle = '#8b93b8';
    ctx.font = '17px Arial, sans-serif';
    ctx.fillText('WASD / arrows — thrust      Mouse click / Space — dash toward the cursor', WORLD.width / 2, 500);
    ctx.fillText('Chain pickups within 3 seconds to raise your combo up to x8', WORLD.width / 2, 528);
    if (game.best > 0) {
      ctx.fillStyle = '#ffd94a';
      ctx.font = 'bold 19px Arial, sans-serif';
      ctx.fillText(`BEST  ${game.best}`, WORLD.width / 2, 584);
    }
  }

  drawPaused(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(3, 4, 16, 0.6)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px "Arial Black", Arial, sans-serif';
    ctx.fillText('PAUSED', WORLD.width / 2, 350);
    ctx.fillStyle = '#8b93b8';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText('Press P to resume', WORLD.width / 2, 396);
    void game;
  }

  drawGameOver(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 2, 12, 0.72)';
    ctx.fillRect(0, 0, WORLD.width, WORLD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5a7a';
    ctx.font = 'bold 76px "Arial Black", Arial, sans-serif';
    ctx.shadowColor = 'rgba(255, 90, 122, 0.7)';
    ctx.shadowBlur = 28;
    ctx.fillText('GAME OVER', WORLD.width / 2, 252);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#8b93b8';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('FINAL SCORE', WORLD.width / 2, 316);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 72px "Arial Black", Arial, sans-serif';
    ctx.fillText(String(game.score), WORLD.width / 2, 396);
    ctx.fillStyle = game.score >= game.best && game.score > 0 ? '#ffd94a' : '#bfe9ff';
    ctx.font = 'bold 22px Arial, sans-serif';
    const bestLine = game.score >= game.best && game.score > 0 ? `NEW BEST!  ${game.best}` : `BEST  ${game.best}`;
    ctx.fillText(bestLine, WORLD.width / 2, 448);
    ctx.fillStyle = '#8b93b8';
    ctx.font = '19px Arial, sans-serif';
    ctx.fillText(`You reached wave ${game.wave} and gathered ${game.totalCollected} spores.`, WORLD.width / 2, 496);
    ctx.fillStyle = '#5eeaff';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('Press R or CLICK to fly again', WORLD.width / 2, 566);
  }
}
