// Screenshot scenes. Each one plays real days with the scripted pilot (same rules as the game),
// then stops at a moment worth showing: the busy floor on critic day, the crew view, a closed
// month's ledger, the title over a running hall.

import { newGame } from './state.js';
import { step } from './economy.js';
import { pilotMorning } from './pilot.js';
import { toggleRig, build } from './floor.js';

function run(S, until, plan = {}) {
  let seen = -1, guard = 0;
  while (!until(S) && guard++ < 400000) {
    if (S.mode === 'month') S.mode = 'play';
    if (S.mode === 'end') break;
    if (S.day !== seen) { seen = S.day; pilotMorning(S, 'good', plan); plan.morning?.(S); }
    step(S, 0.05);
  }
  return S;
}

export function stageShot(name, seed) {
  const S = newGame(seed);
  S.mode = 'play';
  if (name === 'attract') {
    run(S, (s) => s.day >= 9 && s.t > 0.55, { keep: 6 });
    S.selected = null;
    return S;
  }
  if (name === 'title') {
    run(S, (s) => s.day >= 9 && s.t > 0.55, { keep: 6 });
    S.mode = 'title';
    return S;
  }
  if (name === 'floor') {
    // the greedy temptation: rig the busiest cabinet on critic morning and get caught
    const plan = {
      keep: 6, noSwap: 0,
      morning: (s) => {
        const free = s.slots.findIndex((x, i) => !x.type && i !== 6);
        if (s.day >= 3 && free >= 0 && s.slots.some((x) => x.type === 'snack') && !s.slots.some((x) => x.type === 'claw') && s.cash > 600) build(s, free, 'claw');
        if (s.day === 12) {
          const best = s.slots.map((x, i) => [x, i]).filter(([x]) => x.type === 'cabinet').sort((a, b) => b[0].plays - a[0].plays)[0];
          if (best && !best[0].rigged) toggleRig(s, best[1]);
        }
      },
    };
    run(S, (s) => s.day === 12 && s.reviews.length && s.critic && s.critic.state === 'out', plan);
    for (let k = 0; k < 10; k++) step(S, 0.05);
    S.selected = null;
    S.buildType = 'cabinet';
    return S;
  }
  if (name === 'crew') {
    run(S, (s) => s.day >= 33 && s.t > 0.62);
    const cab = S.slots.findIndex((x) => x.type === 'cabinet');
    S.selected = cab >= 0 && cab < 3 ? { kind: 'slot', i: cab } : null;
    return S;
  }
  if (name === 'ledger') {
    // month 2 with one bad week: a cabinet rigged before the Saturday review
    const plan = { morning: (s) => { if (s.day === 40) { const i = s.slots.findIndex((x) => x.type === 'cabinet'); if (i >= 0 && !s.slots[i].rigged) toggleRig(s, i); } if (s.day === 42) s.slots.forEach((x, i) => x.rigged && toggleRig(s, i)); } };
    run(S, (s) => s.day >= 56 && s.report && s.report.month === 2, plan);
    S.mode = 'month';
    return S;
  }
  return S;
}
