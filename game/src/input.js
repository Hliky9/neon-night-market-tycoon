// Mouse + keyboard input. Buttons are hit-tested against render.js's registry.
import { buttons } from './render.js';
import { plotRect, buildStall, hireStaff, fireStaff, upgradeStall, demolish,
  settleDay, nextDay, saveGame, loadGame, say } from './world.js';
import { BUILDINGS, PLOT_COLS } from './config.js';

let audioCtx = null;
export function beep(state, freq = 660, dur = 0.07) {
  if (!state.soundOn) return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.06, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* sound is optional */ }
}

export function handleAction(state, id, data) {
  const stall = state.selected >= 0 ? state.plots[state.selected].stall : null;
  switch (id) {
    case 'start': state.screen = 'play'; say(state, 'Day 1: click an empty plot and build your first stall!'); beep(state, 880); break;
    case 'help': state.screen = 'help'; break;
    case 'backTitle': state.screen = 'title'; break;
    case 'load': if (loadGame(state)) say(state, 'Saved market loaded.'); else say(state, 'No saved market found.'); break;
    case 'restart': location.reload(); break;
    case 'pause': state.paused = !state.paused; break;
    case 'speed': state.speed = state.speed === 1 ? 2 : state.speed === 2 ? 3 : 1; break;
    case 'sound': state.soundOn = !state.soundOn; break;
    case 'build': if (state.selected >= 0 && buildStall(state, state.selected, data)) beep(state, 520); break;
    case 'hire': if (stall && hireStaff(state, stall)) beep(state, 740); break;
    case 'fire': if (stall) fireStaff(state, stall); break;
    case 'upgrade': if (stall && upgradeStall(state, stall)) beep(state, 980); break;
    case 'demolish': if (state.selected >= 0) demolish(state, state.selected); break;
    case 'showStaff': state.panel = 'staff'; break;
    case 'backPanel': state.panel = 'stall'; break;
    case 'endDay': if (state.screen === 'play') settleDay(state); break;
    case 'nextDay': nextDay(state); beep(state, 880); break;
    case 'continue': state.screen = 'play'; state.day++; state.dayTime = 0; break;
  }
}

export function attachInput(canvas, state, toGameCoords) {
  canvas.addEventListener('pointerdown', (ev) => {
    const { x, y } = toGameCoords(ev);
    for (let i = buttons.length - 1; i >= 0; i--) {
      const b = buttons[i];
      if (!b.disabled && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        handleAction(state, b.id, b.data); return;
      }
    }
    if (state.screen !== 'play') return;
    for (let i = 0; i < 12; i++) {
      const r = plotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        state.selected = i;
        state.panel = state.plots[i].stall ? 'stall' : 'build';
        beep(state, 440, 0.04);
        return;
      }
    }
  });
  window.addEventListener('keydown', (ev) => {
    if (state.screen === 'title' && (ev.key === 'Enter' || ev.key === ' ')) { handleAction(state, 'start'); return; }
    if (state.screen === 'settle' && (ev.key === 'Enter' || ev.key === ' ')) { handleAction(state, 'nextDay'); return; }
    if (state.screen !== 'play') return;
    const k = ev.key;
    if (k >= '1' && k <= '4') { if (state.selected >= 0) handleAction(state, 'build', BUILDINGS[Number(k) - 1].id); }
    else if (k === ' ') { ev.preventDefault(); handleAction(state, 'endDay'); }
    else if (k === 'p' || k === 'P') handleAction(state, 'pause');
    else if (k === 'h' || k === 'H') handleAction(state, 'hire');
    else if (k === 'u' || k === 'U') handleAction(state, 'upgrade');
    else if (k === 's' || k === 'S') say(state, saveGame(state) ? 'Market saved.' : 'Save failed.');
    else if (k === 'l' || k === 'L') handleAction(state, 'load');
    else if (k.startsWith('Arrow')) {
      ev.preventDefault();
      let s = state.selected < 0 ? 0 : state.selected;
      if (k === 'ArrowRight') s = Math.min(11, s + 1);
      if (k === 'ArrowLeft') s = Math.max(0, s - 1);
      if (k === 'ArrowDown') s = Math.min(11, s + PLOT_COLS);
      if (k === 'ArrowUp') s = Math.max(0, s - PLOT_COLS);
      state.selected = s;
      state.panel = state.plots[s].stall ? 'stall' : 'build';
    }
  });
}
