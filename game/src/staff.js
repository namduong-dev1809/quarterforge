// The crew: hire and let go, technicians walking out to fix broken machines, the clerk keeping the
// snack bar stocked, and the daily wage bill.

import { STAFF, GENRE_KEYS, RESTOCK_UNITS, SNACK_COST, CALLOUT_COST } from './config.js';
import { WORKSHOP_DOOR_X, slotX, HALL } from './layout.js';
import { logEvent } from './state.js';

export function hire(S, role) {
  const def = STAFF[role];
  if (S.staff[role].length >= def.max) return `Room for ${def.max} ${def.name.toLowerCase()}s.`;
  if (S.cash < def.wage * 2) return `Need $${def.wage * 2} (two days' wages up front).`;
  S.cash -= def.wage * 2; S.today.cost.wages += def.wage * 2;
  const m = { id: S.nextId++, role, name: S.takeName(), skill: 1, task: 'idle', x: WORKSHOP_DOOR_X - 60, state: 'home' };
  if (role === 'dev') m.spec = S.rng.pick(GENRE_KEYS);
  S.staff[role].push(m);
  logEvent(S, `Hired ${m.name}, ${def.name}.`, 'good');
  return null;
}

export function fire(S, role) {
  const m = S.staff[role].pop();
  if (m) logEvent(S, `${m.name} (${STAFF[role].name}) left the crew.`);
}

export function wagesPerDay(S) {
  let w = 0;
  for (const role in S.staff) w += S.staff[role].length * STAFF[role].wage;
  return w;
}

export function stepStaff(S, dt) {
  const broken = S.slots.map((s, i) => (s.broken ? i : -1)).filter((i) => i >= 0);
  for (const t of S.staff.tech) {
    t.phase = (t.phase || 0) + dt * 6;
    if (t.state === 'home') {
      const job = broken.find((i) => !S.staff.tech.some((o) => o !== t && o.job === i));
      if (job !== undefined) { t.job = job; t.state = 'go'; t.task = `Fixing machine ${job + 1}`; }
      else t.task = 'At the bench';
    }
    if (t.state === 'go') {
      if (!S.slots[t.job]?.broken) { t.state = 'back'; continue; }
      const tx = slotX(t.job) - 30;
      if (Math.abs(tx - t.x) < 3) { t.state = 'fix'; t.timer = 2.4 / t.skill; }
      else t.x += Math.sign(tx - t.x) * Math.min(Math.abs(tx - t.x), 140 * dt);
    } else if (t.state === 'fix') {
      if ((t.timer -= dt) <= 0) {
        const s = S.slots[t.job];
        if (s) { s.broken = false; s.wear = 0.1; }
        t.skill = Math.min(3, t.skill + 0.1);
        S.fx.push({ kind: 'text', x: slotX(t.job), y: HALL.floorY - 170, text: 'FIXED', color: '#7df0c8', life: 1.2 });
        t.state = 'back'; t.job = -1;
      }
    } else if (t.state === 'back') {
      const tx = WORKSHOP_DOOR_X - 60;
      if (Math.abs(tx - t.x) < 3) { t.state = 'home'; }
      else t.x += Math.sign(tx - t.x) * Math.min(Math.abs(tx - t.x), 140 * dt);
    }
  }
  const bar = S.slots.findIndex((s) => s.type === 'snack');
  for (const c of S.staff.clerk) c.task = bar >= 0 ? `Snack bar, ${S.snacks} in stock` : 'Sweeping (no snack bar)';
}

// End of day: the clerk restocks, and with no technician every broken machine is a paid call-out.
export function staffDayEnd(S) {
  const bar = S.slots.some((s) => s.type === 'snack');
  if (bar && S.staff.clerk.length && S.snacks < 15) {
    const cost = RESTOCK_UNITS * SNACK_COST;
    S.cash -= cost; S.today.cost.stock += cost; S.snacks += RESTOCK_UNITS;
  }
  if (!S.staff.tech.length) {
    S.slots.forEach((s, i) => {
      if (!s.broken) return;
      S.cash -= CALLOUT_COST; S.today.cost.repairs += CALLOUT_COST;
      s.broken = false; s.wear = 0.15;
      logEvent(S, `Repair call-out for machine ${i + 1}: $${CALLOUT_COST}. A technician would be cheaper.`, 'bad');
    });
  }
}
