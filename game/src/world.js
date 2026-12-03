// Game state and simulation: plots, stalls, staff, customers, days, settlement.
import { BUILDINGS, EVENTS, STAFF_NAMES, START_MONEY, DAY_SECONDS, GOAL_DAYS,
  GOAL_NET_WORTH, GOAL_REPUTATION, HIRE_COST, MAX_STAFF_PER_STALL, MAX_LEVEL,
  PLOT_COLS, PLOT_ROWS } from './config.js';
import { makeRng } from './random.js';

// Market geometry (canvas coordinates). Plots sit on a 4x3 grid with lanes between.
export const MARKET = { x: 24, y: 92, plotW: 196, plotH: 146, gapX: 18, gapY: 16 };
export function plotRect(i) {
  const col = i % PLOT_COLS, row = Math.floor(i / PLOT_COLS);
  return { x: MARKET.x + col * (MARKET.plotW + MARKET.gapX),
           y: MARKET.y + row * (MARKET.plotH + MARKET.gapY),
           w: MARKET.plotW, h: MARKET.plotH, col, row };
}
export const ENTRANCE = { x: 452, y: 692 };

export function buildingDef(id) { return BUILDINGS.find(b => b.id === id); }
export function upgradeCost(stall) {
  const def = buildingDef(stall.type);
  return Math.round(def.cost * 0.8 * stall.level);
}
export function stallPrice(stall) {
  const def = buildingDef(stall.type);
  return Math.round(def.price * (1 + 0.25 * (stall.level - 1)));
}
export function stallServiceTime(stall) {
  const def = buildingDef(stall.type);
  return def.service / (1 + 0.55 * stall.staff.length) / (1 + 0.15 * (stall.level - 1));
}
export function stallAppeal(stall) {
  const def = buildingDef(stall.type);
  return def.appeal * (1 + 0.3 * (stall.level - 1)) + stall.staff.length * 0.6;
}
export function netWorth(state) {
  let v = state.money;
  for (const p of state.plots) if (p.stall) v += Math.round(buildingDef(p.stall.type).cost * 0.6 * p.stall.level);
  return v;
}

export function newGame(seed = 20261203) {
  const rng = makeRng(seed);
  const state = {
    screen: 'title', // title | play | settle | won | lost | help
    rng, money: START_MONEY, day: 1, dayTime: 0, speed: 1, paused: false,
    reputation: 50, customersServed: 0, totalEarned: 0,
    plots: Array.from({ length: PLOT_COLS * PLOT_ROWS }, () => ({ stall: null })),
    customers: [], floaters: [], selected: -1, panel: 'build', // build | stall | staff
    event: EVENTS[0], history: [], lastSettlement: null, spawnTimer: 1,
    message: '', messageT: 0, staffSeq: 0, soundOn: true, won: false,
    today: freshDayStats(),
  };
  rollEvent(state);
  return state;
}
function freshDayStats() { return { income: 0, served: 0, lost: 0 }; }
export function rollEvent(state) {
  state.event = state.day === 1 ? EVENTS[0] : state.rng.pick(EVENTS);
}

export function say(state, text) { state.message = text; state.messageT = 4; }

export function buildStall(state, plotIndex, typeId) {
  const plot = state.plots[plotIndex];
  const def = buildingDef(typeId);
  if (!plot || plot.stall) return false;
  if (state.money < def.cost) { say(state, `Not enough money for ${def.name} ($${def.cost}).`); return false; }
  state.money -= def.cost;
  plot.stall = { type: typeId, level: 1, staff: [], queue: [], busy: 0, sales: 0, earned: 0, builtDay: state.day };
  state.panel = 'stall';
  say(state, `${def.name} built! Hire staff to serve faster.`);
  return true;
}

export function hireStaff(state, stall) {
  const def = buildingDef(stall.type);
  if (stall.staff.length >= MAX_STAFF_PER_STALL) { say(state, 'This stall is fully staffed.'); return false; }
  if (state.money < HIRE_COST) { say(state, `Hiring costs $${HIRE_COST}.`); return false; }
  state.money -= HIRE_COST;
  const name = STAFF_NAMES[state.staffSeq++ % STAFF_NAMES.length];
  stall.staff.push({ name, wage: def.wage, sales: 0 });
  say(state, `${name} hired at ${def.name} ($${def.wage}/day).`);
  return true;
}

