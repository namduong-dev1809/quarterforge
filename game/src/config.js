// Every tuning number of Quarterforge in one place: buildings, genres, staff, costs and calendar.

export const W = 1280, H = 800;           // logical stage size; the page scales it to fit
export const DAY_SECONDS = 26;            // real seconds per business day at 1x
export const OPEN_HOUR = 10, CLOSE_HOUR = 23;
export const DAYS_PER_WEEK = 7, WEEKS_PER_MONTH = 4, MONTHS = 3;
export const DAYS_PER_MONTH = DAYS_PER_WEEK * WEEKS_PER_MONTH;
export const LAST_DAY = DAYS_PER_MONTH * MONTHS;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const CRITIC_WEEKDAY = 5;          // Saturday
export const GOAL_WORTH = 10000;
export const START_CASH = 2000;
export const BANKRUPT_DAYS = 3;           // day-ends in the red before the bank takes the keys

// Rent climbs every month: the pressure that turns a lazy hall into a losing one.
export const RENT_BY_MONTH = [35, 70, 130];
export const POWER_PER_MACHINE = 4;

export const SLOT_COUNT = 7;

export const GENRES = {
  racer:   { name: 'Racer',   color: '#ff8a3d', dark: '#9a3f10' },
  shooter: { name: 'Shooter', color: '#ff4f7b', dark: '#8a1834' },
  puzzle:  { name: 'Puzzle',  color: '#3fd6e6', dark: '#11707a' },
  fighter: { name: 'Fighter', color: '#a77bff', dark: '#4b2a99' },
  rhythm:  { name: 'Rhythm',  color: '#b8ef4f', dark: '#4f7412' },
};
export const GENRE_KEYS = Object.keys(GENRES);

// What the dev loft can make: budget tier sets cost, days and the quality range.
export const DEV_TIERS = [
  { key: 'lofi',   name: 'Lo-Fi',    cost: 120, days: 2, q: [0.30, 0.50] },
  { key: 'arcade', name: 'Arcade',   cost: 320, days: 3, q: [0.50, 0.72] },
  { key: 'deluxe', name: 'Deluxe',   cost: 700, days: 5, q: [0.72, 0.95] },
];

// Floor buildings. Cabinets need a finished game board (PCB) from the loft.
export const BUILDINGS = {
  cabinet: { name: 'Cabinet',     cost: 260, key: '1', blurb: 'Runs a game you made. Price per play, can be rigged.', upkeep: POWER_PER_MACHINE },
  claw:    { name: 'Claw Crane',  cost: 380, key: '2', blurb: 'Plush prizes. Steady $1 plays, never goes stale.',   upkeep: POWER_PER_MACHINE },
  tokens:  { name: 'Token Booth', cost: 180, key: '3', blurb: 'Change machine: visitors bring +35% to spend.',     upkeep: 1 },
  snack:   { name: 'Snack Bar',   cost: 300, key: '4', blurb: 'Sells soda + fries from stock. $3 each, costs $1.',   upkeep: 2 },
};
export const BUILD_KEYS = Object.keys(BUILDINGS);
export const PLAY_PRICES = [0.25, 0.5, 0.75, 1, 1.5];
export const UPGRADE_COST = 220;          // deluxe seat + speakers: cabinet appeal x1.25
export const SWAP_COST = 60;              // swap a fresh board into an old cabinet
export const SNACK_PRICE = 3, SNACK_COST = 1, RESTOCK_UNITS = 40;
export const NOVELTY_DECAY = 0.045;       // per day; under COBWEB the cabinet gathers cobwebs
export const COBWEB = 0.38;
export const RIG_TAKE = 1.9;              // rigged cabinets swallow ~2x the quarters
export const RIG_MOOD = -0.55;

export const STAFF = {
  dev:   { name: 'Developer',  wage: 40, max: 2, blurb: 'Builds game boards in the loft. Two devs finish in half the days.' },
  tech:  { name: 'Technician', wage: 32, max: 2, blurb: 'Fixes broken machines on the floor. Without one, a call-out costs $90.' },
  clerk: { name: 'Floor Clerk', wage: 26, max: 1, blurb: 'Runs the snack bar and restocks it before it runs dry.' },
};
export const CALLOUT_COST = 90;

export const FIRST_NAMES = ['Ines', 'Bao', 'Kofi', 'Mira', 'Tomas', 'Yuki', 'Ada', 'Ravi', 'Lena', 'Joon', 'Sol', 'Nia', 'Otto', 'Pia', 'Rui', 'Zara', 'Emil', 'Hana', 'Ivo', 'Kemi'];
