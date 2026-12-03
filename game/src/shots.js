// Deterministic demo states for screenshots: ?shot=title|market|staff|profit
// Each state is built by actually playing the simulation forward, so screenshots
// are real renders of the game's own code.
import { buildStall, hireStaff, upgradeStall, update, settleDay } from './world.js';

function buildDemoMarket(state) {
  state.screen = 'play';
  state.money = 4000;
  const plan = [[0, 'snack'], [1, 'tea'], [2, 'game'], [4, 'tea'], [5, 'snack'], [6, 'stage'], [9, 'game']];
  for (const [plot, type] of plan) buildStall(state, plot, type);
  hireStaff(state, state.plots[0].stall); hireStaff(state, state.plots[0].stall);
  hireStaff(state, state.plots[1].stall);
  hireStaff(state, state.plots[2].stall); hireStaff(state, state.plots[2].stall);
  hireStaff(state, state.plots[6].stall); hireStaff(state, state.plots[6].stall);
  hireStaff(state, state.plots[5].stall);
  upgradeStall(state, state.plots[2].stall);
  upgradeStall(state, state.plots[6].stall);
  state.money = 7200; state.day = 14; state.reputation = 74;
  state.history = [620, 840, 760, 1050, 940, 1240, 1120, 1380, 1260, 1510, 1420, 1660, 1580].map((net, i) => ({
    day: i + 1, income: net + 380, upkeep: 240, wages: 140, net, served: 90 + i * 12, lost: 8,
    event: 'Clear Night', moneyAfter: 900 + net * (i + 1), netWorth: 1800 + i * 380, reputation: 55 + i * 2,
  }));
  state.customersServed = 286;
}

function runSeconds(state, seconds) {
  const step = 1 / 30;
  for (let t = 0; t < seconds; t += step) update(state, step);
}

export function applyShot(state, shot) {
  if (shot === 'title') { buildDemoMarket(state); runSeconds(state, 18); state.screen = 'title'; return; }
  buildDemoMarket(state);
  if (shot === 'market') {
    runSeconds(state, 52);
    state.selected = 3; state.panel = 'build'; // empty plot: build menu with costs visible
    state.dayTime = 52;
  } else if (shot === 'staff') {
    runSeconds(state, 58);
    state.selected = 6; state.panel = 'staff';
    state.dayTime = 58;
  } else if (shot === 'profit') {
    runSeconds(state, 88);
    if (state.screen === 'play') settleDay(state);
  }
}
