// Visitors on the floor: they come in from the street, change money at the token booth, pick a
// machine by how much it pulls them, queue, play, pay, maybe grab fries, and leave. Every coin
// they drop flies up to the cash counter.

import { GENRE_KEYS, RIG_TAKE, RIG_MOOD, SNACK_PRICE, FIRST_NAMES, COHORTS, COHORT_KEYS, ATTRACTIONS } from './config.js';
import { DOOR_X, HALL, slotX, CASH_TARGET } from './layout.js';
import { pull, willingToPay, trendNow, expectedVisitors, arrivalProfile, playPrice } from './demand.js';
import { spendSynergyMult, snackSynergyBonus, hasJukebox } from './synergy.js';

const WALK = 120; // px per sim second
const SHIRTS = ['#f2c14e', '#4ecdc4', '#ff6b6b', '#6c8cff', '#f78fb3', '#9ad15a', '#f5f1e6', '#ff9f43'];
const SKIN = ['#f3d3b0', '#d9a878', '#a8714a', '#6e4630', '#ffe0c4'];
const HAIR = ['#2b1d14', '#5a3a1e', '#c98b3a', '#1c1c28', '#8a2c2c', '#e8d18a'];

export function spawnVisitor(S, opts = {}) {
  const t = trendNow(S);
  const mix = S.event?.mix;
  const pref = mix && Object.keys(mix).find((k) => S.rng.chance(mix[k]));
  const cohort = opts.cohort || pref || S.rng.pick(COHORT_KEYS);
  const def = COHORTS[cohort];
  let fav;
  if (cohort === 'kid') fav = S.rng.chance(0.55) ? 'puzzle' : S.rng.chance(0.4) ? t.hot : S.rng.pick(GENRE_KEYS);
  else if (cohort === 'pro') fav = S.rng.chance(0.6) ? S.rng.pick(['shooter', 'fighter']) : S.rng.pick(GENRE_KEYS);
  else if (cohort === 'date') fav = S.rng.chance(0.55) ? 'rhythm' : S.rng.pick(GENRE_KEYS);
  else fav = S.rng.chance(0.35) ? t.hot : S.rng.pick(GENRE_KEYS);
  const hired = new Set(['dev', 'tech', 'clerk'].flatMap((r) => S.staff[r].map((m) => m.name)));
  const pool = FIRST_NAMES.filter((n) => !hired.has(n));
  const name = S.rng.pick(pool.length ? pool : FIRST_NAMES);
  const p = {
    id: S.nextId++, kind: 'visitor', name, cohort,
    x: DOOR_X + 30, y: S.rng.range(518, 586), tx: DOOR_X - 40,
    state: 'in', timer: 0, slot: -1, visits: 0, seen: [],
    budget: S.rng.range(def.budget[0], def.budget[1]) * (S.rep > 3.5 ? 1.15 : 1) * (S.event?.budget || 1), spent: 0,
    fav, mood: 0, thought: null, thoughtT: 0, plush: false,
    shirt: S.rng.pick(SHIRTS), skin: S.rng.pick(SKIN), hair: S.rng.pick(HAIR), kid: cohort === 'kid',
    phase: S.rng.range(0, 6), jx: S.rng.range(-18, 18),
    ...opts,
  };
  S.people.push(p);
  S.today.visitors++;
  const booth = S.slots.findIndex((s) => s.type === 'tokens');
  if (booth >= 0) { p.tx = slotX(booth); p.state = 'booth-go'; p.boothSlot = booth; }
  else choose(S, p);
  return p;
}

function say(p, text, t = 1.6) { p.thought = text; p.thoughtT = t; }

function coin(S, x, y, amount) {
  S.fx.push({ kind: 'coin', x, y, x0: x, y0: y, t: 0, dur: 0.9 + S.rng.range(0, 0.3) });
  const tx = x + S.rng.range(-16, 16);
  let ty = HALL.floorY - 232;
  for (let k = 0; k < 6; k++) {
    if (!S.fx.some((f) => f.kind === 'text' && Math.abs(f.x - tx) < 45 && Math.abs(f.y - ty) < 22)) break;
    ty -= 24;
  }
  S.fx.push({ kind: 'text', x: tx, y: ty, text: `+$${amount.toFixed(2)}`, color: '#ffd84a', life: 1.15 });
  S.cashPulse = (S.cashPulse || 0) + 1;
}

