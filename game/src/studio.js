// The dev loft: pick a genre and a budget tier, the developers code for some days, and a game
// board (PCB) lands in stock, ready to go into a cabinet on the floor.

import { DEV_TIERS, GENRES } from './config.js';
import { logEvent } from './state.js';
import { trendNow, trendNext } from './demand.js';

const ROMAN = ['', '', 'II', 'III', 'IV', 'V', 'VI'];

const TITLE_WORDS = {
  racer: [['Turbo', 'Kerb', 'Neon', 'Blip', 'Hairpin', 'Slip'], ['Rally', 'Dash', 'Circuit', 'Run', 'GP', 'Drift']],
  shooter: [['Star', 'Hex', 'Laser', 'Comet', 'Bolt', 'Orbit'], ['Raiders', 'Storm', 'Squad', 'Barrage', 'Siege', 'Patrol']],
  puzzle: [['Gem', 'Tile', 'Pip', 'Block', 'Prism', 'Knot'], ['Drop', 'Swap', 'Stack', 'Cascade', 'Lock', 'Garden']],
  fighter: [['Iron', 'Alley', 'Thunder', 'Paper', 'Brass', 'Moon'], ['Fists', 'Brawl', 'Duel', 'Knuckle', 'Clash', 'Kick']],
  rhythm: [['Disco', 'Beat', 'Tempo', 'Pulse', 'Synth', 'Groove'], ['Feet', 'Fever', 'Step', 'Hop', 'Wave', 'Line']],
};

export function makeBoard(S, genre, q, title) {
  const [a, b] = TITLE_WORDS[genre];
  let name = title;
  if (!name) {
    const used = new Set([
      ...(S.slots || []).map((s) => s.board?.title).filter(Boolean),
      ...(S.boards || []).map((x) => x.title).filter(Boolean),
    ]);
    for (let k = 0; k < 24; k++) {
      const cand = `${S.rng.pick(a)} ${S.rng.pick(b)}`;
      if (!used.has(cand)) { name = cand; break; }
    }
    if (!name) name = `${S.rng.pick(a)} ${S.rng.pick(b)}`;
  }
  return { id: S.nextId++, genre, q, novelty: 1, title: name };
}

export function canStartProject(S) {
  const tier = DEV_TIERS[S.draft.tier];
  if (S.project) return 'The loft is already coding a game.';
  if (!S.staff.dev.length) return 'Hire a developer first.';
  if (S.cash < tier.cost) return `Need $${tier.cost} to fund it.`;
  return null;
}

export function startProject(S) {
  const why = canStartProject(S);
  if (why) return why;
  const tier = DEV_TIERS[S.draft.tier];
  S.cash -= tier.cost;
  S.today.cost.dev += tier.cost;
  const prev = S.shippedGenres?.[S.draft.genre];
  const isSequel = !!(prev && prev.bestQ >= 0.55);
  let title;
  if (isSequel) {
    const num = Math.min(ROMAN.length - 1, (prev.seq || 1) + 1);
    title = `${prev.baseTitle} ${ROMAN[num]}`;
  } else {
    title = makeBoard(S, S.draft.genre, 0).title;
  }
  S.project = { genre: S.draft.genre, tier: S.draft.tier, done: 0, days: tier.days, title, isSequel };
  logEvent(S, `Loft started ${isSequel ? 'sequel ' : ''}"${title}" (${GENRES[S.draft.genre].name}, ${tier.name}).`);
  return null;
}

// Called every sim step with the fraction of a day that passed.
export function stepStudio(S, dayFrac) {
  const devs = S.staff.dev;
  for (const d of devs) d.task = S.project ? `Coding "${S.project.title}"` : 'Waiting for a brief';
  if (!S.project || !devs.length) return;
  S.project.done += dayFrac * devs.length;
  if (S.project.done < S.project.days) return;
  const tier = DEV_TIERS[S.project.tier];
  const lead = devs[0];
  const skill = devs.reduce((m, d) => Math.max(m, d.skill), 0);
  const specBonus = devs.some((d) => d.spec === S.project.genre) ? 0.08 : 0;
  const sequelBonus = S.project.isSequel ? 0.06 : 0;
  const q = Math.min(0.98, S.rng.range(tier.q[0], tier.q[1]) + 0.04 * (skill - 1) + specBonus + sequelBonus);
  const board = makeBoard(S, S.project.genre, q, S.project.title);
  board.sequel = !!S.project.isSequel;
  S.boards.push(board);
  S.shippedGenres = S.shippedGenres || {};
  const prev = S.shippedGenres[board.genre];
  if (S.project.isSequel && prev) {
    prev.seq = (prev.seq || 1) + 1;
    prev.bestQ = Math.max(prev.bestQ, q);
    S.month.sequels = (S.month.sequels || 0) + 1;
  } else if (!prev || q > prev.bestQ) {
    S.shippedGenres[board.genre] = { baseTitle: board.title, bestQ: q, seq: 1 };
  }
  if (board.genre === trendNow(S).hot || board.genre === trendNext(S).hot) S.month.trendHits = (S.month.trendHits || 0) + 1;
  for (const d of devs) d.skill = Math.min(5, d.skill + 0.25);
  logEvent(S, `"${board.title}" is done: quality ${Math.round(q * 100)}${board.sequel ? ' (sequel +6!)' : ''}. Put it in a cabinet.`, 'good');
  S.fx.push({ kind: 'text', x: 170, y: 120, text: `NEW BOARD: ${board.title}`, color: GENRES[board.genre].color, life: 3 });
  S.project = null;
  if (lead) lead.task = 'Waiting for a brief';
}
