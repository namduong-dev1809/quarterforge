// Screenshot scenes. Each one plays real days with the scripted pilot (same rules as the game),
// then stops at a moment worth showing: the busy floor on critic day, the crew view, a closed
// month's ledger, the title over a running hall.

import { newGame } from './state.js';
import { step } from './economy.js';
import { pilotMorning } from './pilot.js';
import { toggleRig, build, upgrade, coopUpgrade, levelUp } from './floor.js';
import { hire } from './staff.js';
import { slotX } from './layout.js';

function run(S, until, plan = {}) {
  let seen = -1, guard = 0;
  while (!until(S) && guard++ < 400000) {
    if (S.mode === 'month') S.mode = 'play';
    if (S.mode === 'end') break;
    if (S.day !== seen) { seen = S.day; if (S.day !== plan.quiet) pilotMorning(S, 'good', plan); plan.morning?.(S); }
    step(S, 0.05);
  }
  return S;
}

export function stageShot(name, seed) {
  const S = newGame(seed);
  S.mode = 'play';
  if (name === 'attract' || name === 'title') {
    const plan = {
      keep: 6,
      morning: (s) => {
        const free = () => s.slots.findIndex((x, i) => !x.type && i !== 6);
        if (s.day >= 6 && !s.slots.some((x) => x.type === 'claw') && free() >= 0 && s.cash > 400) build(s, free(), 'claw');
        if (s.day >= 8 && !s.slots.some((x) => x.type === 'snack') && free() >= 0 && s.cash > 400) build(s, free(), 'snack');
        if (s.day >= 10 && !s.slots.some((x) => x.type === 'jukebox') && free() >= 0 && s.cash > 300) build(s, free(), 'jukebox');
      },
    };
    run(S, (s) => s.day >= 15 && s.t > 0.36, plan);
    S.selected = null;
    if (name === 'title') S.mode = 'title';
    return S;
  }
  if (name === 'floor') {
    // Saturday of week 7 (day 47 = Day 48), month 2: rival open, 6 distinct silhouettes + empty Slot 7,
    // first cabinet rigged since Thursday, Vera mid-floor approaching it with real coins in flight.
    const plan = {
      keep: 6, extra: 'pinball', quiet: 47,
      morning: (s) => {
        if (s.day === 45) {
          const cab = s.slots.findIndex((x) => x.type === 'cabinet');
          if (cab >= 0 && !s.slots[cab].rigged) toggleRig(s, cab);
        }
        if (s.day === 46) {
          const cabs = s.slots.map((x, i) => [x, i]).filter(([x]) => x.type === 'cabinet');
          const c2 = cabs[1] || cabs[0];
          if (c2) {
            const [slot, idx] = c2;
            if (!slot.upgraded && s.cash >= 220) upgrade(s, idx);
            if (!slot.coop && s.cash >= 160) coopUpgrade(s, idx);
            while ((slot.level || 1) < 3 && s.cash >= 600) levelUp(s, idx);
          }
          const pb = s.slots.findIndex((x) => x.type === 'pinball');
          if (pb >= 0) while ((s.slots[pb].level || 1) < 3 && s.cash >= 600) levelUp(s, pb);
        }
      },
    };
    run(S, (s) => {
      if (s.day !== 47 || !s.critic || s.critic.state !== 'in') return false;
      const rigIdx = s.slots.findIndex((x) => x.rigged);
      const targetX = slotX(rigIdx >= 0 ? rigIdx : 0) + 170;
      const coins = s.fx.filter((f) => f.kind === 'coin').length;
      return (s.critic.x <= targetX + 120 && coins >= 4) || s.critic.x <= targetX - 40;
    }, plan);
    S.selected = null;
    S.buildType = 'photo';
    return S;
  }
  if (name === 'crew') {
    const plan = {
      keep: 6,
      morning: (s) => {
        if (s.day === 0 && !s.slots[1].type && s.cash > 250) build(s, 1, 'tokens');
        if (s.day === 32) {
          if (s.staff.dev.length < 2) hire(s, 'dev');
          if (!s.staff.tech.length) hire(s, 'tech');
          if (!s.staff.clerk.length && s.slots.some((x) => x.type === 'snack')) hire(s, 'clerk');
          const c0 = s.slots[0];
          if (c0?.type === 'cabinet') {
            if (!c0.upgraded && s.cash >= 220) upgrade(s, 0);
            if (!c0.coop && s.cash >= 160) coopUpgrade(s, 0);
            if ((c0.level || 1) < 2 && s.cash >= 220) levelUp(s, 0);
          }
        }
      },
    };
    run(S, (s) => s.day >= 33 && s.t > 0.54, plan);
    S.selected = { kind: 'slot', i: 0 };
    return S;
  }
  if (name === 'ledger') {
    // Month 2 solidly in the black with one rigged Saturday (day 47 = Day 48) so Vera catches it
    // (1★ "RIGGED MACHINES. AVOID.", Caught Rigging milestone, real Rigged avoidable cost).
    const plan = {
      extra: 'pinball',
      morning: (s) => {
        if (s.day === 47) {
          const i = s.slots.findIndex((x) => x.type === 'cabinet');
          if (i >= 0 && !s.slots[i].rigged) toggleRig(s, i);
        }
        if (s.day === 48) s.slots.forEach((x, i) => x.rigged && toggleRig(s, i));
      },
    };
    run(S, (s) => s.day >= 56 && s.report && s.report.month === 2, plan);
    S.mode = 'month';
    return S;
  }
  return S;
}