export function fireStaff(state, stall) {
  if (!stall.staff.length) return false;
  const gone = stall.staff.pop();
  say(state, `${gone.name} let go.`);
  return true;
}

export function upgradeStall(state, stall) {
  if (stall.level >= MAX_LEVEL) { say(state, 'Already at max level.'); return false; }
  const cost = upgradeCost(stall);
  if (state.money < cost) { say(state, `Upgrade costs $${cost}.`); return false; }
  state.money -= cost; stall.level++;
  say(state, `${buildingDef(stall.type).name} upgraded to Lv.${stall.level}!`);
  return true;
}

export function demolish(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.stall) return false;
  const refund = Math.round(buildingDef(plot.stall.type).cost * 0.3);
  state.money += refund; plot.stall = null; state.panel = 'build';
  say(state, `Stall removed. Refunded $${refund}.`);
  return true;
}

function openStalls(state) {
  const list = [];
  state.plots.forEach((p, i) => { if (p.stall) list.push({ stall: p.stall, index: i }); });
  return list;
}

function spawnCustomer(state) {
  const stalls = openStalls(state);
  if (!stalls.length) return;
  // Weighted pick by appeal.
  let total = 0; for (const s of stalls) total += stallAppeal(s.stall);
  let r = state.rng.next() * total, chosen = stalls[0];
  for (const s of stalls) { r -= stallAppeal(s.stall); if (r <= 0) { chosen = s; break; } }
  const rect = plotRect(chosen.index);
  const laneX = rect.x + rect.w / 2 + state.rng.range(-55, 55);
  const colLaneX = rect.x - 9; // vertical lane in the gap left of the plot column
  state.customers.push({
    x: ENTRANCE.x + state.rng.range(-30, 30), y: ENTRANCE.y,
    tx: colLaneX, ty: 648, // stroll along the entrance lane, up the column lane, then to the stall front
    path: [{ x: colLaneX, y: rect.y + rect.h + 8 }, { x: laneX, y: rect.y + rect.h + 6 }], leg: 0,
    plot: chosen.index, state: 'walk', wait: 0, patience: state.rng.range(10, 18),
    hue: state.rng.int(0, 359), bob: state.rng.range(0, 6.28), speed: state.rng.range(55, 85),
  });
}

export function update(state, dt) {
  if (state.screen !== 'play' || state.paused) return;
  const step = dt * state.speed;
  state.dayTime += step;
  if (state.messageT > 0) state.messageT -= step;
  for (const f of state.floaters) { f.y -= 22 * step; f.t -= step; }
  state.floaters = state.floaters.filter(f => f.t > 0);

  // Customer arrivals scale with total appeal, reputation and the day's event.
  const stalls = openStalls(state);
  const appeal = stalls.reduce((s, x) => s + stallAppeal(x.stall), 0);
  state.spawnTimer -= step;
  if (state.spawnTimer <= 0 && stalls.length) {
    spawnCustomer(state);
    const rate = Math.max(0.8, 4.4 - appeal * 0.07) / state.event.demand / (0.7 + state.reputation / 100);
    state.spawnTimer = rate * state.rng.range(0.6, 1.3);
  }

  // Serve queues at each stall.
  for (const { stall, index } of stalls) {
    if (stall.busy > 0) stall.busy -= step;
    if (stall.busy <= 0 && stall.queue.length) {
      const cust = stall.queue.shift();
      const price = stallPrice(stall);
      state.money += price; state.totalEarned += price;
      state.today.income += price; state.today.served++;
      state.customersServed++; stall.sales++; stall.earned += price;
      if (stall.staff.length) stall.staff[stall.sales % stall.staff.length].sales++;
      stall.busy = stallServiceTime(stall);
      const rect = plotRect(index);
      state.floaters.push({ x: rect.x + rect.w / 2, y: rect.y + 30, text: `+$${price}`, t: 1.2, color: '#ffe66d' });
      cust.state = 'leave'; cust.tx = ENTRANCE.x; cust.ty = ENTRANCE.y;
      state.reputation = Math.min(100, state.reputation + 0.02);
    }
  }

  // Move customers.
  for (const c of state.customers) {
    const dx = c.tx - c.x, dy = c.ty - c.y, dist = Math.hypot(dx, dy);
    if (dist > 4) { c.x += (dx / dist) * c.speed * step; c.y += (dy / dist) * c.speed * step; c.bob += step * 10; }
    else if (c.state === 'walk' && c.leg < c.path.length) { const p = c.path[c.leg++]; c.tx = p.x; c.ty = p.y; }
    else if (c.state === 'walk') {
      const stall = state.plots[c.plot].stall;
      if (stall && stall.queue.length < 5) { stall.queue.push(c); c.state = 'queue'; }
      else { c.state = 'leave'; c.tx = ENTRANCE.x; c.ty = ENTRANCE.y; state.today.lost++; state.reputation = Math.max(0, state.reputation - 0.15); }
    } else if (c.state === 'queue') {
      c.wait += step;
      const stall = state.plots[c.plot].stall;
      if (stall) {
        const qi = stall.queue.indexOf(c), rect = plotRect(c.plot);
        c.tx = rect.x + rect.w / 2 - 44 + qi * 22; c.ty = rect.y + rect.h + 8;
      }
      if (c.wait > c.patience) {
        if (stall) stall.queue = stall.queue.filter(q => q !== c);
        c.state = 'leave'; c.tx = ENTRANCE.x; c.ty = ENTRANCE.y;
        state.today.lost++; state.reputation = Math.max(0, state.reputation - 0.25);
      }
    }
  }
  state.customers = state.customers.filter(c => !(c.state === 'leave' && Math.hypot(c.x - ENTRANCE.x, c.y - ENTRANCE.y) < 14));

  if (state.dayTime >= DAY_SECONDS) settleDay(state);
}

