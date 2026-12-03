// Neon Night Market Tycoon — entry point. Canvas game, keyboard + mouse, offline.
import { VIEW } from './config.js';
import { newGame, update } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const state = newGame(shot ? 424242 : (Date.now() % 1000000000));
if (shot) applyShot(state, shot);

// Scale the fixed 1280x720 stage to fit the window, keeping aspect ratio.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fit); fit();

function toGameCoords(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * VIEW.w, y: ((ev.clientY - r.top) / r.height) * VIEW.h };
}
attachInput(canvas, state, toGameCoords);

const status = document.getElementById('status');
let last = performance.now(), statusT = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!shot) update(state, dt); // screenshot states stay frozen for clean captures
  render(ctx, state, now / 1000);
  statusT -= dt;
  if (statusT <= 0) {
    statusT = 1;
    status.textContent = `Day ${state.day}, money $${state.money}, reputation ${Math.round(state.reputation)}, ${state.customers.length} visitors in the market.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
