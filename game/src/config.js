// Every tuning number of Quarterforge in one place: buildings, genres, staff, costs and calendar.

export const W = 1280, H = 800;           // logical stage size; the page scales it to fit
export const DAY_SECONDS = 26;            // real seconds per business day at 1x
export const OPEN_HOUR = 10, CLOSE_HOUR = 23;
export const DAYS_PER_WEEK = 7, WEEKS_PER_MONTH = 4, MONTHS = 3;
export const DAYS_PER_MONTH = DAYS_PER_WEEK * WEEKS_PER_MONTH;
export const LAST_DAY = DAYS_PER_MONTH * MONTHS;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const CRITIC_WEEKDAY = 5;          // Saturday
export const GOAL_WORTH = 12000;
export const START_CASH = 2000;
export const BANKRUPT_DAYS = 3;           // day-ends in the red before the bank takes the keys

// Rent climbs every month: the pressure that turns a lazy hall into a losing one.
export const RENT_BY_MONTH = [35, 115, 270];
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
  cabinet: { name: 'Cabinet',     cost: 260, key: '1', blurb: 'Runs your game. Set price, upgrade or rig.', upkeep: POWER_PER_MACHINE },
  claw:    { name: 'Claw Crane',  cost: 340, key: '2', blurb: 'Plush prizes. Kids magnet, boosts neighbor pull +15%, never goes stale.', upkeep: POWER_PER_MACHINE },
  tokens:  { name: 'Token Booth', cost: 180, key: '3', blurb: 'Visitors bring +35% cash; +15% adj pull.', upkeep: 1 },
  snack:   { name: 'Snack Bar',   cost: 300, key: '4', blurb: 'Sells soda + fries from stock. $4 each, costs $1.', upkeep: 2 },
  jukebox: { name: 'Jukebox',     cost: 220, key: '5', blurb: 'Synth beats: +mood, +2s queue patience, -25% novelty decay.', upkeep: 2 },
  pinball: { name: 'Pinball',     cost: 280, key: '6', blurb: 'Pros chase high scores. 75¢ a ball, long sessions.', upkeep: POWER_PER_MACHINE },
  hockey:  { name: 'Air Hockey',  cost: 320, key: '7', blurb: 'Kids and dates love a rematch. $1 a puck, quick games.', upkeep: POWER_PER_MACHINE },
  photo:   { name: 'Photo Booth', cost: 240, key: '8', blurb: 'Dates love it. $3 a strip, one strip each.', upkeep: 2 },
};

// Fixed-price play machines that need no game board: what a play costs, how much they pull,
// how many credits a session burns, which crowds love them, and the most a visitor will pay.
export const ATTRACTIONS = {
  claw:    { price: 1,    value: 0.85, credits: [2, 4], wtp: 1.4, likes: { kid: 1.25, date: 1.15 } },
  pinball: { price: 0.75, value: 0.8,  credits: [3, 6], wtp: 1.2, likes: { pro: 1.35, regular: 1.15 } },
  hockey:  { price: 1,    value: 0.8,  credits: [2, 4], wtp: 1.5, likes: { kid: 1.25, date: 1.3 } },
  photo:   { price: 3,    value: 0.62, credits: [1, 1], wtp: 4.2, likes: { date: 1.7, kid: 1.1 } },
};
// Every machine levels up twice (Lv1 -> Lv3): each level adds pull and a credit per session.
export const MAX_LEVEL = 3;
export const levelCost = (type, level) => Math.round(BUILDINGS[type].cost * (level === 1 ? 0.55 : 0.9));
export const BUILD_KEYS = Object.keys(BUILDINGS);
export const PLAY_PRICES = [0.25, 0.5, 0.75, 1, 1.5];
export const UPGRADE_COST = 220;          // deluxe seat + speakers: cabinet appeal x1.25
export const COOP_COST = 160;             // co-op deck: 2nd joystick, faster plays & +throughput
export const SWAP_COST = 60;              // swap a fresh board into an old cabinet
export const SNACK_PRICE = 4, SNACK_COST = 1, RESTOCK_UNITS = 40;
export const NOVELTY_DECAY = 0.05;        // per day; under COBWEB the cabinet gathers cobwebs
export const COBWEB = 0.38;
export const RIG_TAKE = 1.9;              // rigged cabinets swallow ~2x the quarters
export const RIG_MOOD = -0.55;

export const COHORTS = {
  kid:     { name: 'Kid',     budget: [5, 12],  color: '#3fd6e6', hint: 'Claw & Puzzle' },
  pro:     { name: 'Pro',     budget: [10, 24], color: '#ff4f7b', hint: 'Shooter/Fighter +25% WTP' },
  date:    { name: 'Date',    budget: [8, 18],  color: '#ffb347', hint: 'Rhythm, Claw & Snacks' },
  regular: { name: 'Regular', budget: [7, 16],  color: '#b8ef4f', hint: 'Spots rigged slots fast' },
};
export const COHORT_KEYS = Object.keys(COHORTS);

export const STAFF = {
  dev:   { name: 'Developer',  wage: 40, max: 2, blurb: 'Builds game boards in the loft. Two devs finish in half the days.' },
  tech:  { name: 'Technician', wage: 32, max: 2, blurb: 'Fixes broken machines on the floor. Without one, a call-out costs $90.' },
  clerk: { name: 'Floor Clerk', wage: 22, max: 1, blurb: 'Runs the snack bar, restocks nightly, and extends queue patience.' },
};
export const CALLOUT_COST = 90;

export const FIRST_NAMES = ['Ines', 'Bao', 'Kofi', 'Mira', 'Tomas', 'Yuki', 'Ada', 'Ravi', 'Lena', 'Joon', 'Sol', 'Nia', 'Otto', 'Pia', 'Rui', 'Zara', 'Emil', 'Hana', 'Ivo', 'Kemi', 'Taro', 'Mina', 'Sven', 'Linh'];