export function choose(S, p) {
  let total = 0;
  const opts = [];
  S.slots.forEach((s, i) => {
    if (i === p.lastSlot) return;
    const qWeight = 1 / (1 + (s.queue?.length || 0) * 0.55);
    const w = pull(S, s, p.fav, p.cohort, i) * (p.seen.includes(i) ? 0.6 : 1) * qWeight;
    if (w > 0.12) { opts.push([i, w * w]); total += w * w; }
  });
  if (!opts.length) {
    if (p.visits === 0) { say(p, 'Nothing new...'); S.today.lost.bored += p.budget * 0.5; p.mood -= 0.2; }
    return snackOrLeave(S, p);
  }
  let r = S.rng() * total;
  let pick = opts[0][0];
  for (const [i, w] of opts) { r -= w; if (r <= 0) { pick = i; break; } }
  p.slot = pick; p.seen.push(pick); p.tx = slotX(pick); p.state = 'go';
}

function snackOrLeave(S, p) {
  const bar = S.slots.findIndex((s) => s.type === 'snack');
  const snackLvl = bar >= 0 ? (S.slots[bar].level || 1) - 1 : 0;
  const chance = Math.min(0.95, (0.62 + snackSynergyBonus(S) + snackLvl * 0.1 + (p.cohort === 'date' ? 0.15 : 0)) * (S.event?.snack || 1));
  if (bar >= 0 && p.budget >= SNACK_PRICE && S.rng.chance(chance) && !p.snacked) {
    p.slot = bar; p.tx = slotX(bar) + 10; p.state = 'snack-go'; p.returnAfterSnack = false; return;
  }
  p.slot = -1; p.tx = DOOR_X + 40; p.state = 'out';
}

function arrive(S, p) {
  const s = S.slots[p.slot];
  if (!s || !s.type || s.broken) { say(p, s?.broken ? 'Broken?!' : 'Huh.'); return choose(S, p); }
  if (s.user && s.user !== p.id) {
    if (s.queue.length >= 3) {
      say(p, 'Too busy');
      if (!p.turnedAway) { p.turnedAway = true; S.today.lost.busy += Math.min(p.budget, 4); }
      return choose(S, p);
    }
    s.queue.push(p.id); p.state = 'queue'; return;
  }
  startPlay(S, p, s);
}

function startPlay(S, p, s) {
  const price = playPrice(s);
  if (price > willingToPay(S, s, p.fav, p.cohort) * S.rng.range(0.85, 1.25) || price > p.budget) {
    say(p, price > p.budget ? 'Out of cash' : 'Pricey!');
    if (price <= p.budget) S.today.lost.pricey += price;
    releaseSlot(S, s, p);
    return choose(S, p);
  }
  s.user = p.id; p.state = 'play';
  p.timer = S.rng.range(0.6, 1.0) * (s.coop ? 0.62 : 1);
  p.x = slotX(p.slot) + (s.type === 'snack' ? 10 : 0);
}

