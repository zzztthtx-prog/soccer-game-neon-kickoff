// Neon Kickoff — boot and the one loop. The game runs on a fixed 1280×800
// canvas, scaled by CSS to fit the window, and plays with keyboard + mouse.

import { CANVAS_H, CANVAS_W } from './config.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { toggleMute, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;
const ctx = canvas.getContext('2d');

const input = createInput(canvas);
const world = createWorld();
window.__game = world; // for play-testing: score, phase, ball and players

// Screenshot scenes (?shot=title|play|goal|fulltime) pose the real game.
const params = new URLSearchParams(window.location.search);
applyShot(world, params.get('shot'));

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  world.tick(input, dt, now);
  render(ctx, world, now);
  requestAnimationFrame(frame);
}

// M lives outside the input module: it only ever mutes. Title and full-time
// restarts are the world's own any-key handling; Enter and R both count.
window.addEventListener('keydown', (e) => {
  unlockAudio();
  if (e.key === 'm' || e.key === 'M') {
    const muted = toggleMute();
    world.message = {
      text: muted ? 'MUTED' : 'SOUND ON',
      sub: '',
      until: performance.now() + 900,
    };
  }
});

canvas.addEventListener('pointerdown', () => unlockAudio(), { once: true });

requestAnimationFrame(frame);