export function settleDay(state) {
  let upkeep = 0, wages = 0;
  for (const p of state.plots) if (p.stall) {
    upkeep += buildingDef(p.stall.type).upkeep * p.stall.level;
    wages += p.stall.staff.reduce((s, x) => s + x.wage, 0);
  }
  upkeep = Math.round(upkeep * (state.event.upkeepMul ?? 1));
  const income = state.today.income;
  const net = income - upkeep - wages;
  // Income was added to money live during the day, so settlement only charges costs.
  state.money -= upkeep + wages;
  if (state.event.repBonus && state.today.served >= 8) state.reputation = Math.min(100, state.reputation + state.event.repBonus);
  const record = { day: state.day, income, upkeep, wages, net, served: state.today.served, lost: state.today.lost,
    event: state.event.name, moneyAfter: state.money, netWorth: netWorth(state), reputation: Math.round(state.reputation) };
  state.history.push(record);
  state.lastSettlement = record;
  state.customers = [];
  for (const p of state.plots) if (p.stall) { p.stall.queue = []; p.stall.busy = 0; }
  if (state.money < 0) { state.screen = 'lost'; return; }
  if (!state.won && state.day >= GOAL_DAYS && netWorth(state) >= GOAL_NET_WORTH && state.reputation >= GOAL_REPUTATION) {
    state.won = true; state.screen = 'won'; return;
  }
  state.screen = 'settle';
}

export function nextDay(state) {
  state.day++; state.dayTime = 0; state.today = freshDayStats();
  rollEvent(state);
  state.screen = 'play';
  say(state, `Day ${state.day}: ${state.event.name}. ${state.event.text}`);
}

export function saveGame(state) {
  const data = { money: state.money, day: state.day, reputation: state.reputation,
    customersServed: state.customersServed, totalEarned: state.totalEarned,
    plots: state.plots.map(p => p.stall ? { type: p.stall.type, level: p.stall.level,
      staff: p.stall.staff.map(s => ({ name: s.name, wage: s.wage, sales: s.sales })),
      sales: p.stall.sales, earned: p.stall.earned, builtDay: p.stall.builtDay } : null),
    history: state.history, staffSeq: state.staffSeq, won: state.won };
  try { localStorage.setItem('neon-night-market-save', JSON.stringify(data)); return true; } catch { return false; }
}

export function loadGame(state) {
  try {
    const raw = localStorage.getItem('neon-night-market-save');
    if (!raw) return false;
    const d = JSON.parse(raw);
    state.money = d.money; state.day = d.day; state.reputation = d.reputation;
    state.customersServed = d.customersServed; state.totalEarned = d.totalEarned;
    state.plots = d.plots.map(s => ({ stall: s ? { ...s, queue: [], busy: 0 } : null }));
    state.history = d.history || []; state.staffSeq = d.staffSeq || 0; state.won = !!d.won;
    state.dayTime = 0; state.today = freshDayStats(); state.customers = [];
    rollEvent(state); state.screen = 'play';
    return true;
  } catch { return false; }
}
