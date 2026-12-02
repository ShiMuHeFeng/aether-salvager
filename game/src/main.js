// Entry point: wires GameWorld, InputController, GameRenderer, and WebAudio.
import { sound } from './audio.js';
import { InputController } from './input.js';
import { GameRenderer } from './render.js';
import { GameWorld } from './world.js';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed')) || 1;
// Screenshot-only URL parameter (?state=start|play|gameover) to freeze a state for headless capture.
const shotState = params.get('state');

const world = new GameWorld(seed);
const renderer = new GameRenderer(canvas);

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

const input = new InputController(canvas, (action) => {
  sound.unlock();
  if (action === 'toggle_mute') {
    sound.muted = !sound.muted;
    announce(sound.muted ? 'Sound off' : 'Sound on');
    return;
  }
  if (action === 'toggle_pause') {
    if (world.state === 'play') {
      world.paused = !world.paused;
      announce(world.paused ? 'Game paused' : 'Game resumed');
    }
    return;
  }
  if (action === 'restart') {
    world.reset(true);
    announce('Game restarted');
    return;
  }
  if (world.state === 'start' && (action === 'dash_or_start' || action === 'start_or_restart' || action === 'pointer_action')) {
    world.reset(true);
    announce('Game started');
  } else if (world.state === 'gameover' && (action === 'dash_or_start' || action === 'start_or_restart' || action === 'pointer_action')) {
    world.reset(true);
    announce('Game restarted');
  }
});

if (shotState === 'start' || shotState === 'play' || shotState === 'gameover') {
  world.applyScreenshotState(shotState);
  renderer.render(world);
} else {
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    world.update(dt, input);
    renderer.render(world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
