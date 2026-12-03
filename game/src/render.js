// Canvas rendering: neon night market, stalls, customers, HUD and panels.
// Everything is drawn with code (no image assets), so the game is fully offline.
import { BUILDINGS, GOAL_DAYS, GOAL_NET_WORTH, GOAL_REPUTATION, HIRE_COST, MAX_LEVEL, MAX_STAFF_PER_STALL, DAY_SECONDS } from './config.js';
import { plotRect, buildingDef, upgradeCost, stallPrice, netWorth, ENTRANCE } from './world.js';

export const PANEL = { x: 896, y: 92, w: 360, h: 470 };
export const buttons = []; // rebuilt every frame: {x,y,w,h,id,label,disabled}
function btn(x, y, w, h, id, label, opts = {}) {
  const b = { x, y, w, h, id, label, disabled: !!opts.disabled, data: opts.data };
  buttons.push(b);
  return b;
}
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size = 16, color = '#f5f6fa', align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function drawButton(ctx, b, accent = '#6c5ce7') {
  rr(ctx, b.x, b.y, b.w, b.h, 9);
  ctx.fillStyle = b.disabled ? '#2f3542' : accent; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 15, b.disabled ? '#a4b0be' : '#ffffff', 'center', 700);
}

function drawBackground(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#141033'); g.addColorStop(0.55, '#241447'); g.addColorStop(1, '#120e2a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // stars
  ctx.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % 1280, y = (i * 97) % 210;
    ctx.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.7 + i);
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // moon
  ctx.fillStyle = '#ffeaa7'; ctx.beginPath(); ctx.arc(1215, 52, 22, 0, 7); ctx.fill();
  ctx.fillStyle = '#141033'; ctx.beginPath(); ctx.arc(1226, 45, 19, 0, 7); ctx.fill();
  // string lights across the market
  for (let row = 0; row < 3; row++) {
    const y0 = 84 + row * 162;
    ctx.strokeStyle = 'rgba(255,214,120,.35)'; ctx.beginPath();
    ctx.moveTo(18, y0); ctx.quadraticCurveTo(450, y0 + 26, 884, y0); ctx.stroke();
    for (let i = 0; i <= 24; i++) {
      const x = 18 + (866 * i) / 24, y = y0 + Math.sin((i / 24) * Math.PI) * 13;
      const colors = ['#ff6b81', '#feca57', '#48dbfb', '#1dd1a1', '#f368e0'];
      ctx.fillStyle = colors[i % colors.length];
      ctx.shadowColor = colors[i % colors.length]; ctx.shadowBlur = 9;
      ctx.beginPath(); ctx.arc(x, y + 5, 3.4, 0, 7); ctx.fill();
    }
    ctx.shadowBlur = 0;
  }
  // ground lanes
  ctx.fillStyle = '#1d1740'; rr(ctx, 14, 84, 874, 492, 14); ctx.fill();
  ctx.fillStyle = '#241c4e'; rr(ctx, 14, 576, 874, 118, 14); ctx.fill();
  text(ctx, '▼  MARKET ENTRANCE  ▼', ENTRANCE.x, 600, 14, '#a29bfe', 'center', 700);
}

