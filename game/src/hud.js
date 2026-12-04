// The DOM around the hall: the top strip (cash, day, stock, stars, trend), the build cards, the
// studio panel, today's ledger and the inspector card for whatever slot is selected.

import { BUILDINGS, BUILD_KEYS, GENRES, GENRE_KEYS, DEV_TIERS, WEEKDAYS, OPEN_HOUR, CLOSE_HOUR, UPGRADE_COST, COOP_COST, SWAP_COST, MONTHS, GOAL_WORTH, RESTOCK_UNITS, SNACK_COST, LAST_DAY } from './config.js';
import { trendNow, trendNext, willingToPay, isStale, weekOf } from './demand.js';
import { monthOf, rentToday, netWorth, sum } from './economy.js';
import { wagesPerDay } from './staff.js';
import { slotX } from './layout.js';
import { drawCabinet, drawClaw, drawTokenBooth, drawSnackBar, drawJukebox, drawPinball, drawAirHockey, drawPhotoBooth } from './sprites.js';
import { slotSynergies } from './synergy.js';
import { EVENTS, eventNext, rivalSteal } from './events.js';
import { ATTRACTIONS, MAX_LEVEL, levelCost } from './config.js';

const $ = (id) => document.getElementById(id);
export const money = (v) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString('en-US')}`;
export const stars = (r) => { const n = Math.round(r); return '★'.repeat(n) + '☆'.repeat(5 - n); };
export function clock(t) {
  const h = OPEN_HOUR + (CLOSE_HOUR - OPEN_HOUR) * Math.min(1, t);
  return `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60 / 10) * 10).padStart(2, '0')}`;
}

let act = () => {};
const cache = {};
// Rewrite a panel only when its markup changed, so a button is not swapped out under the pointer.
function set(id, html) { if (cache[id] !== html) { cache[id] = html; $(id).innerHTML = html; } }
export function initHud(S, onAction) {
  act = onAction;
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-act]');
    if (b) { e.stopPropagation(); act(b.dataset.act, b.dataset.arg); }
  });
  $('build').innerHTML = `<h3>Build <span>pick a card, then click an empty slot · keys 1-8</span></h3><div class="cards">${BUILD_KEYS.map((k) => `
    <div class="bcard" data-act="pick" data-arg="${k}" id="card-${k}"><span class="key">${BUILDINGS[k].key}</span>
      <canvas width="152" height="128" id="icon-${k}"></canvas><span class="cost">$${BUILDINGS[k].cost}</span>
      <div class="nm">${BUILDINGS[k].name}</div><p>${BUILDINGS[k].blurb}</p></div>`).join('')}</div><div class="counts" id="counts"></div>`;
  drawIcons();
}

function drawIcons() {
  const fake = { board: { genre: 'shooter', title: 'Star Raiders', q: 0.7, novelty: 1 }, price: 0.75 };
  const icons = {
    cabinet: (g) => drawCabinet(g, 76, 124, fake, 1),
    claw: (g) => drawClaw(g, 76, 124, {}, 1),
    tokens: (g) => drawTokenBooth(g, 76, 124, {}, 1),
    snack: (g) => drawSnackBar(g, 76, 124, {}, 1, 30),
    jukebox: (g) => drawJukebox(g, 76, 124, {}, 1),
    pinball: (g) => drawPinball(g, 76, 124, {}, 1),
    hockey: (g) => drawAirHockey(g, 76, 124, {}, 1),
    photo: (g) => drawPhotoBooth(g, 76, 124, {}, 1),
  };
  for (const k of BUILD_KEYS) {
    const c = $(`icon-${k}`); const g = c.getContext('2d');
    g.save(); g.translate(76, 124); g.scale(0.68, 0.68); g.translate(-76, -124); icons[k](g); g.restore();
  }
}

let lastCashPulse = 0;

// The size of the game, counted from the data rather than typed in, under the build cards.
function contentCounts(S) {
  const upgrades = BUILD_KEYS.length * (MAX_LEVEL - 1) + 2;
  const n = (v, label) => `<b>${v}</b> ${label}`;
  return [n(BUILD_KEYS.length, 'MACHINES'), n(upgrades, 'UPGRADES'), n(GENRE_KEYS.length, 'GENRES'), n(DEV_TIERS.length, 'DEV BUDGETS'), n(4, 'CROWDS'), n(EVENTS.length, 'TOWN EVENTS'), n(1, 'RIVAL HALL'), n(4, 'SYNERGIES'), n(3, 'STAFF ROLES')].join(' · ');
}

export function updateHud(S) {
  const t = trendNow(S), nx = trendNext(S);
  const today = sum(S.today.income) - sum(S.today.cost);
  const m = monthOf(S.day);
  const susp = Math.round(S.suspicion || 0);
  const pulseNow = (S.cashPulse || 0) !== lastCashPulse;
  lastCashPulse = S.cashPulse || 0;
  set('hud', `
    <div class="brand" title="Quarterforge"><i></i></div>
    <div class="stat cash${pulseNow ? ' pulse' : ''}"><small>Cash</small><b>${money(S.cash)} <span class="${today >= 0 ? 'up' : 'down'}" style="font-size:13px">${today >= 0 ? '+' : ''}${money(today)}</span></b></div>
    <div class="stat"><small>Day ${Math.min(S.day + 1, LAST_DAY)} / ${LAST_DAY} · Month ${Math.min(m + 1, MONTHS)}</small><b>${WEEKDAYS[S.day % 7]} ${clock(S.t)}</b></div>
    <div class="stat"><small>Stock</small><b>${S.boards.length} board${S.boards.length === 1 ? '' : 's'} · ${S.snacks} snacks</b></div>
    <div class="stat"><small>Rep · ${S.today.visitors} in today</small><b class="stars">${stars(S.rep)}${susp > 0 ? ` <span class="chip susp${susp >= 35 ? ' high' : ''}">SUSP ${susp}%</span>` : ''}</b></div>
    <div class="stat"><small>Wk ${weekOf(S.day) + 1} · ${S.event ? S.event.name : 'quiet week'} · next: ${GENRES[nx.hot].name}</small><b><span class="chip" style="background:${GENRES[t.hot].color}">HOT ${GENRES[t.hot].name}</span> <span class="chip" style="background:#9a90a8">OUT ${GENRES[t.cold].name}</span>${S.rival ? ` <span class="chip" style="background:${rivalSteal(S, t.hot) > 0.1 ? '#ff4f5e' : '#d8d2e8'}">RIVAL -${Math.round(rivalSteal(S, t.hot) * 100)}%</span>` : ''}</b></div>
    <div class="stat"><small>Goal · worth</small><b>${money(netWorth(S))} <span class="muted">/ ${money(GOAL_WORTH)}</span></b></div>
    <div class="hud-buttons">
      <button data-act="pause" class="${S.paused ? 'on' : ''}">${S.paused ? '▶' : '❚❚'}</button>
      ${[1, 2, 4].map((v) => `<button data-act="speed" data-arg="${v}" class="${S.speed === v && !S.paused ? 'on' : ''}">${v}x</button>`).join('')}
      <button data-act="staff">Crew</button><button data-act="ledger">Ledger</button>
    </div>`);

  for (const k of BUILD_KEYS) $(`card-${k}`).classList.toggle('on', S.buildType === k);

  const p = S.project, d = S.draft, tier = DEV_TIERS[d.tier];
  set('studio', `<div class="lh">STUDIO · NEXT GAME <span>${S.staff.dev.length} dev${S.staff.dev.length === 1 ? '' : 's'}</span></div>
    <div class="gg">${GENRE_KEYS.map((g) => `<button class="${d.genre === g ? 'on' : ''}" style="${d.genre === g ? '' : `background:${GENRES[g].color}`}" data-act="genre" data-arg="${g}">${GENRES[g].name.slice(0, 5)}${g === t.hot ? '🔥' : ''}</button>`).join('')}</div>
    <div class="tt">${DEV_TIERS.map((x, i) => `<button class="${d.tier === i ? 'on' : ''}" data-act="tier" data-arg="${i}">${x.name}<small>$${x.cost} · ${x.days}d</small></button>`).join('')}</div>
    ${p ? `<div class="muted">Coding "${p.title}" · ${Math.max(0, p.days - p.done).toFixed(1)}d left</div><div class="progress"><i style="width:${Math.min(100, p.done / p.days * 100)}%;background:${GENRES[p.genre].color}"></i></div>`
      : `<button class="go" data-act="develop" ${S.cash < tier.cost || !S.staff.dev.length ? 'disabled' : ''}>▶ Code ${GENRES[d.genre].name} · $${tier.cost} (G)</button>`}`);
  set('counts', contentCounts(S));

  const L = S.lastDay;
  const inc = S.today.income, cost = S.today.cost;
  const last = S.history.slice(-14);
  const maxAbs = Math.max(50, ...last.map((h) => Math.abs(h.net)));
  set('ticker', `<h3>Today's ledger <span>rent ${money(rentToday(S))}/day · wages ${money(wagesPerDay(S))}/day</span></h3>
    <div class="ledger-mini">
      <span>Plays</span><b class="up">${money(inc.plays)}</b><span>Rent+power</span><b class="down">${money(cost.rent + cost.power)}</b>
      <span>Attractions</span><b class="up">${money(inc.claw)}</b><span>Builds+dev</span><b class="down">${money(cost.builds + cost.dev)}</b>
      <span>Snacks</span><b class="up">${money(inc.snacks)}</b><span>Wages+repairs</span><b class="down">${money(cost.wages + cost.repairs + cost.stock)}</b>
      <div class="net"><span>Net so far ${L ? `<span class="muted">(yesterday ${money(sum(L.income) - sum(L.cost))})</span>` : ''}</span><span class="${today >= 0 ? 'up' : 'down'}">${money(today)}</span></div>
    </div>
    <div class="spark">${last.map((h) => `<i class="${h.net < 0 ? 'neg' : ''}" style="height:${Math.max(2, Math.abs(h.net) / maxAbs * 26)}px" title="Day ${h.day + 1}"></i>`).join('')}</div>
    <div class="log">${S.log.slice(0, 2).map((l) => `<div class="${l.tone}">D${l.day + 1} · ${l.text}</div>`).join('')}</div>`);

  updateInspector(S);
}

function updateInspector(S) {
  const el = $('inspector');
  const sel = S.selected;
  if (!sel || sel.kind !== 'slot') { el.classList.add('hidden'); return; }
  const s = S.slots[sel.i];
  el.classList.remove('hidden');
  const x = Math.min(1280 - 314, Math.max(348, slotX(sel.i) - 150));
  el.style.left = `${x}px`; el.style.top = '78px';
  if (!s.type) {
    set('inspector', `<h4>Slot ${sel.i + 1} · empty</h4><div class="sub">Pick what to build here.</div><div class="btns">${BUILD_KEYS.map((k) => `<button data-act="buildhere" data-arg="${k}">${BUILDINGS[k].name} $${BUILDINGS[k].cost}</button>`).join('')}</div>`);
    return;
  }
  const B = BUILDINGS[s.type];
  const syns = slotSynergies(S, sel.i);
  const synHtml = syns.length ? `<div class="syn-row">${syns.map((x) => `<span class="syn-pill" style="background:${x.color}">⚡ ${x.label} +${Math.round(x.bonus * 100)}%</span>`).join('')}</div>` : '';
  const susp = Math.round(S.suspicion || 0);
  if (s.type === 'cabinet') {
    const b = s.board, g = GENRES[b.genre];
    const wtp = willingToPay(S, s, null);
    set('inspector', `<h4 style="color:${g.dark}">${b.title}</h4><div class="sub">Cabinet ${sel.i + 1} · ${g.name}${b.genre === trendNow(S).hot ? ' · HOT this week' : b.genre === trendNow(S).cold ? ' · out of fashion' : ''}</div>
      ${synHtml}
      ${s.rigged ? `<div class="warn">RIGGED: ~2x quarters, suspicion ${susp}%, critic notices.</div>` : susp > 0 ? `<div class="warn" style="background:#fff2cc;border-color:#d98a00;color:#6e4200">SUSPICION ${susp}%: stays high until clean days cool it.</div>` : ''}
      ${s.broken ? '<div class="warn">BROKEN: earns nothing until fixed.</div>' : ''}
      ${isStale(s) ? '<div class="warn">Stale: cobwebs. Swap in a fresh board.</div>' : ''}
      <div class="kv"><span>Quality</span><b>${Math.round(b.q * 100)}</b><span>Freshness</span><b>${Math.round(b.novelty * 100)}%</b>
      <span>Price</span><b>$${s.price.toFixed(2)}</b><span>Fair</span><b>≈ $${wtp.toFixed(2)}</b>
      <span>Wear</span><b>${Math.round(s.wear * 100)}%</b><span>Plays</span><b>${s.plays}</b><span>Earned</span><b>${money(s.earned)}</b></div>
      <div class="btns"><button data-act="price" data-arg="-1">− price [</button><button data-act="price" data-arg="1">+ price ]</button>
      <button class="rig ${s.rigged ? 'on' : ''}" data-act="rig">${s.rigged ? 'Unrig' : 'Rig it'} (X)</button>
      <button data-act="swap" ${S.boards.length ? '' : 'disabled'}>Swap board $${SWAP_COST}</button>
      <button data-act="upgrade" ${s.upgraded ? 'disabled' : ''}>${s.upgraded ? 'Deluxe ✓' : `Deluxe seat $${UPGRADE_COST}`}</button>
      <button data-act="coop" ${s.coop ? 'disabled' : ''}>${s.coop ? 'Co-op ✓' : `Co-op Deck $${COOP_COST}`}</button>
      ${lvlBtn(s)}<button data-act="sell">Sell</button></div>`);
  } else {
    const lvl = s.level || 1;
    const extra = s.type === 'snack' ? `<div class="kv"><span>Stock</span><b>${S.snacks}</b><span>Level</span><b>Lv${lvl} (+${(lvl - 1) * 10}% impulse)</b><span>Clerk</span><b>${S.staff.clerk.length ? 'restocks nightly' : 'none: restock by hand'}</b></div><div class="btns"><button data-act="restock">Restock ${RESTOCK_UNITS} for $${RESTOCK_UNITS * SNACK_COST} (S)</button>${lvlBtn(s)}<button data-act="sell">Sell</button></div>`
      : ATTRACTIONS[s.type] ? `<div class="kv"><span>Price</span><b>$${ATTRACTIONS[s.type].price.toFixed(2)}</b><span>Level</span><b>Lv${lvl}</b><span>Plays</span><b>${s.plays}</b><span>Earned</span><b>${money(s.earned)}</b></div><div class="btns">${lvlBtn(s)}<button data-act="sell">Sell</button></div>`
      : s.type === 'jukebox' ? `<div class="kv"><span>Effect</span><b>+mood · +${1 + lvl}s queue</b><span>Novelty</span><b>-25% decay</b><span>Level</span><b>Lv${lvl}</b></div><div class="btns">${lvlBtn(s)}<button data-act="sell">Sell</button></div>`
      : `<div class="kv"><span>Effect</span><b>+${35 + (lvl - 1) * 5}% spend</b><span>Neighbor</span><b>+15% pull</b><span>Level</span><b>Lv${lvl}</b></div><div class="btns">${lvlBtn(s)}<button data-act="sell">Sell</button></div>`;
    set('inspector', `<h4>${B.name}</h4><div class="sub">Slot ${sel.i + 1} · ${B.blurb}</div>${synHtml}${extra}`);
  }
}

function lvlBtn(s) {
  const lvl = s.level || 1;
  return lvl >= MAX_LEVEL ? '<button disabled>Lv3 ★</button>' : `<button data-act="levelup">Lv${lvl + 1} $${levelCost(s.type, lvl)} (V)</button>`;
}

export function toast(text) {
  const el = $('toast');
  el.textContent = text; el.classList.remove('hidden');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), 2200);
}
