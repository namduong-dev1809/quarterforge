// The Saturday critic: walks the floor, plays the busiest machine, sniffs out any rigged one, and
// prints a star review that moves reputation, and with it next week's crowd.

import { CRITIC_WEEKDAY, DAYS_PER_WEEK } from './config.js';
import { DOOR_X, LANE_Y, slotX } from './layout.js';
import { isStale, expectedVisitors } from './demand.js';
import { logEvent } from './state.js';

export function criticDue(S) { return S.day % DAYS_PER_WEEK === CRITIC_WEEKDAY; }

export function stepCritic(S, dt) {
  if (criticDue(S) && !S.critic && !S.criticDone && S.t > 0.44) {
    const machines = S.slots.map((s, i) => [s, i]).filter(([s]) => s.type === 'cabinet' && s.board);
    if (!machines.length) { S.criticDone = true; return; }
    const rigged = machines.find(([s]) => s.rigged);
    const busiest = machines.reduce((a, b) => (b[0].plays > a[0].plays ? b : a));
    const target = (rigged || busiest)[1];
    S.critic = { kind: 'critic', name: 'Vera Quill', x: DOOR_X + 30, y: LANE_Y + 8, tx: slotX(target) - 34, slot: target, state: 'in', timer: 0, phase: 0 };
    logEvent(S, 'Vera Quill of the "Coin Courier" just walked in. Saturday review.', 'warn');
  }
  const c = S.critic;
  if (!c) return;
  c.phase += dt * 5;
  if (c.state === 'in' || c.state === 'out') {
    const d = c.tx - c.x;
    const step = 125 * dt;
    if (Math.abs(d) <= step) {
      c.x = c.tx;
      if (c.state === 'in') { c.state = 'judge'; c.timer = 2.4; }
      else { S.critic = null; S.criticDone = true; }
    } else c.x += Math.sign(d) * step;
  } else if (c.state === 'judge') {
    if ((c.timer -= dt) <= 0) { review(S, c); c.state = 'out'; c.tx = DOOR_X + 40; }
  }
}

function review(S, c) {
  const machines = S.slots.filter((s) => s.type === 'cabinet' && s.board);
  const rigged = machines.filter((s) => s.rigged).length;
  const avgQ = machines.reduce((a, s) => a + s.board.q * (0.5 + 0.5 * s.board.novelty), 0) / machines.length;
  const stale = S.slots.filter(isStale).length;
  const broken = S.slots.filter((s) => s.broken).length;
  const susp = S.suspicion || 0;
  let stars = 1 + avgQ * 4.2 + Math.min(1, S.slots.filter((s) => s.type).length / 6) - stale * 0.45 - broken * 0.5;
  let headline;
  let busted = false;
  if (rigged > 0) {
    stars = 1; headline = 'RIGGED MACHINES. AVOID.'; busted = true;
  } else if (susp >= 45) {
    stars = 1; headline = 'TAMPERED MECHS. AVOID.'; busted = true;
  } else if (susp >= 25 && S.rng() < (susp - 20) / 30) {
    stars = 2; headline = 'RUMORS OF RIGGED SLOTS'; busted = true;
  } else if (susp >= 15) {
    stars = Math.min(3, stars); headline = 'Players mutter about eaten coins';
  } else if (stars >= 4) headline = 'A hall worth the bus fare';
  else if (stars >= 3) headline = 'Solid, if a little dusty';
  else headline = stale ? 'Cobwebs and old games' : 'Thin floor, thin fun';
  stars = Math.max(1, Math.min(5, Math.round(stars)));
  const before = S.rep;
  S.rep = Math.max(0, Math.min(5, S.rep + (stars - S.rep) * (busted ? 0.8 : 0.45)));
  const drop = before - S.rep;
  if (busted) {
    S.month.rigCaught++;
    // the crowd that stays away for the rest of the week because of the review
    const lostVisitors = expectedVisitors(S, before, true) - expectedVisitors(S, S.rep, false);
    S.month.lost.rig += Math.max(0, lostVisitors) * 3.2 * 6;
  }
  if (drop > 0) S.month.repDrop += drop;
  S.reviews.unshift({ day: S.day, stars, headline, rigged: busted });
  c.thought = '★'.repeat(stars) + '☆'.repeat(5 - stars) + (busted ? ' SCAM!' : '');
  c.thoughtT = 6;
  logEvent(S, `Coin Courier: ${stars}★ "${headline}"`, stars <= 2 ? 'bad' : 'good');
  S.fx.push({ kind: 'text', x: c.x + 40, y: 300, text: `${stars}★ ${headline}`, color: stars <= 2 ? '#ff5d5d' : '#ffe27a', life: 3.5 });
}