function drawStall(ctx, state, index, t) {
  const r = plotRect(index), stall = state.plots[index].stall;
  const selected = state.selected === index;
  rr(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fillStyle = stall ? '#2d2160' : 'rgba(255,255,255,.05)'; ctx.fill();
  ctx.lineWidth = selected ? 3 : 1.5;
  ctx.strokeStyle = selected ? '#ffe66d' : 'rgba(255,255,255,.22)';
  if (!stall) ctx.setLineDash([7, 6]);
  ctx.stroke(); ctx.setLineDash([]);
  if (!stall) {
    text(ctx, '＋', r.x + r.w / 2, r.y + 52, 34, '#a29bfe', 'center', 700);
    text(ctx, 'Empty Plot', r.x + r.w / 2, r.y + 88, 16, '#dfe6e9', 'center', 700);
    text(ctx, 'Click to build', r.x + r.w / 2, r.y + 110, 13, '#a4b0be', 'center', 600);
    return;
  }
  const def = buildingDef(stall.type);
  // stall body + awning
  ctx.fillStyle = '#3d2b7a'; rr(ctx, r.x + 16, r.y + 52, r.w - 32, 66, 8); ctx.fill();
  ctx.fillStyle = def.roof;
  ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + 54); ctx.lineTo(r.x + r.w - 8, r.y + 54);
  ctx.lineTo(r.x + r.w - 24, r.y + 30); ctx.lineTo(r.x + 24, r.y + 30); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.85)' : def.roof; ctx.fillRect(r.x + 20 + i * 27, r.y + 50, 14, 7); }
  // lanterns
  for (const lx of [r.x + 26, r.x + r.w - 26]) {
    ctx.fillStyle = '#ff6b81'; ctx.shadowColor = '#ff6b81'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(lx, r.y + 66, 7, 9, 0, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  }
  text(ctx, def.icon, r.x + 34, r.y + 86, 30, '#fff', 'center');
  text(ctx, def.name, r.x + 58, r.y + 76, 17, '#ffffff', 'left', 800);
  text(ctx, `Lv.${stall.level}  ·  $${stallPrice(stall)}/sale`, r.x + 58, r.y + 97, 13, '#ffe66d', 'left', 700);
  // staff figures behind counter
  stall.staff.forEach((s, i) => {
    const sx = r.x + 44 + i * 34, sy = r.y + 112;
    ctx.fillStyle = '#f7d794'; ctx.beginPath(); ctx.arc(sx, sy - 8, 6, 0, 7); ctx.fill();
    ctx.fillStyle = def.color; rr(ctx, sx - 7, sy - 2, 14, 13, 4); ctx.fill();
    ctx.fillStyle = '#e84118'; ctx.fillRect(sx - 7, sy - 15, 14, 4);
  });
  if (!stall.staff.length) text(ctx, 'no staff — slow!', r.x + r.w / 2, r.y + 112, 12, '#ff9f43', 'center', 700);
  // queue dots + sales
  text(ctx, `👥 ${stall.queue.length} waiting · ${stall.sales} sold`, r.x + r.w / 2, r.y + r.h - 12, 12, '#a4b0be', 'center', 600);
  if (stall.busy > 0) { ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(r.x + r.w - 18, r.y + 16, 4 + Math.sin(t * 8) * 1.2, 0, 7); ctx.fill(); }
}

function drawCustomer(ctx, c) {
  const bobY = Math.sin(c.bob) * 2;
  ctx.fillStyle = `hsl(${c.hue} 75% 62%)`;
  rr(ctx, c.x - 6, c.y - 4 + bobY, 12, 15, 5); ctx.fill();
  ctx.fillStyle = '#f7d794'; ctx.beginPath(); ctx.arc(c.x, c.y - 10 + bobY, 5.5, 0, 7); ctx.fill();
  ctx.fillStyle = `hsl(${(c.hue + 140) % 360} 70% 45%)`; ctx.fillRect(c.x - 6, c.y - 16 + bobY, 12, 4);
}

