// Visitors on the floor: they come in from the street, change money at the token booth, pick a
// machine by how much it pulls them, queue, play, pay, maybe grab fries, and leave. Every coin
// they drop flies up to the cash counter.

import { GENRE_KEYS, RIG_TAKE, RIG_MOOD, SNACK_PRICE, FIRST_NAMES } from './config.js';
import { DOOR_X, LANE_Y, HALL, slotX, CASH_TARGET } from './layout.js';
import { pull, willingToPay, trendNow, expectedVisitors, arrivalProfile } from './demand.js';

const WALK = 120; // px per sim second
const SHIRTS = ['#f2c14e', '#4ecdc4', '#ff6b6b', '#6c8cff', '#f78fb3', '#9ad15a', '#f5f1e6', '#ff9f43'];
const SKIN = ['#f3d3b0', '#d9a878', '#a8714a', '#6e4630', '#ffe0c4'];
const HAIR = ['#2b1d14', '#5a3a1e', '#c98b3a', '#1c1c28', '#8a2c2c', '#e8d18a'];

export function spawnVisitor(S, opts = {}) {
  const t = trendNow(S);
  const fav = S.rng.chance(0.35) ? t.hot : S.rng.pick(GENRE_KEYS);
  const p = {
    id: S.nextId++, kind: 'visitor', name: S.rng.pick(FIRST_NAMES),
    x: DOOR_X + 30, y: LANE_Y + S.rng.range(-6, 22), tx: DOOR_X - 40,
    state: 'in', timer: 0, slot: -1, visits: 0, seen: [],
    budget: S.rng.range(6, 18) * (S.rep > 3.5 ? 1.15 : 1), spent: 0,
    fav, mood: 0, thought: null, thoughtT: 0,
    shirt: S.rng.pick(SHIRTS), skin: S.rng.pick(SKIN), hair: S.rng.pick(HAIR), kid: S.rng.chance(0.3),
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
  S.fx.push({ kind: 'text', x, y: y - 10, text: `+$${amount.toFixed(2)}`, color: '#ffd84a', life: 1.1 });
}

export function choose(S, p) {
  let total = 0;
  const opts = [];
  S.slots.forEach((s, i) => {
    if (i === p.lastSlot) return;
    const w = pull(S, s, p.fav) * (p.seen.includes(i) ? 0.6 : 1);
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
  if (bar >= 0 && p.budget >= SNACK_PRICE && S.rng.chance(0.62) && !p.snacked) {
    p.slot = bar; p.tx = slotX(bar) + 10; p.state = 'snack-go'; return;
  }
  p.slot = -1; p.tx = DOOR_X + 40; p.state = 'out';
}

function arrive(S, p) {
  const s = S.slots[p.slot];
  if (!s || !s.type || s.broken) { say(p, s?.broken ? 'Broken?!' : 'Huh.'); return choose(S, p); }
  if (s.user && s.user !== p.id) {
    if (s.queue.length >= 3) { say(p, 'Too busy'); return choose(S, p); }
    s.queue.push(p.id); p.state = 'queue'; return;
  }
  startPlay(S, p, s);
}

function startPlay(S, p, s) {
  const price = s.type === 'claw' ? 1 : s.price;
  if (price > willingToPay(S, s, p.fav) * S.rng.range(0.85, 1.25) || price > p.budget) {
    say(p, price > p.budget ? 'Out of cash' : 'Pricey!');
    if (price <= p.budget) S.today.lost.pricey += price;
    releaseSlot(S, s, p);
    return choose(S, p);
  }
  s.user = p.id; p.state = 'play'; p.timer = S.rng.range(0.6, 1.0);
  p.x = slotX(p.slot) + (s.type === 'snack' ? 10 : 0);
}

function finishPlay(S, p, s) {
  const isClaw = s.type === 'claw';
  const price = isClaw ? 1 : s.price;
  const q = isClaw ? 0.5 : s.board.q;
  const credits = isClaw ? 1 + S.rng.int(2) : 6 + Math.floor(q * 6 * S.rng()) + (s.upgraded ? 2 : 0);
  let take = price * credits * (s.rigged ? RIG_TAKE : 1);
  take = Math.min(take, Math.floor(p.budget / 0.25) * 0.25);
  if (take > 0) {
    p.budget -= take; p.spent += take; S.cash += take;
    if (isClaw) S.today.income.claw += take; else S.today.income.plays += take;
    S.today.plays += credits; s.plays += credits; s.earned += take;
    coin(S, slotX(p.slot), HALL.floorY - 150, take);
  }
  p.mood += isClaw ? (S.rng.chance(0.25) ? 0.6 : -0.05) : (q - 0.42) * 0.9;
  if (s.rigged) {
    p.mood += RIG_MOOD; S.today.angry++;
    say(p, 'RIGGED?!', 2.2);
  } else if (isClaw) say(p, p.mood > 0.3 ? 'Got one!' : 'So close');
  else if (q > 0.7) say(p, 'Great game!');
  else if (q < 0.4) say(p, 'Meh');
  s.wear += 0.0016 * credits * (s.rigged ? 1.5 : 1) * (1.25 - q * 0.35);
  if (s.wear >= 1 && !isClaw) { s.broken = true; s.wear = 1; say(p, 'It died!'); }
  releaseSlot(S, s, p);
  p.visits++; p.lastSlot = p.slot;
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
        if ((p.timer -= dt) <= 0) { p.budget *= 1.35; choose(S, p); }
        break;
      case 'go':
        if (!s?.type) { choose(S, p); break; }
        if (walk(p, dt)) arrive(S, p);
        break;
      case 'queue':
        if (!s?.type || s.broken) { releaseSlot(S, s || {}, p); say(p, 'Ugh.'); choose(S, p); break; }
        if ((p.wait = (p.wait || 0) + dt) > 7) { releaseSlot(S, s, p); say(p, 'Too slow'); p.wait = 0; choose(S, p); }
        break;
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
            coin(S, p.x, HALL.floorY - 110, SNACK_PRICE); say(p, 'Fries!', 1); p.mood += 0.15;
          } else { say(p, 'Sold out?!'); S.today.lost.stockout += SNACK_PRICE; p.mood -= 0.15; }
          p.slot = -1; p.tx = DOOR_X + 40; p.state = 'out';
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