function finishPlay(S, p, s) {
  const att = ATTRACTIONS[s.type];
  const isClaw = !!att; // claw, pinball, air hockey, photo booth: fixed price, no board
  const price = playPrice(s);
  const q = att ? 0.5 : s.board.q;
  const lvl = (s.level || 1) - 1;
  const credits = att ? att.credits[0] + S.rng.int(att.credits[1] - att.credits[0] + 1) + lvl : 6 + Math.floor(q * 6 * S.rng()) + (s.upgraded ? 2 : 0) + lvl;
  const synSpend = spendSynergyMult(S, p.slot);
  let take = price * credits * (s.rigged ? RIG_TAKE : 1) * synSpend;
  take = Math.min(take, Math.floor(p.budget / 0.25) * 0.25);
  if (take > 0) {
    p.budget -= take; p.spent += take; S.cash += take;
    if (isClaw) S.today.income.claw += take; else S.today.income.plays += take;
    S.today.plays += credits; s.plays += credits; s.earned += take;
    coin(S, slotX(p.slot), HALL.floorY - 150, take);
  }
  if (s.type === 'claw') {
    const won = S.rng.chance(0.32);
    p.mood += won ? 0.65 : -0.04;
    if (won) p.plush = true;
    say(p, won ? 'Got plush!' : 'So close');
  } else if (att) {
    p.mood += 0.25 * (att.likes[p.cohort] || 1);
    if (S.rng.chance(0.35)) say(p, s.type === 'pinball' ? 'HIGH SCORE!' : s.type === 'hockey' ? 'Goal!' : 'Cute strip!');
  } else {
    p.mood += (q - 0.42) * 0.9;
  }
  if (hasJukebox(S)) p.mood += 0.08;
  if (s.rigged) {
    p.mood += RIG_MOOD; S.today.angry++;
    S.riggedToday = true;
    S.suspicion = Math.min(100, (S.suspicion || 0) + (p.cohort === 'regular' ? 5 : 3.5));
    S.rep = Math.max(0, S.rep - (p.cohort === 'regular' ? 0.03 : 0.022));
    say(p, 'RIGGED?!', 2.2);
  } else if (!isClaw) {
    if (q > 0.7) say(p, 'Great game!');
    else if (q < 0.4) say(p, 'Meh');
  }
  s.wear += 0.0016 * credits * (S.event?.wear || 1) * (s.rigged ? 1.5 : 1) * (1.25 - q * 0.35);
  if (s.wear >= 1 && !isClaw) { s.broken = true; s.wear = 1; say(p, 'It died!'); }
  releaseSlot(S, s, p);
  p.visits++; p.lastSlot = p.slot;
  const bar = S.slots.findIndex((x) => x.type === 'snack');
  const snackLvl = bar >= 0 ? (S.slots[bar].level || 1) - 1 : 0;
  const midSnackChance = (S.staff.clerk.length ? 0.38 : 0.24) + snackSynergyBonus(S) + snackLvl * 0.1 + (p.cohort === 'date' ? 0.14 : 0);
  if (bar >= 0 && p.visits >= 2 && !p.snacked && p.budget >= SNACK_PRICE && S.rng.chance(midSnackChance)) {
    p.slot = bar; p.tx = slotX(bar) + 10; p.state = 'snack-go'; p.returnAfterSnack = true; return;
  }
  if (p.budget >= 0.5 && p.visits < 6 && S.rng.chance(0.86)) choose(S, p);
  else snackOrLeave(S, p);
}

function releaseSlot(S, s, p) {
  if (s.user === p.id) s.user = null;
  if (s.queue) s.queue = s.queue.filter((id) => id !== p.id);
  if (!s.user && s.queue?.length && !s.broken) {
    const next = S.people.find((q) => q.id === s.queue[0]);
    s.queue.shift();
    if (next) startPlay(S, next, s);
  }
}

function walk(p, dt) {
  const d = p.tx - p.x;
  const step = WALK * dt * (p.kid ? 1.15 : 1);
  if (Math.abs(d) <= step) { p.x = p.tx; return true; }
  p.x += Math.sign(d) * step; p.dir = Math.sign(d);
  return false;
}