function drawHud(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,32,.88)'; ctx.fillRect(0, 0, 1280, 76);
  ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(0, 76); ctx.lineTo(1280, 76); ctx.stroke();
  text(ctx, '🏮 NEON NIGHT MARKET TYCOON', 22, 26, 19, '#ffe66d', 'left', 800);
  text(ctx, `💰 $${state.money.toLocaleString()}`, 22, 55, 20, '#7bed9f', 'left', 800);
  text(ctx, `📅 Day ${state.day} / ${GOAL_DAYS}`, 230, 55, 18, '#ffffff', 'left', 800);
  // day progress
  rr(ctx, 390, 46, 170, 16, 8); ctx.fillStyle = '#2f3542'; ctx.fill();
  rr(ctx, 390, 46, 170 * Math.min(1, state.dayTime / DAY_SECONDS), 16, 8); ctx.fillStyle = '#f368e0'; ctx.fill();
  text(ctx, state.screen === 'play' ? `${Math.max(0, Math.ceil(DAY_SECONDS - state.dayTime))}s to close` : '', 475, 30, 12, '#a4b0be', 'center', 600);
  text(ctx, `⭐ Reputation ${Math.round(state.reputation)}`, 590, 55, 17, '#feca57', 'left', 800);
  const nw = netWorth(state);
  text(ctx, `Goal $${GOAL_NET_WORTH.toLocaleString()} + ⭐${GOAL_REPUTATION} · Worth $${nw.toLocaleString()}`, 790, 26, 13, '#dfe6e9', 'left', 700);
  rr(ctx, 790, 42, 175, 12, 6); ctx.fillStyle = '#2f3542'; ctx.fill();
  rr(ctx, 790, 42, 175 * Math.min(1, nw / GOAL_NET_WORTH), 12, 6); ctx.fillStyle = '#2ed573'; ctx.fill();
  const pauseB = btn(1062, 40, 62, 30, 'pause', state.paused ? '▶ Play' : '⏸ Pause');
  drawButton(ctx, pauseB, '#57606f');
  const speedB = btn(1132, 40, 62, 30, 'speed', `${state.speed}× speed`);
  drawButton(ctx, speedB, '#57606f');
  const sndB = btn(1202, 40, 56, 30, 'sound', state.soundOn ? '🔊' : '🔇');
  drawButton(ctx, sndB, '#57606f');
  if (state.messageT > 0) {
    rr(ctx, 240, 642, 560, 34, 10); ctx.fillStyle = 'rgba(10,8,32,.9)'; ctx.fill();
    ctx.strokeStyle = '#ffe66d'; ctx.stroke();
    text(ctx, state.message, 520, 660, 15, '#ffe66d', 'center', 700);
  }
}

function panelShell(ctx, title) {
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fillStyle = 'rgba(16,12,44,.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke();
  text(ctx, title, PANEL.x + 18, PANEL.y + 26, 19, '#ffe66d', 'left', 800);
}

function drawBuildPanel(ctx, state) {
  panelShell(ctx, state.selected >= 0 ? `Build on Plot ${state.selected + 1}` : 'Pick a plot to build');
  text(ctx, 'Four stall types — costs & nightly upkeep:', PANEL.x + 18, PANEL.y + 54, 13, '#a4b0be', 'left', 600);
  BUILDINGS.forEach((b, i) => {
    const y = PANEL.y + 72 + i * 84;
    rr(ctx, PANEL.x + 14, y, PANEL.w - 28, 76, 10);
    ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.fill(); ctx.strokeStyle = b.color; ctx.stroke();
    text(ctx, b.icon, PANEL.x + 40, y + 30, 28, '#fff', 'center');
    text(ctx, `${i + 1}. ${b.name}`, PANEL.x + 68, y + 22, 17, '#fff', 'left', 800);
    text(ctx, b.blurb, PANEL.x + 68, y + 43, 12, '#a4b0be', 'left', 600);
    text(ctx, `$${b.price}/sale · upkeep $${b.upkeep}/night`, PANEL.x + 68, y + 62, 12, '#feca57', 'left', 700);
    const bb = btn(PANEL.x + PANEL.w - 104, y + 16, 82, 42, 'build', `Build $${b.cost}`,
      { disabled: state.selected < 0 || state.money < b.cost || !!state.plots[state.selected]?.stall, data: b.id });
    drawButton(ctx, bb, b.roof);
  });
  text(ctx, 'Keys: 1–4 build · arrows pick plot · Space end day', PANEL.x + 18, PANEL.y + PANEL.h - 18, 12, '#a4b0be', 'left', 600);
}

