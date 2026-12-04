// Who comes and what they want: weekly genre trends, how many visitors a day brings, and how much
// one visitor wants (and will pay for) one machine.

import { DAYS_PER_WEEK, COBWEB, ATTRACTIONS } from './config.js';
import { pullSynergyMult } from './synergy.js';
import { rivalSteal } from './events.js';

export function weekOf(day) { return Math.floor(day / DAYS_PER_WEEK); }
export function trendNow(S) { return S.trends[weekOf(S.day)]; }
export function trendNext(S) { return S.trends[weekOf(S.day) + 1] || trendNow(S); }

export function trendMult(S, genre) {
  const t = trendNow(S);
  return genre === t.hot ? 1.6 : genre === t.cold ? 0.55 : 1;
}

// This week's event (events.js) can favour a genre, a machine type or a crowd.
function eventMult(S, key, cohort) {
  const e = S.event;
  if (!e) return 1;
  let m = 1;
  if (e.boost && e.boost[key]) m *= e.boost[key];
  if (e.cohort && e.cohort[cohort]) m *= e.cohort[cohort];
  return m;
}

export function isStale(slot) { return slot.type === 'cabinet' && slot.board && slot.board.novelty < COBWEB; }

// What a machine is worth to a visitor before price: quality, freshness, trend, taste.
export const levelMult = (slot) => 1 + 0.2 * ((slot.level || 1) - 1);
export const playPrice = (slot) => (ATTRACTIONS[slot.type] ? ATTRACTIONS[slot.type].price : slot.price);

export function machineValue(S, slot, fav, cohort = null) {
  const a = ATTRACTIONS[slot.type];
  if (a) return a.value * (a.likes[cohort] || 1) * levelMult(slot) * eventMult(S, slot.type, cohort);
  if (slot.type !== 'cabinet' || !slot.board) return 0;
  const b = slot.board;
  const fresh = 0.35 + 0.65 * b.novelty;
  const proBoost = cohort === 'pro' && (b.q >= 0.65 || slot.upgraded) ? 1.15 : 1;
  return (0.3 + 0.9 * b.q) * fresh * trendMult(S, b.genre) * (fav === b.genre ? 1.3 : 1) * (slot.upgraded ? 1.25 : 1) * proBoost * levelMult(slot) * eventMult(S, b.genre, cohort);
}

// The most a visitor will put in for one play. Price above it and they walk away.
export function willingToPay(S, slot, fav, cohort = null) {
  const a = ATTRACTIONS[slot.type];
  if (a) return a.wtp * ((a.likes[cohort] || 1) > 1 ? 1.15 : 1) * (1 + 0.1 * ((slot.level || 1) - 1));
  const base = 0.25 + 1.15 * machineValue(S, slot, fav, cohort);
  return cohort === 'pro' && (slot.board?.q >= 0.65 || slot.upgraded) ? base * 1.25 : base;
}

// How strongly a visitor is drawn to a machine, price included (for picking where to go).
export function pull(S, slot, fav, cohort = null, slotIndex = -1) {
  if (slot.broken) return 0;
  const v = machineValue(S, slot, fav, cohort);
  if (!v) return 0;
  const price = playPrice(slot);
  const wtp = willingToPay(S, slot, fav, cohort);
  const priceFactor = Math.max(0.05, Math.min(1.2, 1.25 - price / (wtp * 1.25)));
  const syn = slotIndex >= 0 ? pullSynergyMult(S, slotIndex) : 1;
  return v * priceFactor * syn;
}

// Visitors expected today: reputation draws them, the machines on the floor hold them.
export function expectedVisitors(S, rep = S.rep, ignoreSuspicion = false) {
  let appeal = 0;
  for (const s of S.slots) {
    if (s.type === 'cabinet' && s.board) appeal += 0.5 + s.board.q * (0.4 + 0.6 * s.board.novelty) * trendMult(S, s.board.genre);
    else if (ATTRACTIONS[s.type]) appeal += (s.type === 'claw' ? 1.1 : 0.9) * levelMult(s);
    else if (s.type === 'jukebox') appeal += 0.45 * levelMult(s);
    else if (s.type) appeal += 0.25 * levelMult(s);
  }
  const weekday = S.day % DAYS_PER_WEEK;
  const weekend = weekday >= 4 ? 1.3 : 1;
  const suspMult = ignoreSuspicion ? 1 : Math.max(0.5, 1 - (S.suspicion || 0) * 0.0025);
  const town = (S.event?.visitors || 1) * (1 - rivalSteal(S, trendNow(S).hot));
  return Math.round((3 + 4.2 * rep) * Math.min(3.3, 0.3 + appeal * 0.5) * weekend * suspMult * town);
}

// Through the day: slow mornings, an after-school bump, a busy evening.
export function arrivalProfile(t) {
  if (t > 0.9) return 0;
  return 0.55 + 0.5 * Math.sin(Math.PI * t) + (t > 0.55 ? 0.45 : 0);
}
