// Game configuration constants for Aether Salvager.
export const CONFIG = {
  // Logical coordinate space (16:9 widescreen arcade)
  WIDTH: 1280,
  HEIGHT: 720,

  // Player ship physics & dash
  PLAYER_RADIUS: 18,
  PLAYER_SPEED: 380,
  PLAYER_ACCEL: 2400,
  PLAYER_FRICTION: 0.88,
  DASH_SPEED: 880,
  DASH_DURATION: 0.18,
  DASH_COST: 35,
  ENERGY_MAX: 100,
  ENERGY_REGEN: 24,
  INVULN_DURATION: 1.6,
  START_LIVES: 3,

  // Crystal & combo scoring
  CRYSTAL_RADIUS: 13,
  CRYSTAL_BASE_SCORE: 100,
  COMBO_WINDOW: 3.5,
  MAX_COMBO: 8,
  MAGNET_RADIUS: 110,

  // Wave progression
  CRYSTALS_PER_WAVE_BASE: 6,
  CRYSTALS_PER_WAVE_STEP: 2,
  WAVE_CLEAR_BONUS: 250,

  // Palette (high-contrast arcade neon)
  COLORS: {
    bgTop: '#060913',
    bgBottom: '#0d1529',
    grid: 'rgba(56, 189, 248, 0.06)',
    ship: '#38bdf8',
    shipCore: '#e0f2fe',
    shipDash: '#f472b6',
    crystal: '#2dd4bf',
    crystalGlow: 'rgba(45, 212, 191, 0.35)',
    asteroid: '#fb7185',
    asteroidEdge: '#fda4af',
    mine: '#f59e0b',
    mineGlow: 'rgba(245, 158, 11, 0.35)',
    hudText: '#f8fafc',
    hudMuted: '#94a3b8',
    accent: '#38bdf8',
    danger: '#f43f5e',
    gold: '#fbbf24',
  },
};