function drawStallPanel(ctx, state) {
  const stall = state.plots[state.selected].stall, def = buildingDef(stall.type);
  panelShell(ctx, `${def.icon} ${def.name} — Lv.${stall.level}`);
  const lines = [
    [`Price per sale`, `$${stallPrice(stall)}`],
    [`Nightly upkeep`, `$${def.upkeep * stall.level}`],
    [`Sales (total)`, `${stall.sales}`],
    [`Earned (total)`, `$${stall.earned}`],
    [`Queue now`, `${stall.queue.length} waiting`],
    [`Staff`, `${stall.staff.length} / ${MAX_STAFF_PER_STALL}`],
  ];
  lines.forEach(([k, v], i) => {
    text(ctx, k, PANEL.x + 18, PANEL.y + 66 + i * 26, 14, '#a4b0be', 'left', 600);
    text(ctx, v, PANEL.x + PANEL.w - 18, PANEL.y + 66 + i * 26, 14, '#fff', 'right', 800);
  });
  const hy = PANEL.y + 238;
  const hireB = btn(PANEL.x + 14, hy, 160, 42, 'hire', `Hire staff $${HIRE_COST}`, { disabled: state.money < HIRE_COST || stall.staff.length >= MAX_STAFF_PER_STALL });
  drawButton(ctx, hireB, '#009432');
  const fireB = btn(PANEL.x + 186, hy, 160, 42, 'fire', 'Let staff go', { disabled: !stall.staff.length });
  drawButton(ctx, fireB, '#57606f');
  const upB = btn(PANEL.x + 14, hy + 54, 160, 42, 'upgrade', stall.level >= MAX_LEVEL ? 'Max level' : `Upgrade $${upgradeCost(stall)}`,
    { disabled: stall.level >= MAX_LEVEL || state.money < upgradeCost(stall) });
  drawButton(ctx, upB, '#8854d0');
  const demoB = btn(PANEL.x + 186, hy + 54, 160, 42, 'demolish', 'Demolish (+30%)');
  drawButton(ctx, demoB, '#b33939');
  const staffB = btn(PANEL.x + 14, hy + 108, PANEL.w - 28, 40, 'showStaff', '👥 View all staff & customers');
  drawButton(ctx, staffB, '#341f97');
  text(ctx, 'More staff = faster service, more sales,', PANEL.x + 18, hy + 172, 13, '#a4b0be', 'left', 600);
  text(ctx, 'but each takes a nightly wage.', PANEL.x + 18, hy + 192, 13, '#a4b0be', 'left', 600);
}

function drawStaffPanel(ctx, state) {
  panelShell(ctx, '👥 Staff & Customers');
  let y = PANEL.y + 58;
  text(ctx, `Served today: ${state.today.served} · turned away: ${state.today.lost} · in market: ${state.customers.length}`, PANEL.x + 18, y, 12.5, '#feca57', 'left', 700); y += 26;
  let any = false;
  state.plots.forEach((p, i) => {
    if (!p.stall || y > PANEL.y + PANEL.h - 96) return; any = true;
    const def = buildingDef(p.stall.type);
    const staffLine = p.stall.staff.length
      ? p.stall.staff.map(s => `${s.name} $${s.wage}/d·${s.sales} sold`).join('  ')
      : 'no staff — hire to serve faster';
    text(ctx, `${def.icon} ${def.name} P${i + 1} Lv.${p.stall.level} — queue ${p.stall.queue.length}`, PANEL.x + 18, y, 13.5, '#fff', 'left', 800); y += 19;
    text(ctx, `   🧢 ${staffLine}`, PANEL.x + 18, y, 12, p.stall.staff.length ? '#dfe6e9' : '#ff9f43', 'left', 600); y += 24;
  });
  if (!any) text(ctx, 'No stalls yet. Build one to hire staff!', PANEL.x + 18, y, 14, '#a4b0be', 'left', 600);
  const backB = btn(PANEL.x + 14, PANEL.y + PANEL.h - 54, PANEL.w - 28, 40, 'backPanel', '← Back to stall');
  drawButton(ctx, backB, '#57606f');
}

function drawSideExtras(ctx, state) {
  // Event card + last settlement mini-chart under the panel.
  const y = PANEL.y + PANEL.h + 12;
  rr(ctx, PANEL.x, y, PANEL.w, 118, 12); ctx.fillStyle = 'rgba(16,12,44,.94)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke();
  text(ctx, `🎲 Today: ${state.event.name}`, PANEL.x + 16, y + 22, 15, '#f368e0', 'left', 800);
  text(ctx, state.event.text, PANEL.x + 16, y + 44, 12, '#dfe6e9', 'left', 600);
  text(ctx, `Today so far: +$${state.today.income} · ${state.today.served} served`, PANEL.x + 16, y + 66, 13, '#7bed9f', 'left', 700);
  const hist = state.history.slice(-10);
  if (hist.length) {
    text(ctx, 'nightly profit', PANEL.x + 16, y + 84, 11, '#a4b0be', 'left', 600);
    const max = Math.max(100, ...hist.map(h => Math.abs(h.net)));
    hist.forEach((h, i) => {
      const bh = Math.max(3, (Math.abs(h.net) / max) * 22);
      ctx.fillStyle = h.net >= 0 ? '#2ed573' : '#e84118';
      ctx.fillRect(PANEL.x + 16 + i * 33, y + 112 - bh, 22, bh);
    });
  }
  const endB = btn(640, 646, 220, 44, 'endDay', '🌙 End Day (Space)');
  drawButton(ctx, endB, '#8854d0');
  text(ctx, `Visitors now: ${state.customers.length} · Served total: ${state.customersServed}`, 24, 668, 14, '#a4b0be', 'left', 700);
}

