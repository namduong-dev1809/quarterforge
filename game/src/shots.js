// Screenshot scenes. Each one plays real days with the scripted pilot (same rules as the game),
// then stops at a moment worth showing: the busy floor on critic day, the crew view, a closed
// month's ledger, the title over a running hall.

import { newGame } from './state.js';
import { step } from './economy.js';
import { pilotMorning } from './pilot.js';
import { toggleRig, build, upgrade, coopUpgrade } from './floor.js';
import { hire } from './staff.js';
import { slotX, HALL, CASH_TARGET } from './layout.js';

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
    // Saturday of week 7 (day 47), month 2: the rival is open, a full floor in the black, one cabinet
    // rigged since Thursday so suspicion is high, and the critic walks in with his magnifying glass.
    const plan = {
      keep: 6, extra: 'pinball', quiet: 47,
      morning: (s) => {
        const free = () => s.slots.findIndex((x, i) => !x.type && i !== 6);
        if (s.day === 45) {
          const cab = s.slots.findIndex((x) => x.type === 'cabinet');
          if (cab >= 0 && !s.slots[cab].rigged) toggleRig(s, cab);
        }
      },
    };
    run(S, (s) => s.day === 47 && s.t >= 0.62 && s.critic && s.critic.state === 'in', plan);
    S.selected = null;
    S.buildType = 'photo';
    return S;
  }
  if (name === 'floor-old') {
    // Daytime Saturday (day 26, t ~ 0.43): all 5 building types on 6/7 slots (2 cabs, tokens, jukebox, snack, claw) + empty SLOT 7,
    // in the black today, 1 cabinet rigged with suspicion ~30-45% while Vera walks in.
    const plan = {
      keep: 6, noSwap: 0, maxCab: 2,
      morning: (s) => {
        const free = () => s.slots.findIndex((x, i) => !x.type && i !== 6);
        if (s.day === 0 && !s.slots[2].type && s.cash > 250) build(s, 2, 'tokens');
        if (s.day >= 4 && !s.slots.some((x) => x.type === 'claw') && free() >= 0 && s.cash > 400) build(s, free(), 'claw');
        if (s.day >= 6 && !s.slots.some((x) => x.type === 'snack') && free() >= 0 && s.cash > 400) build(s, free(), 'snack');
        if (s.day >= 7 && !s.slots.some((x) => x.type === 'jukebox') && free() >= 0 && s.cash > 300) build(s, free(), 'jukebox');
        if (s.day === 25) {
          // rig cabinet 0 on Friday so suspicion climbs into ~30-45% by Saturday afternoon
          const cab = s.slots.findIndex((x) => x.type === 'cabinet');
          if (cab >= 0 && !s.slots[cab].rigged) toggleRig(s, cab);
        }
      },
    };
    let seen = -1, guard = 0;
    while (!(S.day === 26 && S.t >= 0.43 && S.critic && S.critic.state === 'in') && guard++ < 400000) {
      if (S.mode === 'month') S.mode = 'play';
      if (S.mode === 'end') break;
      if (S.day !== seen) {
        seen = S.day;
        // on day 26 morning, don't spend cash on dev/builds so today's net is cleanly in the black
        if (S.day !== 26) pilotMorning(S, 'good', plan);
        plan.morning(S);
      }
      step(S, 0.05);
    }
    // ensure lively mid-flight coins from active earners so the cover reads immediately at 768x480
    const coinCount = S.fx.filter((f) => f.kind === 'coin').length;
    const earners = S.slots.map((s, i) => [s, i]).filter(([s]) => s.type === 'cabinet' || s.type === 'claw' || s.type === 'snack');
    for (let k = coinCount; k < 6 && earners.length; k++) {
      const idx = earners[k % earners.length][1];
      const frac = 0.22 + (k % 5) * 0.14;
      const x0 = slotX(idx), y0 = HALL.floorY - 145;
      const x = x0 + (CASH_TARGET.x - x0) * frac;
      const y = y0 + (CASH_TARGET.y - y0) * frac - Math.sin(frac * Math.PI) * 120;
      S.fx.push({ kind: 'coin', x, y, x0, y0, t: frac, dur: 1.0 });
    }
    S.selected = null;
    S.buildType = 'cabinet';
    return S;
  }
  if (name === 'crew') {
    const plan = {
      morning: (s) => {
        if (s.day === 32) {
          if (!s.staff.tech.length) hire(s, 'tech');
          if (!s.staff.clerk.length && s.slots.some((x) => x.type === 'snack')) hire(s, 'clerk');
          const c0 = s.slots[0];
          if (c0?.type === 'cabinet') {
            if (!c0.upgraded && s.cash >= 220) upgrade(s, 0);
            if (!c0.coop && s.cash >= 160) coopUpgrade(s, 0);
          }
        }
      },
    };
    run(S, (s) => s.day >= 33 && s.t > 0.42, plan);
    S.selected = { kind: 'slot', i: 0 };
    return S;
  }
  if (name === 'ledger') {
    // Month 2 solidly in the black with one rigged Saturday (day 47) so AVOIDABLE shows Rigged & Too busy
    const plan = {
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
