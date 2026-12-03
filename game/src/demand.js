// Who comes and what they want: weekly genre trends, how many visitors a day brings, and how much
// one visitor wants (and will pay for) one machine.

import { DAYS_PER_WEEK, COBWEB } from './config.js';
import { pullSynergyMult } from './synergy.js';

export function weekOf(day) { return Math.floor(day / DAYS_PER_WEEK); }
export function trendNow(S) { return S.trends[weekOf(S.day)]; }
export function trendNext(S) { return S.trends[weekOf(S.day) + 1] || trendNow(S); }

export function trendMult(S, genre) {
  const t = trendNow(S);
  return genre === t.hot ? 1.6 : genre === t.cold ? 0.55 : 1;
}

export function isStale(slot) { return slot.type === 'cabinet' && slot.board && slot.board.novelty < COBWEB; }

// What a machine is worth to a visitor before price: quality, freshness, trend, taste.
export function machineValue(S, slot, fav, cohort = null) {
  if (slot.type === 'claw') return 0.85 * (cohort === 'kid' ? 1.25 : cohort === 'date' ? 1.15 : 1);
  if (slot.type !== 'cabinet' || !slot.board) return 0;
  const b = slot.board;
  const fresh = 0.35 + 0.65 * b.novelty;
  const proBoost = cohort === 'pro' && (b.q >= 0.65 || slot.upgraded) ? 1.15 : 1;
  return (0.3 + 0.9 * b.q) * fresh * trendMult(S, b.genre) * (fav === b.genre ? 1.3 : 1) * (slot.upgraded ? 1.25 : 1) * proBoost;
}

// The most a visitor will put in for one play. Price above it and they walk away.
export function willingToPay(S, slot, fav, cohort = null) {
  if (slot.type === 'claw') return cohort === 'kid' || cohort === 'date' ? 1.6 : 1.4;
  const base = 0.25 + 1.15 * machineValue(S, slot, fav, cohort);
  return cohort === 'pro' && (slot.board?.q >= 0.65 || slot.upgraded) ? base * 1.25 : base;
}

// How strongly a visitor is drawn to a machine, price included (for picking where to go).
export function pull(S, slot, fav, cohort = null, slotIndex = -1) {
  if (slot.broken) return 0;
  const v = machineValue(S, slot, fav, cohort);
  if (!v) return 0;
  const price = slot.type === 'claw' ? 1 : slot.price;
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
    else if (s.type === 'claw') appeal += 1.1;
    else if (s.type === 'jukebox') appeal += 0.45;
    else if (s.type) appeal += 0.25;
  }
  const weekday = S.day % DAYS_PER_WEEK;
  const weekend = weekday >= 4 ? 1.3 : 1;
  const suspMult = ignoreSuspicion ? 1 : Math.max(0.5, 1 - (S.suspicion || 0) * 0.0025);
  return Math.round((3 + 4.2 * rep) * Math.min(3.3, 0.3 + appeal * 0.5) * weekend * suspMult);
}

// Through the day: slow mornings, an after-school bump, a busy evening.
export function arrivalProfile(t) {
  if (t > 0.9) return 0;
  return 0.55 + 0.5 * Math.sin(Math.PI * t) + (t > 0.55 ? 0.45 : 0);
}
