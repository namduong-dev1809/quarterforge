// A scripted player: the screenshot scenes and the balance check run real days with it. It plays
// a sensible hall (or a greedy one that rigs cabinets) through the same actions a person uses.

import { build, swapBoard, setPrice, toggleRig, restock, upgrade, coopUpgrade, levelUp } from './floor.js';
import { startProject } from './studio.js';
import { hire } from './staff.js';
import { trendNow, trendNext, isStale, willingToPay } from './demand.js';
import { GENRE_KEYS, PLAY_PRICES, MAX_LEVEL, levelCost } from './config.js';

export function pilotMorning(S, style = 'good', opts = {}) {
  const free = () => S.slots.findIndex((s, i) => !s.type && i !== opts.keep);
  const count = (t) => S.slots.filter((s) => s.type === t).length;
  const roomForCab = () => count('cabinet') < (opts.maxCab ?? 3) || (!opts.maxCab && count('snack') && count('claw') && count(opts.extra || 'pinball'));
  while (S.boards.length && free() >= 0 && S.cash > 420 && roomForCab()) { if (build(S, free(), 'cabinet')) break; }
  if (!S.project && S.staff.dev.length && S.cash > 500) {
    const nt = trendNext(S);
    S.draft.genre = S.rng.chance(0.7) ? nt.hot : S.rng.pick(GENRE_KEYS.filter((g) => g !== trendNow(S).cold));
    S.draft.tier = S.cash > 2600 ? 2 : S.cash > 900 ? 1 : 0;
    startProject(S);
  }
  if (count('tokens') === 0 && free() >= 0 && S.cash > 500) build(S, free(), 'tokens');
  while (S.boards.length && free() >= 0 && S.cash > 420 && roomForCab()) { if (build(S, free(), 'cabinet')) break; }
  if (S.boards.length) {
    const stale = S.slots.findIndex((s, i) => isStale(s) && i !== opts.noSwap);
    if (stale >= 0) swapBoard(S, stale);
  }
  if (count('snack') === 0 && free() >= 0 && S.cash > 800 && S.day > 3) build(S, free(), 'snack');
  if (count('claw') === 0 && free() >= 0 && S.cash > 850 && S.day > 5) build(S, free(), 'claw');
  const extra = opts.extra || 'pinball';
  if (count(extra) === 0 && free() >= 0 && S.cash > 750 && S.day > 6) build(S, free(), extra);
  // spare cash goes into levelling the best earner
  if (S.cash > 2400) {
    const best = S.slots.map((s, i) => [s, i]).filter(([s]) => s.type && (s.level || 1) < MAX_LEVEL).sort((a, b) => (b[0].earned || 0) - (a[0].earned || 0))[0];
    if (best && S.cash - levelCost(best[0].type, best[0].level || 1) > 1800) levelUp(S, best[1]);
  }
  if (S.staff.tech.length === 0 && count('cabinet') >= 2 && S.cash > 500) hire(S, 'tech');
  if (S.staff.clerk.length === 0 && count('snack') && S.cash > 550) hire(S, 'clerk');
  if (S.staff.dev.length < 2 && S.day > 14 && S.cash > 2500) hire(S, 'dev');
  if (count('snack') && S.snacks < 12 && !S.staff.clerk.length) restock(S);
  const weekday = S.day % 7;
  S.slots.forEach((s, i) => {
    if (s.type !== 'cabinet') return;
    const wtp = willingToPay(S, s, null);
    const want = [...PLAY_PRICES].reverse().find((p) => p <= wtp * 0.8) || 0.25;
    while (s.price < want) { const p = s.price; setPrice(S, i, 1); if (p === s.price) break; }
    while (s.price > want) { const p = s.price; setPrice(S, i, -1); if (p === s.price) break; }
    if (!s.coop && S.cash > 1600 && s.board.q > 0.55) coopUpgrade(S, i);
    if (!s.upgraded && S.cash > 2000 && s.board.q > 0.65) upgrade(S, i);
    if (style === 'greedy' && !s.rigged) toggleRig(S, i);
    if (style === 'mon_thu') {
      const wantRig = weekday < 4;
      if (wantRig && !s.rigged) toggleRig(S, i);
      if (!wantRig && s.rigged) toggleRig(S, i);
    }
  });
}
