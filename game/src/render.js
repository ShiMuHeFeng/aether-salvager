// Canvas 2D renderer for Aether Salvager: crisp HUD, high-contrast entities, and overlays.
import { sound } from './audio.js';
import { CONFIG } from './config.js';

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  render(world) {
    this.resize();
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.save();
    // Letterbox / scale 1280x720 logical space cleanly
    const scale = Math.min(cw / CONFIG.WIDTH, ch / CONFIG.HEIGHT);
    const offsetX = (cw - CONFIG.WIDTH * scale) / 2;
    const offsetY = (ch - CONFIG.HEIGHT * scale) / 2;

    ctx.fillStyle = '#04060d';
    ctx.fillRect(0, 0, cw, ch);

    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    if (world.shakeTimer > 0) {
      const mag = world.shakeTimer * 24;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawBackground(ctx, world);
    this.drawCrystals(ctx, world.crystals);
    this.drawHazards(ctx, world.hazards);
    if (world.state !== 'start') {
      this.drawPlayer(ctx, world.player);
    }
    this.drawParticles(ctx, world.particles);
    this.drawPopups(ctx, world.popups);
    this.drawHUD(ctx, world);

    if (world.state === 'start') {
      this.drawStartOverlay(ctx);
    } else if (world.state === 'gameover') {
      this.drawGameOverOverlay(ctx, world);
    } else if (world.paused) {
      this.drawPausedOverlay(ctx);
    } else if (world.wave > 1 && world.waveBannerTimer > 0) {
      this.drawWaveClearBanner(ctx, world);
    }

    ctx.restore();
  }

  drawBackground(ctx, world) {
    const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
    grad.addColorStop(0, CONFIG.COLORS.bgTop);
    grad.addColorStop(1, CONFIG.COLORS.bgBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Subtle tactical grid
    ctx.strokeStyle = CONFIG.COLORS.grid;
    ctx.lineWidth = 1;
    const step = 64;
    ctx.beginPath();
    for (let x = 0; x <= CONFIG.WIDTH; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.HEIGHT);
    }
    for (let y = 0; y <= CONFIG.HEIGHT; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.WIDTH, y);
    }
    ctx.stroke();

    // Starfield
    for (const s of world.stars) {
      ctx.fillStyle = `rgba(226, 232, 240, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawCrystals(ctx, crystals) {
    for (const c of crystals) {
      const glow = 1 + Math.sin(c.pulse) * 0.18;
      ctx.save();
      ctx.translate(c.x, c.y);

      ctx.fillStyle = CONFIG.COLORS.crystalGlow;
      ctx.beginPath();
      ctx.arc(0, 0, c.radius * 1.7 * glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = CONFIG.COLORS.crystal;
      ctx.strokeStyle = '#ccfbf1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -c.radius * 1.15);
      ctx.lineTo(c.radius * 0.85, 0);
      ctx.lineTo(0, c.radius * 1.15);
      ctx.lineTo(-c.radius * 0.85, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }
  }

  drawHazards(ctx, hazards) {
    for (const h of hazards) {
      ctx.save();
      ctx.translate(h.x, h.y);
      if (h.kind === 'mine') {
        const pulse = 1 + Math.sin(h.pulse) * 0.2;
        ctx.fillStyle = CONFIG.COLORS.mineGlow;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius * 1.6 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = CONFIG.COLORS.mine;
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? h.radius * 1.25 : h.radius * 0.65;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.rotate(h.rot);
        ctx.fillStyle = '#4c1d2e';
        ctx.strokeStyle = CONFIG.COLORS.asteroidEdge;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        const n = h.offsets.length;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const r = h.radius * h.offsets[i];
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawPlayer(ctx, p) {
    // Motion trail
    for (let i = 0; i < p.trail.length; i++) {
      const t = p.trail[i];
      const alpha = ((i + 1) / p.trail.length) * (t.dash ? 0.55 : 0.2);
      ctx.fillStyle = t.dash ? `rgba(244, 114, 182, ${alpha})` : `rgba(56, 189, 248, ${alpha})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, p.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 14) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    ctx.fillStyle = p.dashTimer > 0 ? CONFIG.COLORS.shipDash : CONFIG.COLORS.ship;
    ctx.strokeStyle = CONFIG.COLORS.shipCore;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p.radius * 1.25, 0);
    ctx.lineTo(-p.radius * 0.9, -p.radius * 0.85);
    ctx.lineTo(-p.radius * 0.45, 0);
    ctx.lineTo(-p.radius * 0.9, p.radius * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const pt of particles) {
      const alpha = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, popups) {
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (const pop of popups) {
      ctx.globalAlpha = Math.max(0, pop.life);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  drawHUD(ctx, world) {
    // Top bar backdrop
    ctx.fillStyle = 'rgba(6, 9, 19, 0.78)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, 56);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 56);
    ctx.lineTo(CONFIG.WIDTH, 56);
    ctx.stroke();

    // Top-left: Lives & Dash Energy
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('LIVES', 24, 20);

    for (let i = 0; i < CONFIG.START_LIVES; i++) {
      const lx = 32 + i * 26;
      const ly = 38;
      ctx.fillStyle = i < world.player.lives ? CONFIG.COLORS.ship : 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(lx + 9, ly);
      ctx.lineTo(lx - 7, ly - 7);
      ctx.lineTo(lx - 4, ly);
      ctx.lineTo(lx - 7, ly + 7);
      ctx.closePath();
      ctx.fill();
    }

    // Energy bar
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.fillText('DASH', 130, 20);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.fillRect(130, 29, 120, 12);
    ctx.fillStyle = world.player.energy >= CONFIG.DASH_COST ? CONFIG.COLORS.shipDash : '#64748b';
    ctx.fillRect(130, 29, 120 * (world.player.energy / CONFIG.ENERGY_MAX), 12);

    // Sound status
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = sound.muted ? CONFIG.COLORS.danger : CONFIG.COLORS.hudMuted;
    ctx.fillText(sound.muted ? 'SOUND OFF' : 'SOUND ON', 275, 20);
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('[M] MUTE  [P] PAUSE', 275, 40);

    // Top-center: Score & Combo
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SCORE', CONFIG.WIDTH / 2, 18);
    ctx.fillStyle = CONFIG.COLORS.hudText;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), CONFIG.WIDTH / 2, 46);

    if (world.combo > 1) {
      ctx.fillStyle = CONFIG.COLORS.gold;
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(`x${world.combo} COMBO`, CONFIG.WIDTH / 2 + 120, 42);
    }

    // Top-right: Wave & Progress
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`CRYSTALS ${world.waveCollected}/${world.waveTarget}`, CONFIG.WIDTH - 24, 20);
    ctx.fillStyle = CONFIG.COLORS.accent;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText(`WAVE ${world.wave}`, CONFIG.WIDTH - 24, 45);
  }

  drawWaveClearBanner(ctx, world) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.waveBannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(`WAVE ${world.wave - 1} CLEAR!`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 20);
    ctx.restore();
  }

  drawPausedOverlay(ctx) {
    ctx.fillStyle = 'rgba(4, 6, 13, 0.55)';
    ctx.fillRect(0, 56, CONFIG.WIDTH, CONFIG.HEIGHT - 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.hudText;
    ctx.font = 'bold 52px system-ui, sans-serif';
    ctx.fillText('PAUSED', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2);

    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('Press P to resume', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 40);
  }

  drawStartOverlay(ctx) {
    ctx.fillStyle = 'rgba(4, 6, 13, 0.72)';
    ctx.fillRect(0, 56, CONFIG.WIDTH, CONFIG.HEIGHT - 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.accent;
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.fillText('AETHER SALVAGER', CONFIG.WIDTH / 2, 230);

    ctx.fillStyle = CONFIG.COLORS.hudText;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Collect Aether Crystals to build your Combo. Dash through Asteroids to shatter them!', CONFIG.WIDTH / 2, 285);

    // Controls box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
    ctx.lineWidth = 2;
    ctx.fillRect(CONFIG.WIDTH / 2 - 290, 325, 580, 150);
    ctx.strokeRect(CONFIG.WIDTH / 2 - 290, 325, 580, 150);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText('CONTROLS', CONFIG.WIDTH / 2, 360);

    ctx.fillStyle = CONFIG.COLORS.hudText;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Keyboard: WASD or Arrow Keys to Pilot  •  SPACE to Dash', CONFIG.WIDTH / 2, 398);
    ctx.fillText('Mouse: Move Pointer to Steer  •  Click to Dash', CONFIG.WIDTH / 2, 430);
    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('Press M anytime to toggle synthesized WebAudio sound', CONFIG.WIDTH / 2, 458);

    // Start CTA
    ctx.fillStyle = CONFIG.COLORS.ship;
    ctx.fillRect(CONFIG.WIDTH / 2 - 230, 515, 460, 58);
    ctx.fillStyle = '#04060d';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', CONFIG.WIDTH / 2, 552);
  }

  drawGameOverOverlay(ctx, world) {
    ctx.fillStyle = 'rgba(4, 6, 13, 0.8)';
    ctx.fillRect(0, 56, CONFIG.WIDTH, CONFIG.HEIGHT - 56);

    ctx.textAlign = 'center';
    ctx.fillStyle = CONFIG.COLORS.danger;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText('GAME OVER', CONFIG.WIDTH / 2, 215);

    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(world.deathReason || 'Hull Integrity Lost', CONFIG.WIDTH / 2, 255);

    ctx.fillStyle = CONFIG.COLORS.hudMuted;
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', CONFIG.WIDTH / 2, 315);

    ctx.fillStyle = CONFIG.COLORS.gold;
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(String(world.score), CONFIG.WIDTH / 2, 372);

    ctx.fillStyle = CONFIG.COLORS.hudText;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Wave Reached: ${world.wave}   •   Max Combo: x${world.maxComboReached}`, CONFIG.WIDTH / 2, 425);

    ctx.fillStyle = CONFIG.COLORS.ship;
    ctx.fillRect(CONFIG.WIDTH / 2 - 240, 485, 480, 56);
    ctx.fillStyle = '#04060d';
    ctx.font = 'bold 19px system-ui, sans-serif';
    ctx.fillText('PRESS R / SPACE OR CLICK TO RESTART', CONFIG.WIDTH / 2, 520);
  }
}
