// The dev loft: pick a genre and a budget tier, the developers code for some days, and a game
// board (PCB) lands in stock, ready to go into a cabinet on the floor.

import { DEV_TIERS, GENRES } from './config.js';
import { logEvent } from './state.js';

const TITLE_WORDS = {
  racer: [['Turbo', 'Kerb', 'Neon', 'Blip', 'Hairpin', 'Slip'], ['Rally', 'Dash', 'Circuit', 'Run', 'GP', 'Drift']],
  shooter: [['Star', 'Hex', 'Laser', 'Comet', 'Bolt', 'Orbit'], ['Raiders', 'Storm', 'Squad', 'Barrage', 'Siege', 'Patrol']],
  puzzle: [['Gem', 'Tile', 'Pip', 'Block', 'Prism', 'Knot'], ['Drop', 'Swap', 'Stack', 'Cascade', 'Lock', 'Garden']],
  fighter: [['Iron', 'Alley', 'Thunder', 'Paper', 'Brass', 'Moon'], ['Fists', 'Brawl', 'Duel', 'Knuckle', 'Clash', 'Kick']],
  rhythm: [['Disco', 'Beat', 'Tempo', 'Pulse', 'Synth', 'Groove'], ['Feet', 'Fever', 'Step', 'Hop', 'Wave', 'Line']],
};

export function makeBoard(S, genre, q, title) {
  const [a, b] = TITLE_WORDS[genre];
  return { id: S.nextId++, genre, q, novelty: 1, title: title || `${S.rng.pick(a)} ${S.rng.pick(b)}` };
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
  const board = makeBoard(S, S.draft.genre, 0);
  S.project = { genre: S.draft.genre, tier: S.draft.tier, done: 0, days: tier.days, title: board.title };
  logEvent(S, `Loft started "${board.title}" (${GENRES[S.draft.genre].name}, ${tier.name}).`);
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
  const q = Math.min(0.98, S.rng.range(tier.q[0], tier.q[1]) + 0.04 * (skill - 1) + specBonus);
  const board = makeBoard(S, S.project.genre, q, S.project.title);
  S.boards.push(board);
  for (const d of devs) d.skill = Math.min(5, d.skill + 0.25);
  logEvent(S, `"${board.title}" is done: quality ${Math.round(q * 100)}. Put it in a cabinet.`, 'good');
  S.fx.push({ kind: 'text', x: 170, y: 120, text: `NEW BOARD: ${board.title}`, color: GENRES[board.genre].color, life: 3 });
  S.project = null;
  if (lead) lead.task = 'Waiting for a brief';
}
