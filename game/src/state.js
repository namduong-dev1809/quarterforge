// The whole run in one plain object: cash, slots, staff, boards, trends and the day's books.
// newGame() is the only place a run starts, so a restart is just a new state.

import { createRandom } from './random.js';
import { SLOT_COUNT, START_CASH, GENRE_KEYS, LAST_DAY, DAYS_PER_WEEK, FIRST_NAMES, DAY_SECONDS } from './config.js';
import { makeBoard } from './studio.js';
import { planEvents } from './events.js';

export function emptyBooks() {
  return {
    income: { plays: 0, claw: 0, snacks: 0 },
    cost: { rent: 0, wages: 0, power: 0, repairs: 0, builds: 0, dev: 0, stock: 0 },
    visitors: 0, plays: 0, angry: 0,
    // money the hall could have made: the ledger's "avoidable" line is built from these
    lost: { pricey: 0, stockout: 0, broken: 0, bored: 0, rig: 0, busy: 0, rival: 0 },
  };
}

export function emptyMonth() {
  return { ...emptyBooks(), days: [], rigCaught: 0, repDrop: 0, sequels: 0, trendHits: 0 };
}

export function newGame(seed) {
  const rng = createRandom(seed);
  const names = [...FIRST_NAMES];
  const takeName = () => names.splice(rng.int(names.length), 1)[0] || 'Sam';
  const weeks = Math.ceil(LAST_DAY / DAYS_PER_WEEK) + 1;
  const trends = [];
  for (let w = 0; w < weeks; w++) {
    const hot = rng.pick(GENRE_KEYS);
    let cold = rng.pick(GENRE_KEYS);
    while (cold === hot) cold = rng.pick(GENRE_KEYS);
    trends.push({ hot, cold });
  }
  const eventPlan = planEvents(rng, weeks);
  const S = {
    eventPlan, event: null, rival: null,
    seed, rng, takeName,
    mode: 'title', paused: false, speed: 1,
    day: 0, t: 0, daySeconds: DAY_SECONDS,
    cash: START_CASH, rep: 2.6, suspicion: 0, riggedToday: false, cashPulse: 0,
    slots: Array.from({ length: SLOT_COUNT }, () => ({ type: null })),
    boards: [],
    shippedGenres: {},
    snacks: 0,
    staff: { dev: [], tech: [], clerk: [] },
    project: null,
    draft: { genre: 'racer', tier: 1 },
    trends,
    people: [], critic: null, reviews: [],
    fx: [],
    today: emptyBooks(), month: emptyMonth(), history: [],
    redDays: 0, result: null,
    selected: null, buildType: null,
    log: [],
    nextId: 1,
    arrivalAcc: 0,
  };
  S.staff.dev.push({ id: S.nextId++, role: 'dev', name: takeName(), skill: 1, spec: 'racer', task: 'idle' });
  S.boards.push(makeBoard(S, 'racer', 0.46, 'Blip Rally'), makeBoard(S, 'puzzle', 0.5, 'Gem Drop'));
  return S;
}

export function logEvent(S, text, tone = 'info') {
  S.log.unshift({ day: S.day, text, tone });
  if (S.log.length > 30) S.log.length = 30;
}