function drawSettlement(ctx, state, won) {
  ctx.fillStyle = 'rgba(5,4,20,.78)'; ctx.fillRect(0, 0, 1280, 720);
  const s = state.lastSettlement;
  rr(ctx, 290, 110, 700, 500, 18); ctx.fillStyle = '#171038'; ctx.fill();
  ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
  text(ctx, won ? '🏆 MARKET TYCOON!' : `🌙 Day ${s.day} — Nightly Settlement`, 640, 152, 30, '#ffe66d', 'center', 800);
  if (won) text(ctx, `You reached $${GOAL_NET_WORTH.toLocaleString()} net worth with ⭐${GOAL_REPUTATION}+ by Day ${GOAL_DAYS}!`, 640, 188, 16, '#dfe6e9', 'center', 700);
  const rows = [
    ['💰 Sales income', `+$${s.income}`, '#7bed9f'],
    ['🧾 Stall upkeep', `-$${s.upkeep}`, '#ff9f43'],
    ['🧢 Staff wages', `-$${s.wages}`, '#ff9f43'],
    ['📈 Net profit', `${s.net >= 0 ? '+' : '-'}$${Math.abs(s.net)}`, s.net >= 0 ? '#2ed573' : '#e84118'],
    ['👥 Customers served / turned away', `${s.served} / ${s.lost}`, '#dfe6e9'],
    ['🎲 Event', s.event, '#f368e0'],
    ['💵 Money now', `$${s.moneyAfter.toLocaleString()}`, '#ffffff'],
    ['🏮 Net worth (money + stalls)', `$${s.netWorth.toLocaleString()}`, '#ffffff'],
    ['⭐ Reputation', `${s.reputation}`, '#feca57'],
  ];
  rows.forEach(([k, v, c], i) => {
    text(ctx, k, 350, 226 + i * 32, 16, '#a4b0be', 'left', 600);
    text(ctx, v, 930, 226 + i * 32, 16, c, 'right', 800);
  });
  // profit history bars
  const hist = state.history.slice(-14), max = Math.max(120, ...hist.map(h => Math.abs(h.net)));
  text(ctx, 'Profit by night:', 350, 528, 13, '#a4b0be', 'left', 700);
  hist.forEach((h, i) => {
    const bh = Math.max(3, (Math.abs(h.net) / max) * 44);
    ctx.fillStyle = h.net >= 0 ? '#2ed573' : '#e84118';
    ctx.fillRect(350 + i * 42, 578 - bh, 28, bh);
    text(ctx, `${h.day}`, 364 + i * 42, 592, 10, '#a4b0be', 'center', 600);
  });
  const nb = btn(490, 612, 300, 48, won ? 'continue' : 'nextDay', won ? 'Keep playing (sandbox) →' : `Start Day ${state.day + 1} →`);
  drawButton(ctx, nb, '#009432');
}

