// Neon Night Market Tycoon — tuning constants.
// All money values are in whole dollars. One game day lasts DAY_SECONDS at 1x speed.
export const VIEW = { w: 1280, h: 720 };
export const START_MONEY = 1000;
export const DAY_SECONDS = 90;
export const GOAL_DAYS = 30;
export const GOAL_NET_WORTH = 20000;
export const GOAL_REPUTATION = 85;
export const HIRE_COST = 60;
export const MAX_STAFF_PER_STALL = 3;
export const MAX_LEVEL = 3;

// Four buildable stall types. `price` is what one customer pays, `service` is the
// seconds one sale takes with no staff, `appeal` draws customers, `upkeep` is
// charged every night at settlement.
export const BUILDINGS = [
  { id: 'snack', name: 'Snack Stall', cost: 120, price: 9,  service: 3.2, appeal: 3, upkeep: 26, wage: 24, color: '#ff9f43', roof: '#e84118', icon: '🍢',
    blurb: 'Skewers & corn. Cheap & fast.' },
  { id: 'tea',   name: 'Tea Shop',    cost: 210, price: 13, service: 4.2, appeal: 4, upkeep: 38, wage: 27, color: '#2ed573', roof: '#009432', icon: '🧋',
    blurb: 'Bubble tea. Loyal regulars.' },
  { id: 'game',  name: 'Game Booth',  cost: 330, price: 16, service: 5.0, appeal: 6, upkeep: 58, wage: 30, color: '#54a0ff', roof: '#341f97', icon: '🎯',
    blurb: 'Ring toss & darts. Big crowds.' },
  { id: 'stage', name: 'Lantern Stage', cost: 560, price: 24, service: 6.5, appeal: 10, upkeep: 105, wage: 38, color: '#f368e0', roof: '#8854d0', icon: '🏮',
    blurb: 'Mini-shows. Pricey, magnetic.' },
];

export const EVENTS = [
  { id: 'clear',    name: 'Clear Night',      demand: 1.0,  text: 'A calm, clear night over the market.' },
  { id: 'festival', name: 'Lantern Festival', demand: 1.45, text: 'Festival crowds! Demand surges tonight.' },
  { id: 'rain',     name: 'Light Rain',       demand: 0.7,  text: 'Light rain. Fewer visitors brave the lanes.' },
  { id: 'critic',   name: 'Food Critic Visit', demand: 1.15, text: 'A critic is tasting stalls. Good service pays off.', repBonus: 3 },
  { id: 'viral',    name: 'Viral Post',       demand: 1.3,  text: 'A market photo went viral. New faces everywhere!' },
  { id: 'supplier', name: 'Supplier Sale',    demand: 1.0,  text: 'Wholesale sale today: tonight upkeep is halved.', upkeepMul: 0.5 },
];

export const STAFF_NAMES = ['Mia', 'Ken', 'Ana', 'Leo', 'Sue', 'Tom', 'Ivy', 'Max', 'Nia', 'Eli', 'Rin', 'Jay'];
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
