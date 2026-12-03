// The clock and the books: closing time charges rent, power and wages, boards age, the day rolls
// into the month's ledger, the month closes with a profit report, and the bank watches the cash.

import { RENT_BY_MONTH, DAYS_PER_MONTH, LAST_DAY, BUILDINGS, NOVELTY_DECAY, BANKRUPT_DAYS, GOAL_WORTH, MONTHS } from './config.js';
import { emptyBooks, emptyMonth, logEvent } from './state.js';
import { stepCrowd, stepFx, clearFloor } from './crowd.js';
import { stepStudio } from './studio.js';
import { stepStaff, staffDayEnd, wagesPerDay } from './staff.js';
import { stepCritic } from './critic.js';
import { assetValue } from './floor.js';
import { trendNow, trendNext, expectedVisitors } from './demand.js';
import { hasJukebox } from './synergy.js';
import { GENRES } from './config.js';
import { startWeek, rivalSteal, RIVAL_OPENS } from './events.js';

export const monthOf = (day) => Math.floor(day / DAYS_PER_MONTH);
export const rentToday = (S) => RENT_BY_MONTH[Math.min(RENT_BY_MONTH.length - 1, monthOf(S.day))];
export const netWorth = (S) => Math.round(S.cash + assetValue(S));
export const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

export function step(S, dt) {
  if (S.mode !== 'play' && S.mode !== 'title') return;
  const dayFrac = dt / S.daySeconds;
  S.t += dayFrac;
  stepCrowd(S, dt);
  stepStaff(S, dt);
  stepCritic(S, dt);
  stepStudio(S, dayFrac);
  for (const s of S.slots) if (s.broken) S.today.lost.broken += dayFrac * 16 * (s.board ? s.board.q + 0.3 : 0.8);
  stepFx(S, dt);
  if (S.t >= 1) endDay(S);
}

export function endDay(S) {
  const machines = S.slots.filter((s) => s.type);
  S.today.cost.rent += rentToday(S);
  S.today.cost.power += machines.reduce((a, s) => a + BUILDINGS[s.type].upkeep, 0);
  S.today.cost.wages += wagesPerDay(S);
  S.cash -= rentToday(S) + machines.reduce((a, s) => a + BUILDINGS[s.type].upkeep, 0) + wagesPerDay(S);
  staffDayEnd(S);
  const anyRiggedNow = S.slots.some((s) => s.rigged);
  if (!anyRiggedNow && !S.riggedToday) S.suspicion = Math.max(0, (S.suspicion || 0) - 7);
  S.riggedToday = false;
  if (S.suspicion > 0) {
    const missed = Math.max(0, expectedVisitors(S, S.rep, true) - expectedVisitors(S, S.rep, false));
    S.today.lost.rig += missed * 3.2;
  }
  const jukeMult = hasJukebox(S) ? 0.75 : 1;
  for (const s of S.slots) if (s.board) s.board.novelty = Math.max(0, s.board.novelty - NOVELTY_DECAY * jukeMult * (s.board.genre === trendNow(S).hot ? 0.6 : 1));
  for (const b of S.boards) b.novelty = Math.max(0.4, b.novelty - NOVELTY_DECAY * 0.3);

  if (S.rival) S.today.lost.rival += S.today.visitors * rivalSteal(S, trendNow(S).hot) / (1 - rivalSteal(S, trendNow(S).hot)) * 3.2;
  const income = sum(S.today.income), costs = sum(S.today.cost);
  const record = { day: S.day, income, costs, net: income - costs, visitors: S.today.visitors, cash: S.cash, rep: S.rep };
  S.history.push(record);
  S.month.days.push(record);
  for (const k in S.today.income) S.month.income[k] += S.today.income[k];
  for (const k in S.today.cost) S.month.cost[k] += S.today.cost[k];
  for (const k in S.today.lost) S.month.lost[k] += S.today.lost[k];
  S.month.visitors += S.today.visitors; S.month.plays += S.today.plays; S.month.angry += S.today.angry;
  S.lastDay = { ...S.today, income: { ...S.today.income }, cost: { ...S.today.cost } };
  S.today = emptyBooks();
  clearFloor(S);
  S.critic = null; S.criticDone = false;
  S.t = 0;
  S.redDays = S.cash < 0 ? S.redDays + 1 : 0;
  if (S.redDays === 1) logEvent(S, `Cash is negative. ${BANKRUPT_DAYS} closing times in the red and the bank takes the keys.`, 'bad');

  const closedMonth = (S.day + 1) % DAYS_PER_MONTH === 0;
  S.day++;
  if (S.day % 7 === 0 || S.day === RIVAL_OPENS) startWeek(S);
  if (S.redDays >= BANKRUPT_DAYS) return finish(S, 'bankrupt');
  if (closedMonth) {
    S.report = closeMonth(S);
    S.month = emptyMonth();
    if (S.day >= LAST_DAY) return finish(S, netWorth(S) >= GOAL_WORTH ? 'win' : 'short');
    S.mode = 'month';
  }
  if (S.day % 7 === 0 && S.day < LAST_DAY) {
    const t = trendNow(S);
    logEvent(S, `New week: ${GENRES[t.hot].name} games are HOT, ${GENRES[t.cold].name} is out. Next week: ${GENRES[trendNext(S).hot].name}.`, 'warn');
  }
}

