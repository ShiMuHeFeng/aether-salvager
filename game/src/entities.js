// Entity factories and deterministic PRNG helper for Aether Salvager.
import { CONFIG } from './config.js';

export function createRng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createPlayer() {
  return {
    x: CONFIG.WIDTH / 2,
    y: CONFIG.HEIGHT / 2 + 40,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: CONFIG.PLAYER_RADIUS,
    lives: CONFIG.START_LIVES,
    energy: CONFIG.ENERGY_MAX,
    dashTimer: 0,
    invulnTimer: 0,
    trail: [],
  };
}

export function createCrystal(rng) {
  const margin = 80;
  return {
    x: margin + rng() * (CONFIG.WIDTH - margin * 2),
    y: 100 + rng() * (CONFIG.HEIGHT - 170),
    radius: CONFIG.CRYSTAL_RADIUS,
    pulse: rng() * Math.PI * 2,
    value: CONFIG.CRYSTAL_BASE_SCORE,
  };
}

export function createAsteroid(rng, wave, playerX, playerY) {
  const edge = Math.floor(rng() * 4);
  let x = 0;
  let y = 0;
  const pad = 40;
  if (edge === 0) {
    x = rng() * CONFIG.WIDTH;
    y = -pad;
  } else if (edge === 1) {
    x = CONFIG.WIDTH + pad;
    y = rng() * CONFIG.HEIGHT;
  } else if (edge === 2) {
    x = rng() * CONFIG.WIDTH;
    y = CONFIG.HEIGHT + pad;
  } else {
    x = -pad;
    y = rng() * CONFIG.HEIGHT;
  }

  // Aim roughly toward player's general quadrant with spread
  const targetX = playerX + (rng() - 0.5) * 320;
  const targetY = playerY + (rng() - 0.5) * 240;
  const angle = Math.atan2(targetY - y, targetX - x);
  const speed = 110 + Math.min(wave * 18, 220) + rng() * 70;
  const radius = 18 + rng() * 18;
  const sides = 6 + Math.floor(rng() * 3);
  const offsets = Array.from({ length: sides }, () => 0.78 + rng() * 0.36);

  return {
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rot: rng() * Math.PI * 2,
    rotSpeed: (rng() - 0.5) * 2.6,
    offsets,
    kind: 'asteroid',
  };
}

export function createMine(rng, wave) {
  const margin = 90;
  return {
    x: margin + rng() * (CONFIG.WIDTH - margin * 2),
    y: 110 + rng() * (CONFIG.HEIGHT - 180),
    vx: 0,
    vy: 0,
    radius: 14,
    speed: 65 + Math.min(wave * 10, 120),
    pulse: rng() * Math.PI * 2,
    kind: 'mine',
  };
}

export function createStarfield(rng, count = 90) {
  return Array.from({ length: count }, () => ({
    x: rng() * CONFIG.WIDTH,
    y: rng() * CONFIG.HEIGHT,
    size: 0.8 + rng() * 1.8,
    alpha: 0.25 + rng() * 0.65,
    speed: 6 + rng() * 18,
  }));
}