function drawTitle(ctx, state, t) {
  drawBackground(ctx, t);
  // preview stalls silhouettes
  for (let i = 0; i < 12; i++) drawStall(ctx, state, i, t);
  ctx.fillStyle = 'rgba(5,4,20,.8)'; ctx.fillRect(0, 0, 1280, 720);
  rr(ctx, 240, 82, 800, 548, 20); ctx.fillStyle = 'rgba(12,9,36,.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,230,109,.55)'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
  text(ctx, '🏮', 640, 128, 54, '#fff', 'center');
  text(ctx, 'NEON NIGHT MARKET', 640, 190, 52, '#ffe66d', 'center', 800);
  text(ctx, 'T Y C O O N', 640, 240, 40, '#f368e0', 'center', 800);
  text(ctx, 'Build stalls, hire staff, delight night-market crowds —', 640, 292, 18, '#dfe6e9', 'center', 600);
  text(ctx, `reach $${GOAL_NET_WORTH.toLocaleString()} net worth + ⭐${GOAL_REPUTATION} reputation by Day ${GOAL_DAYS}.`, 640, 320, 18, '#dfe6e9', 'center', 600);
  const startB = btn(490, 360, 300, 56, 'start', '▶  Start Day 1');
  drawButton(ctx, startB, '#e84118');
  const helpB = btn(490, 430, 300, 48, 'help', 'How to play');
  drawButton(ctx, helpB, '#341f97');
  const loadB = btn(490, 490, 300, 48, 'load', 'Load saved market');
  drawButton(ctx, loadB, '#57606f');
  text(ctx, 'Mouse: click plots & buttons · Keys: 1–4 build, arrows select, Space end day, P pause', 640, 580, 14, '#a4b0be', 'center', 600);
  text(ctx, 'Starting cash $1,000 · Snack Stall $120 · Tea Shop $210 · Game Booth $330 · Lantern Stage $560', 640, 610, 14, '#feca57', 'center', 700);
}

function drawHelp(ctx) {
  ctx.fillStyle = 'rgba(5,4,20,.9)'; ctx.fillRect(0, 0, 1280, 720);
  rr(ctx, 240, 80, 800, 560, 16); ctx.fillStyle = '#171038'; ctx.fill(); ctx.strokeStyle = '#ffe66d'; ctx.stroke();
  text(ctx, 'How to play', 640, 122, 30, '#ffe66d', 'center', 800);
  const lines = [
    '1. Click an empty plot, then Build a stall (or press 1–4).',
    '2. Customers walk in and queue. Each sale earns cash live.',
    '3. Hire staff (faster service) and upgrade stalls (higher prices).',
    '4. At close, nightly settlement charges upkeep + wages.',
    '5. Random events change demand every day — adapt!',
    '',
    `Goal: by Day ${GOAL_DAYS}, reach $${GOAL_NET_WORTH.toLocaleString()} net worth and ⭐${GOAL_REPUTATION} reputation.`,
    'If your money falls below $0 at settlement, the market closes.',
    'Long queues turn customers away and hurt reputation,',
    'so balance appeal, staffing and upgrades.',
    '',
    'Keys: arrows select plot · 1–4 build · H hire · U upgrade',
    'Space end day · P pause · S save · L load',
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 172 + i * 30, 17, '#dfe6e9', 'center', 600));
  const backB = btn(490, 590, 300, 46, 'backTitle', '← Back');
  drawButton(ctx, backB, '#57606f');
}

export function render(ctx, state, t) {
  buttons.length = 0;
  if (state.screen === 'title') { drawTitle(ctx, state, t); return; }
  if (state.screen === 'help') { drawBackground(ctx, t); drawHelp(ctx); return; }
  drawBackground(ctx, t);
  for (let i = 0; i < 12; i++) drawStall(ctx, state, i, t);
  for (const c of state.customers) drawCustomer(ctx, c);
  for (const f of state.floaters) text(ctx, f.text, f.x, f.y, 17, f.color, 'center', 800);
  if (state.screen === 'lost') {
    ctx.fillStyle = 'rgba(5,4,20,.85)'; ctx.fillRect(0, 0, 1280, 720);
    text(ctx, '💸 The market ran out of money…', 640, 300, 34, '#e84118', 'center', 800);
    text(ctx, `You lasted ${state.day} days and served ${state.customersServed} customers.`, 640, 350, 18, '#dfe6e9', 'center', 600);
    const rb = btn(490, 400, 300, 52, 'restart', '↻ Try again');
    drawButton(ctx, rb, '#e84118');
    return;
  }
  if (state.panel === 'staff') drawStaffPanel(ctx, state);
  else if (state.selected >= 0 && state.plots[state.selected].stall) drawStallPanel(ctx, state);
  else drawBuildPanel(ctx, state);
  drawSideExtras(ctx, state);
  drawHud(ctx, state);
  if (state.screen === 'settle') drawSettlement(ctx, state, false);
  if (state.screen === 'won') drawSettlement(ctx, state, true);
}
