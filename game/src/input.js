// Unified keyboard + mouse/pointer input handler.
import { CONFIG } from './config.js';

export class InputController {
  constructor(canvas, onAction) {
    this.canvas = canvas;
    this.onAction = onAction;
    this.keys = new Set();
    this.mouseActive = false;
    this.mouseX = CONFIG.WIDTH / 2;
    this.mouseY = CONFIG.HEIGHT / 2;
    this.dashQueued = false;

    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
    this._onPointerMove = (e) => this.handlePointerMove(e);
    this._onPointerDown = (e) => this.handlePointerDown(e);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
  }

  handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      this.mouseActive = false;
    }

    if (code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
      this.dashQueued = true;
      this.onAction('dash_or_start');
    } else if (code === 'Enter') {
      this.onAction('start_or_restart');
    } else if (code === 'KeyR') {
      this.onAction('restart');
    } else if (code === 'KeyM') {
      this.onAction('toggle_mute');
    } else if (code === 'KeyP') {
      this.onAction('toggle_pause');
    }
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  toLogicalCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CONFIG.WIDTH / Math.max(1, rect.width);
    const scaleY = CONFIG.HEIGHT / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  handlePointerMove(e) {
    const pos = this.toLogicalCoords(e);
    this.mouseX = pos.x;
    this.mouseY = pos.y;
    this.mouseActive = true;
  }

  handlePointerDown(e) {
    const pos = this.toLogicalCoords(e);
    this.mouseX = pos.x;
    this.mouseY = pos.y;
    this.mouseActive = true;
    this.dashQueued = true;
    this.onAction('pointer_action', pos);
  }

  getMoveVector(playerX, playerY) {
    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      return { x: dx / len, y: dy / len };
    }

    if (this.mouseActive) {
      const mdx = this.mouseX - playerX;
      const mdy = this.mouseY - playerY;
      const dist = Math.hypot(mdx, mdy);
      if (dist > 8) {
        const strength = Math.min(1, dist / 60);
        return { x: (mdx / dist) * strength, y: (mdy / dist) * strength };
      }
    }

    return { x: 0, y: 0 };
  }

  consumeDash() {
    const q = this.dashQueued;
    this.dashQueued = false;
    return q;
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
  }
}
