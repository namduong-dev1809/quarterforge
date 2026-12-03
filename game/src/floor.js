// What the player does to the floor: build into a slot, set a cabinet's price, rig it, upgrade it,
// swap a fresh board in, sell it, restock the snack bar.

import { BUILDINGS, PLAY_PRICES, UPGRADE_COST, COOP_COST, SWAP_COST, RESTOCK_UNITS, SNACK_COST, MAX_LEVEL, levelCost } from './config.js';
import { slotX } from './layout.js';
import { logEvent } from './state.js';
import { trendNow } from './demand.js';

export function buildCost(type) { return BUILDINGS[type].cost; }

export function canBuild(S, i, type) {
  const slot = S.slots[i];
  if (!slot || slot.type) return 'That slot is taken.';
  if (S.cash < buildCost(type)) return `Need $${buildCost(type)}.`;
  if (type === 'cabinet' && !S.boards.length) return 'No game board in stock: make one in the loft.';
  return null;
}

export function build(S, i, type) {
  const why = canBuild(S, i, type);
  if (why) return why;
  const cost = buildCost(type);
  S.cash -= cost;
  S.today.cost.builds += cost;
  const slot = { type, level: 1, built: S.day, wear: 0, broken: false, upgraded: false, coop: false, rigged: false, price: 0.5, plays: 0, earned: 0, queue: [] };
  if (type === 'cabinet') {
    slot.board = bestBoard(S);
    S.boards.splice(S.boards.indexOf(slot.board), 1);
    slot.price = slot.board.q > 0.7 ? 0.75 : 0.5;
    if (slot.board.genre === trendNow(S).hot) S.month.trendHits = (S.month.trendHits || 0) + 1;
  }
  if (type === 'snack') S.snacks = Math.max(S.snacks, 20);
  S.slots[i] = slot;
  logEvent(S, `Built a ${BUILDINGS[type].name} in slot ${i + 1}${slot.board ? ` running "${slot.board.title}"` : ''}.`);
  return null;
}

function bestBoard(S) {
  return S.boards.reduce((a, b) => (b.q * b.novelty > a.q * a.novelty ? b : a));
}

export function setPrice(S, i, dir) {
  const slot = S.slots[i];
  if (slot?.type !== 'cabinet') return;
  const k = PLAY_PRICES.indexOf(slot.price) + dir;
  if (k >= 0 && k < PLAY_PRICES.length) slot.price = PLAY_PRICES[k];
}

export function toggleRig(S, i) {
  const slot = S.slots[i];
  if (slot?.type !== 'cabinet') return;
  slot.rigged = !slot.rigged;
  if (slot.rigged) S.riggedToday = true;
  logEvent(S, slot.rigged ? `Cabinet ${i + 1} rigged: it eats more quarters. Suspicion rises & the critic notices.` : `Cabinet ${i + 1} set fair again.`, slot.rigged ? 'bad' : 'info');
}

export function upgrade(S, i) {
  const slot = S.slots[i];
  if (slot?.type !== 'cabinet' || slot.upgraded) return 'Nothing to upgrade.';
  if (S.cash < UPGRADE_COST) return `Need $${UPGRADE_COST}.`;
  S.cash -= UPGRADE_COST; S.today.cost.builds += UPGRADE_COST;
  slot.upgraded = true;
  logEvent(S, `Cabinet ${i + 1} got a deluxe seat and speakers.`);
  return null;
}

// Lv1 -> Lv2 -> Lv3 for any machine: more pull, one more credit per session, a gold marquee.
export function levelUp(S, i) {
  const slot = S.slots[i];
  if (!slot?.type) return 'Nothing here.';
  const lvl = slot.level || 1;
  if (lvl >= MAX_LEVEL) return 'Already Lv3.';
  const cost = levelCost(slot.type, lvl);
  if (S.cash < cost) return `Need $${cost}.`;
  S.cash -= cost; S.today.cost.builds += cost;
  slot.level = lvl + 1;
  S.fx.push({ kind: 'text', x: slotX(i), y: 300, text: `Lv${slot.level}!`, color: '#ffd84a', life: 1.4 });
  logEvent(S, `${BUILDINGS[slot.type].name} in slot ${i + 1} upgraded to Lv${slot.level}.`, 'good');
  return null;
}

export function coopUpgrade(S, i) {
  const slot = S.slots[i];
  if (slot?.type !== 'cabinet' || slot.coop) return 'Co-op Deck already fitted.';
  if (S.cash < COOP_COST) return `Need $${COOP_COST}.`;
  S.cash -= COOP_COST; S.today.cost.builds += COOP_COST;
  slot.coop = true;
  logEvent(S, `Cabinet ${i + 1} fitted with a 2P Co-op Deck (faster plays, higher throughput).`);
  return null;
}

export function swapBoard(S, i) {
  const slot = S.slots[i];
  if (slot?.type !== 'cabinet') return 'Not a cabinet.';
  if (!S.boards.length) return 'No board in stock.';
  if (S.cash < SWAP_COST) return `Need $${SWAP_COST}.`;
  S.cash -= SWAP_COST; S.today.cost.builds += SWAP_COST;
  const fresh = bestBoard(S);
  S.boards.splice(S.boards.indexOf(fresh), 1);
  const old = slot.board;
  slot.board = fresh; slot.wear = Math.max(0, slot.wear - 0.3);
  logEvent(S, `Cabinet ${i + 1}: "${old.title}" out, "${fresh.title}" in.`);
  return null;
}

export function sell(S, i) {
  const slot = S.slots[i];
  if (!slot?.type) return;
  const back = Math.round(BUILDINGS[slot.type].cost * 0.4);
  S.cash += back;
  for (const p of S.people) if (p.slot === i) p.slot = -1;
  logEvent(S, `Sold the ${BUILDINGS[slot.type].name} in slot ${i + 1} for $${back}.`);
  S.slots[i] = { type: null };
  if (!S.slots.some((s) => s.type === 'snack')) S.snacks = 0;
}

export function restock(S) {
  const cost = RESTOCK_UNITS * SNACK_COST;
  if (!S.slots.some((s) => s.type === 'snack')) return 'Build a snack bar first.';
  if (S.cash < cost) return `Need $${cost}.`;
  S.cash -= cost; S.today.cost.stock += cost;
  S.snacks += RESTOCK_UNITS;
  return null;
}

export function assetValue(S) {
  let v = 0;
  for (const s of S.slots) if (s.type) v += BUILDINGS[s.type].cost * 0.5 * (s.level || 1) + (s.upgraded ? 100 : 0) + (s.coop ? 80 : 0);
  return v + S.boards.length * 80;
}
