// What happens around the hall: one town event per week (forecast a week ahead) that shifts who
// comes and what they want, and Pixel Palace, a rival hall that opens across the street in month 2
// and steals the crowd for the hot genre unless your best hot cabinet beats its quality.

import { DAYS_PER_WEEK, DAYS_PER_MONTH, GENRES } from './config.js';
import { logEvent } from './state.js';

export const EVENTS = [
  { key: 'holiday',  name: 'School Holiday',     blurb: 'Kids everywhere: claw & air hockey x1.25',  visitors: 1.2, mix: { kid: 0.5 }, boost: { claw: 1.25, hockey: 1.25 } },
  { key: 'tourney',  name: 'Fighter Tournament', blurb: 'Pros pack the hall: Fighter games x1.6',    mix: { pro: 0.45 }, boost: { fighter: 1.6 }, cohort: { pro: 1.15 } },
  { key: 'rain',     name: 'Rainy Week',         blurb: 'Nobody wants the park: +25% visitors',      visitors: 1.25 },
  { key: 'heat',     name: 'Heatwave',           blurb: 'Snack orders x1.5, 10% fewer visitors',     visitors: 0.9, snack: 1.5 },
  { key: 'brownout', name: 'Brownouts',          blurb: 'Power dips: machines wear twice as fast',   wear: 2 },
  { key: 'pinball',  name: 'Pinball League',     blurb: 'League night: pinball x1.6, pros +',        mix: { pro: 0.35 }, boost: { pinball: 1.6 } },
  { key: 'payday',   name: 'Payday Week',        blurb: 'Everyone carries 30% more cash',            budget: 1.3 },
  { key: 'dates',    name: 'Sweetheart Week',    blurb: 'Dates: photo booth & rhythm x1.5',          mix: { date: 0.45 }, boost: { photo: 1.5, rhythm: 1.5 } },
  { key: 'marathon', name: 'Street Marathon',    blurb: 'Road closed: 30% fewer visitors',           visitors: 0.7 },
];

export const RIVAL_OPENS = DAYS_PER_MONTH; // day 29

export function planEvents(rng, weeks) {
  const plan = [null]; // week 1 is quiet
  for (let w = 1; w < weeks; w++) plan.push(rng.pick(EVENTS).key);
  return plan;
}

const byKey = (k) => EVENTS.find((e) => e.key === k) || null;
export const eventNext = (S) => byKey(S.eventPlan?.[Math.floor(S.day / DAYS_PER_WEEK) + 1]);

// Morning of a new week (and of the rival's opening day).
export function startWeek(S) {
  const w = Math.floor(S.day / DAYS_PER_WEEK);
  S.event = byKey(S.eventPlan?.[w]);
  if (S.event) logEvent(S, `This week: ${S.event.name}. ${S.event.blurb}.`, 'warn');
  if (S.day >= RIVAL_OPENS && !S.rival) {
    S.rival = { name: 'Pixel Palace', q: 0.62 };
    logEvent(S, 'Pixel Palace opened across the street. It runs whatever genre is hot: out-class it or lose that crowd.', 'bad');
  }
  if (S.rival) S.rival.q = Math.min(0.9, 0.62 + 0.06 * Math.floor((S.day - RIVAL_OPENS) / DAYS_PER_WEEK));
}

// Share of today's crowd the rival takes: big if it out-classes your best cabinet in the hot genre.
export function rivalSteal(S, hot) {
  if (!S.rival) return 0;
  let best = 0;
  for (const s of S.slots) if (s.type === 'cabinet' && s.board && s.board.genre === hot) best = Math.max(best, s.board.q * (0.5 + 0.5 * s.board.novelty) * (1 + 0.2 * ((s.level || 1) - 1)));
  return best >= S.rival.q ? 0.05 : 0.2;
}

export const rivalLabel = (S, hot) => (S.rival ? `${S.rival.name} · ${GENRES[hot].name} q${Math.round(S.rival.q * 100)} · -${Math.round(rivalSteal(S, hot) * 100)}% crowd` : '');