export function stepCrowd(S, dt) {
  // arrivals
  const perDay = expectedVisitors(S);
  S.arrivalAcc += perDay * arrivalProfile(S.t) / 0.963 * (dt / S.daySeconds);
  while (S.arrivalAcc >= 1) { S.arrivalAcc -= 1; spawnVisitor(S); }

  for (const p of S.people) {
    if (p.kind !== 'visitor') continue;
    p.phase += dt * 6;
    if (p.thoughtT > 0) p.thoughtT -= dt;
    const s = S.slots[p.slot];
    switch (p.state) {
      case 'in': if (walk(p, dt)) choose(S, p); break;
      case 'booth-go':
        if (walk(p, dt)) { p.state = 'booth'; p.timer = 0.7; }
        break;
      case 'booth':
        if ((p.timer -= dt) <= 0) {
          const boothLvl = (S.slots[p.boothSlot]?.level || 1) - 1;
          p.budget *= 1.35 + boothLvl * 0.05;
          choose(S, p);
        }
        break;
      case 'go':
        if (!s?.type) { choose(S, p); break; }
        if (walk(p, dt)) arrive(S, p);
        break;
      case 'queue': {
        if (!s?.type || s.broken) { releaseSlot(S, s || {}, p); say(p, 'Ugh.'); choose(S, p); break; }
        const jukeLvl = S.slots.reduce((m, x) => (x.type === 'jukebox' ? Math.max(m, x.level || 1) : m), 0);
        const maxWait = (S.staff.clerk.length ? 9.5 : 7) + (jukeLvl ? 2 + (jukeLvl - 1) : 0);
        if ((p.wait = (p.wait || 0) + dt) > maxWait) {
          releaseSlot(S, s, p); say(p, 'Too slow'); p.wait = 0;
          if (!p.turnedAway) { p.turnedAway = true; S.today.lost.busy += Math.min(p.budget, 4); }
          choose(S, p);
        }
        break;
      }
      case 'play':
        if (!s?.type) { choose(S, p); break; }
        if ((p.timer -= dt) <= 0) finishPlay(S, p, s);
        break;
      case 'snack-go':
        if (walk(p, dt)) { p.state = 'snack'; p.timer = 0.9; }
        break;
      case 'snack':
        if ((p.timer -= dt) <= 0) {
          p.snacked = true;
          if (S.snacks > 0 && S.slots[p.slot]?.type === 'snack') {
            S.snacks--; p.budget -= SNACK_PRICE; S.cash += SNACK_PRICE; S.today.income.snacks += SNACK_PRICE;
            coin(S, p.x, HALL.floorY - 110, SNACK_PRICE); say(p, 'Fries!', 1.2); p.mood += 0.15;
          } else { say(p, 'Sold out?!'); S.today.lost.stockout += SNACK_PRICE; p.mood -= 0.15; }
          if (p.returnAfterSnack && p.budget >= 0.5 && p.visits < 6) { p.returnAfterSnack = false; choose(S, p); }
          else { p.slot = -1; p.tx = DOOR_X + 40; p.state = 'out'; }
        }
        break;
      case 'out':
        if (walk(p, dt)) p.gone = true;
        break;
    }
  }
  // queue placement: wait in a short line to the right of the machine
  S.slots.forEach((s, i) => {
    (s.queue || []).forEach((id, k) => {
      const q = S.people.find((p) => p.id === id);
      if (q) q.x += (slotX(i) + 26 + k * 20 - q.x) * Math.min(1, dt * 6);
    });
  });
  const leaving = S.people.filter((p) => p.gone);
  for (const p of leaving) S.rep = Math.max(0, Math.min(5, S.rep + Math.max(-0.6, Math.min(0.6, p.mood)) * 0.012));
  if (leaving.length) S.people = S.people.filter((p) => !p.gone);
}

export function stepFx(S, dt) {
  for (const f of S.fx) {
    if (f.kind === 'coin') {
      f.t += dt / f.dur;
      const k = Math.min(1, f.t);
      f.x = f.x0 + (CASH_TARGET.x - f.x0) * k;
      f.y = f.y0 + (CASH_TARGET.y - f.y0) * k - Math.sin(k * Math.PI) * 120;
      if (f.t >= 1) f.dead = true;
    } else {
      f.life -= dt; f.y -= dt * 26;
      if (f.life <= 0) f.dead = true;
    }
  }
  S.fx = S.fx.filter((f) => !f.dead);
}

export function clearFloor(S) {
  S.people = S.people.filter((p) => p.kind !== 'visitor');
  for (const s of S.slots) if (s.type) { s.user = null; s.queue = []; }
}
