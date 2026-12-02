# Aether Salvager

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ShiMuHeFeng/aether-salvager/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ShiMuHeFeng/aether-salvager/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original offline HTML5 Canvas arcade game built for the **Make the best arcade game** bounty on make.fun.

- **Bounty**: https://make.fun/bounty/best-arcade-game-20261201-2000
- **License**: MIT (`LICENSE`)

## Gameplay

Pilot the **Aether Salvager** craft through an escalating deep-space debris field:
- **Collect Aether Crystals** to earn points and build your **Combo Multiplier** (up to `x8`).
- **Dash** through incoming **Asteroids** and **Pulse Mines** to shatter them for bonus points, or weave around them to protect your 3 lives.
- **Wave Progression**: Each wave requires more crystals and spawns faster asteroids and homing pulse mines.

## Controls

- **Keyboard**: `WASD` or `Arrow Keys` to pilot, `SPACE` / `Shift` to Dash, `P` to pause, `R` to instant-restart, `M` to mute WebAudio SFX.
- **Mouse**: Move pointer to steer, `Click` to Dash (and to start/restart on overlays).

## Running Locally

Start the local static server (Node 22+):

```bash
node serve.ts
```

Then open `http://127.0.0.1:8080` in a desktop browser.

To generate the submission output and `dossier.json`:

```bash
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun — https://make.fun/?ref=ggtjjjat
