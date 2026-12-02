// Core game simulation, wave progression, collision detection, and scoring.
import { CONFIG } from './config.js';
import {
  createAsteroid,
  createCrystal,
  createMine,
  createPlayer,
  createRng,
  createStarfield,
} from './entities.js';
import { sound } from './audio.js';

export class GameWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = createRng(seed);
    this.stars = createStarfield(this.rng);
    this.highScore = 0;
    this.state = 'start'; // 'start' | 'play' | 'gameover'
    this.reset(false);
  }

  reset(startPlaying = true) {
    this.rng = createRng(this.seed);
    this.player = createPlayer();
    this.score = 0;
    this.wave = 1;
    this.combo = 1;
    this.maxComboReached = 1;
    this.comboTimer = 0;
    this.waveCollected = 0;
    this.waveTarget = CONFIG.CRYSTALS_PER_WAVE_BASE;
    this.crystals = [];
    this.hazards = [];
    this.particles = [];
    this.popups = [];
    this.spawnTimer = 0.6;
    this.waveBannerTimer = startPlaying ? 1.5 : 0;
    this.shakeTimer = 0;
    this.deathReason = '';
    this.paused = false;
    this.state = startPlaying ? 'play' : 'start';

    for (let i = 0; i < 3; i++) {
      this.crystals.push(createCrystal(this.rng));
    }
    this.spawnHazard();
  }

  spawnHazard() {
    const p = this.player;
    if (this.wave >= 2 && this.rng() < 0.28) {
      const m = createMine(this.rng, this.wave);
      if (Math.hypot(m.x - p.x, m.y - p.y) > 180) {
        this.hazards.push(m);
        return;
      }
    }
    this.hazards.push(createAsteroid(this.rng, this.wave, p.x, p.y));
  }

  emitParticles(x, y, color, count = 12, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const sp = (0.3 + this.rng() * 0.7) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + this.rng() * 0.35,
        maxLife: 0.7,
        color,
        size: 2 + this.rng() * 3,
      });
    }
  }

  addPopup(x, y, text, color = CONFIG.COLORS.gold) {
    this.popups.push({ x, y, text, color, life: 0.9 });
  }

  tryDash(moveVec) {
    const p = this.player;
    if (p.dashTimer > 0 || p.energy < CONFIG.DASH_COST) return false;
    p.energy -= CONFIG.DASH_COST;
    p.dashTimer = CONFIG.DASH_DURATION;
    const dirX = moveVec.x !== 0 || moveVec.y !== 0 ? moveVec.x : Math.cos(p.angle);
    const dirY = moveVec.x !== 0 || moveVec.y !== 0 ? moveVec.y : Math.sin(p.angle);
    const len = Math.hypot(dirX, dirY) || 1;
    p.vx = (dirX / len) * CONFIG.DASH_SPEED;
    p.vy = (dirY / len) * CONFIG.DASH_SPEED;
    this.emitParticles(p.x, p.y, CONFIG.COLORS.shipDash, 10, 140);
    sound.playDash();
    return true;
  }

  update(dt, input) {
    // Animate background starfield in all states
    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > CONFIG.HEIGHT) {
        s.y = 0;
        s.x = this.rng() * CONFIG.WIDTH;
      }
    }

    if (this.state !== 'play' || this.paused) return;

    const p = this.player;
    const move = input.getMoveVector(p.x, p.y);
    if (input.consumeDash()) {
      this.tryDash(move);
    }

    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
    } else {
      p.vx += move.x * CONFIG.PLAYER_ACCEL * dt;
      p.vy += move.y * CONFIG.PLAYER_ACCEL * dt;
      const damp = Math.pow(CONFIG.PLAYER_FRICTION, dt * 60);
      p.vx *= damp;
      p.vy *= damp;
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > CONFIG.PLAYER_SPEED) {
        p.vx = (p.vx / speed) * CONFIG.PLAYER_SPEED;
        p.vy = (p.vy / speed) * CONFIG.PLAYER_SPEED;
      }
    }

    if (Math.hypot(move.x, move.y) > 0.1) {
      p.angle = Math.atan2(move.y, move.x);
    }

    p.x = Math.max(p.radius + 10, Math.min(CONFIG.WIDTH - p.radius - 10, p.x + p.vx * dt));
    p.y = Math.max(p.radius + 66, Math.min(CONFIG.HEIGHT - p.radius - 10, p.y + p.vy * dt));

    p.trail.push({ x: p.x, y: p.y, dash: p.dashTimer > 0 });
    if (p.trail.length > 10) p.trail.shift();

    p.energy = Math.min(CONFIG.ENERGY_MAX, p.energy + CONFIG.ENERGY_REGEN * dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (this.waveBannerTimer > 0) this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.combo > 1) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Crystal magnet & collection
    for (let i = this.crystals.length - 1; i >= 0; i--) {
      const c = this.crystals[i];
      c.pulse += dt * 4;
      const dx = p.x - c.x;
      const dy = p.y - c.y;
      const dist = Math.hypot(dx, dy);
      if (dist < CONFIG.MAGNET_RADIUS && dist > 1) {
        const pull = (1 - dist / CONFIG.MAGNET_RADIUS) * 260 * dt;
        c.x += (dx / dist) * pull;
        c.y += (dy / dist) * pull;
      }
      if (dist < p.radius + c.radius) {
        const gained = c.value * this.combo;
        this.score += gained;
        if (this.score > this.highScore) this.highScore = this.score;
        this.addPopup(c.x, c.y - 12, `+${gained}${this.combo > 1 ? ` x${this.combo}` : ''}`);
        this.emitParticles(c.x, c.y, CONFIG.COLORS.crystal, 14, 170);
        sound.playCrystal(this.combo);

        this.combo = Math.min(CONFIG.MAX_COMBO, this.combo + 1);
        if (this.combo > this.maxComboReached) this.maxComboReached = this.combo;
        this.comboTimer = CONFIG.COMBO_WINDOW;

        this.crystals.splice(i, 1);
        this.waveCollected += 1;

        if (this.waveCollected >= this.waveTarget) {
          this.advanceWave();
        } else {
          this.crystals.push(createCrystal(this.rng));
        }
      }
    }

    while (this.crystals.length < 3) {
      this.crystals.push(createCrystal(this.rng));
    }

    // Hazard spawning & movement
    this.spawnTimer -= dt;
    const maxHazards = Math.min(4 + this.wave * 2, 18);
    if (this.spawnTimer <= 0 && this.hazards.length < maxHazards) {
      this.spawnHazard();
      this.spawnTimer = Math.max(0.45, 1.5 - this.wave * 0.12);
    }

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.kind === 'mine') {
        h.pulse += dt * 5;
        const dx = p.x - h.x;
        const dy = p.y - h.y;
        const dist = Math.hypot(dx, dy) || 1;
        h.vx = (dx / dist) * h.speed;
        h.vy = (dy / dist) * h.speed;
      } else {
        h.rot += h.rotSpeed * dt;
      }

      h.x += h.vx * dt;
      h.y += h.vy * dt;

      if (h.x < -90 || h.x > CONFIG.WIDTH + 90 || h.y < -90 || h.y > CONFIG.HEIGHT + 90) {
        this.hazards.splice(i, 1);
        continue;
      }

      const dist = Math.hypot(p.x - h.x, p.y - h.y);
      if (dist < p.radius + h.radius - 3) {
        if (p.dashTimer > 0) {
          // Dash shatters hazards for bonus points
          this.score += 50 * this.combo;
          if (this.score > this.highScore) this.highScore = this.score;
          this.addPopup(h.x, h.y, `SHATTER +${50 * this.combo}`, CONFIG.COLORS.shipDash);
          this.emitParticles(h.x, h.y, CONFIG.COLORS.asteroid, 16, 220);
          sound.playShatter();
          this.hazards.splice(i, 1);
        } else if (p.invulnTimer <= 0) {
          this.handlePlayerHit(h.kind);
          this.hazards.splice(i, 1);
        }
      }
    }

    // Particles & popups
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 36 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  advanceWave() {
    this.wave += 1;
    this.waveCollected = 0;
    this.waveTarget = CONFIG.CRYSTALS_PER_WAVE_BASE + (this.wave - 1) * CONFIG.CRYSTALS_PER_WAVE_STEP;
    const bonus = CONFIG.WAVE_CLEAR_BONUS * (this.wave - 1);
    this.score += bonus;
    if (this.score > this.highScore) this.highScore = this.score;
    this.waveBannerTimer = 1.8;
    this.addPopup(CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 40, `WAVE ${this.wave}! +${bonus}`, CONFIG.COLORS.accent);
    sound.playWaveClear();
  }

  handlePlayerHit(kind) {
    const p = this.player;
    p.lives -= 1;
    p.invulnTimer = CONFIG.INVULN_DURATION;
    this.combo = 1;
    this.shakeTimer = 0.28;
    this.emitParticles(p.x, p.y, CONFIG.COLORS.danger, 22, 240);
    sound.playHit();

    if (p.lives <= 0) {
      this.deathReason = kind === 'mine' ? 'Destroyed by Pulse Mine' : 'Struck by Asteroid';
      this.state = 'gameover';
      sound.playGameOver();
    }
  }

  // Screenshot-only helper: freezes a representative state for headless capture (?state=start|play|gameover).
  applyScreenshotState(mode) {
    if (mode === 'start') {
      this.reset(false);
      this.state = 'start';
    } else if (mode === 'play') {
      this.reset(true);
      this.score = 1850;
      this.highScore = 2400;
      this.wave = 3;
      this.combo = 4;
      this.maxComboReached = 4;
      this.comboTimer = 2.6;
      this.waveCollected = 5;
      this.waveTarget = 10;
      this.player.x = CONFIG.WIDTH * 0.46;
      this.player.y = CONFIG.HEIGHT * 0.56;
      this.player.lives = 2;
      this.player.energy = 78;
      this.waveBannerTimer = 0;
      this.crystals = [
        { x: CONFIG.WIDTH * 0.62, y: CONFIG.HEIGHT * 0.42, radius: 13, pulse: 0.4, value: 100 },
        { x: CONFIG.WIDTH * 0.28, y: CONFIG.HEIGHT * 0.35, radius: 13, pulse: 1.8, value: 100 },
        { x: CONFIG.WIDTH * 0.74, y: CONFIG.HEIGHT * 0.68, radius: 13, pulse: 2.5, value: 100 },
      ];
      this.hazards = [
        {
          x: CONFIG.WIDTH * 0.36,
          y: CONFIG.HEIGHT * 0.48,
          vx: 80,
          vy: 40,
          radius: 26,
          rot: 0.4,
          rotSpeed: 1.2,
          offsets: [0.9, 1.05, 0.85, 1.1, 0.92, 1.0, 0.88],
          kind: 'asteroid',
        },
        {
          x: CONFIG.WIDTH * 0.68,
          y: CONFIG.HEIGHT * 0.3,
          vx: -60,
          vy: 70,
          radius: 22,
          rot: 1.1,
          rotSpeed: -1.4,
          offsets: [1.0, 0.82, 1.08, 0.9, 1.04, 0.86],
          kind: 'asteroid',
        },
        {
          x: CONFIG.WIDTH * 0.55,
          y: CONFIG.HEIGHT * 0.72,
          vx: 0,
          vy: 0,
          radius: 14,
          speed: 85,
          pulse: 0.8,
          kind: 'mine',
        },
      ];
      this.popups = [{ x: CONFIG.WIDTH * 0.46, y: CONFIG.HEIGHT * 0.49, text: '+400 x4', color: CONFIG.COLORS.gold, life: 0.7 }];
    } else if (mode === 'gameover') {
      this.reset(true);
      this.score = 4250;
      this.highScore = 4250;
      this.wave = 5;
      this.maxComboReached = 6;
      this.player.lives = 0;
      this.deathReason = 'Struck by Asteroid';
      this.state = 'gameover';
    }
  }
}