function finish(S, result) {
  S.result = result;
  S.mode = 'end';
  S.finalWorth = netWorth(S);
}

// The month's report, with the single most expensive avoidable mistake called out.
export function closeMonth(S) {
  const m = S.month;
  const income = sum(m.income), costs = sum(m.cost);
  const net = income - costs;
  const grade = net >= 2400 && S.rep >= 4.0 && !m.rigCaught ? 'S'
    : net >= 1400 && S.rep >= 3.4 && !m.rigCaught ? 'A'
    : net >= 400 && S.rep >= 2.6 ? 'B'
    : net >= 0 ? 'C' : 'D';
  const milestones = [
    { label: 'Trend Hit', ok: (m.trendHits || 0) > 0 || S.slots.some((s) => s.board && s.board.genre === trendNow(S).hot) },
    { label: 'Zero Stockouts', ok: m.lost.stockout < 1 && S.slots.some((s) => s.type === 'snack') },
    { label: 'First Sequel', ok: (m.sequels || 0) > 0 || Object.values(S.shippedGenres || {}).some((g) => g.seq > 1) },
    m.rigCaught > 0 ? { label: 'Caught Rigging', bad: true } : { label: 'Clean Books', ok: true },
  ];
  return {
    month: monthOf(S.day), income: { ...m.income }, cost: { ...m.cost }, net, incomeTotal: income, costTotal: costs,
    grade, milestones,
    days: [...m.days], visitors: m.visitors, plays: m.plays, angry: m.angry, worth: netWorth(S), cash: S.cash, rep: S.rep,
    avoidable: diagnose(m), reviews: S.reviews.filter((r) => r.day >= S.day - DAYS_PER_MONTH),
    machines: S.slots.map((s, i) => ({ i, type: s.type, title: s.board?.title, genre: s.board?.genre, earned: s.earned || 0, plays: s.plays || 0, stale: !!(s.board && s.board.novelty < 0.38), rigged: !!s.rigged, price: s.price })).filter((x) => x.type && x.type !== 'tokens' && x.type !== 'snack' && x.type !== 'jukebox'),
  };
}

export function diagnose(m) {
  const items = [
    { key: 'rig', amount: m.lost.rig, text: `Rigged cabinets & suspicion (${m.rigCaught}x caught): the crowd stayed away` },
    { key: 'busy', amount: m.lost.busy, text: 'Queues turned busy crowds away — add capacity or Co-op Deck' },
    { key: 'broken', amount: m.lost.broken, text: 'Broken machines stood dark waiting for repairs' },
    { key: 'pricey', amount: m.lost.pricey, text: 'Players walked away from over-priced cabinets' },
    { key: 'stockout', amount: m.lost.stockout, text: 'The snack bar ran out of fries' },
    { key: 'bored', amount: m.lost.bored, text: 'Visitors found nothing fresh to play' },
    { key: 'rival', amount: m.lost.rival || 0, text: 'Pixel Palace out-classed your hot-genre cabinets and took that crowd' },
  ].map((x) => ({ ...x, amount: Math.round(x.amount) }));
  items.sort((a, b) => b.amount - a.amount);
  return items;
}
