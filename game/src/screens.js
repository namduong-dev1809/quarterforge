// Full screens over the hall: the title, the crew + visitors view, the month's profit ledger and
// the end of the run.

import { STAFF, GENRES, BUILDINGS, COHORTS, COHORT_KEYS, GOAL_WORTH, LAST_DAY } from './config.js';
import { money, stars } from './hud.js';
import { drawPerson } from './sprites.js';
import { monthOf, netWorth, closeMonth } from './economy.js';

const $ = (id) => document.getElementById(id);

let shown = '';
// Rewrites the screen only when it changed, so buttons stay put under the pointer.
export function showModal(html) { if (html !== shown) { shown = html; $('modal').innerHTML = html; } $('modal').classList.remove('hidden'); }
export function hideModal() { shown = ''; $('modal').classList.add('hidden'); $('modal').innerHTML = ''; }

export function titleScreen() {
  showModal(`<div class="shade" style="background:linear-gradient(90deg,rgba(20,12,32,0.08),rgba(20,12,32,0.58) 38%)"></div>
    <div class="title-logo">
      <div class="tag">ARCADE HALL TYCOON</div>
      <h1>QUARTER<br>FORGE</h1>
      <p>Make games in the back room. Ship them as cabinets. Wire neighbor synergies and fill the floor before rent eats you alive.</p>
      <div class="pills"><span>8 Machines</span><span>18 Upgrades</span><span>5 Genres</span><span>4 Crowds</span><span>9 Town Events</span><span>1 Rival Hall</span><span>84 Days</span></div>
      <div class="loop"><span>Code a game</span><span>→ Build & pair</span><span>→ Price it</span><span>→ Chase the trend</span><span>→ Don't rig it…</span></div>
      <button class="start" data-act="start">▶ Open the Hall</button>
      <div class="keys">Mouse: cards, slots, buttons · 1-8 build · [ ] price · X rig · U/O upgrade · V level · W swap · S restock · G start game · Space pause · F speed · L ledger · C crew</div>
      <div class="keys">Goal: net worth ${money(GOAL_WORTH)} by day ${LAST_DAY}. Three closing times in the red and the bank takes the keys.</div>
    </div>`);
}

function portrait(p, opts) {
  const c = document.createElement('canvas'); c.width = 92; c.height = 116;
  const g = c.getContext('2d'); g.scale(2, 2);
  drawPerson(g, { ...p, x: 23, y: 54, thought: null, state: 'idle', dir: 1 }, 0, opts);
  return c.toDataURL();
}

const LOOK = {
  dev: (m, k) => [{ shirt: '#3a7bd5', skin: ['#d9a878', '#f3d3b0'][k % 2], hair: ['#1c1c28', '#c98b3a'][k % 2] }, {}],
  tech: () => [{ shirt: '#2f6fb0', skin: '#d9a878', hair: '#1c1c28' }, { cap: '#ffb347', tool: true, pants: '#24456b' }],
  clerk: () => [{ shirt: '#ff4f7b', skin: '#f3d3b0', hair: '#8a2c2c' }, { cap: '#f5f1e6' }],
};

export function crewScreen(S) {
  const crew = ['dev', 'tech', 'clerk'].flatMap((role) => S.staff[role].map((m, k) => ({ m, role, k })));
  const allVisitors = S.people.filter((p) => p.kind === 'visitor');
  const seenNames = new Set();
  const visitors = [];
  for (const p of allVisitors) {
    if (seenNames.has(p.name)) continue;
    seenNames.add(p.name);
    visitors.push(p);
    if (visitors.length >= 6) break;
  }
  const counts = {};
  for (const k of COHORT_KEYS) counts[k] = 0;
  for (const p of allVisitors) counts[p.cohort || 'regular'] = (counts[p.cohort || 'regular'] || 0) + 1;
  showModal(`<div class="sheet staff-sheet">
    <div class="kicker">Crew & visitors</div><h2>Who runs the hall</h2>
    <div class="roster">${crew.map(({ m, role, k }) => {
      const [look, opts] = LOOK[role](m, k);
      return `<div class="person"><img src="${portrait(look, opts)}" width="46" height="58" style="border:2px solid #1b1226;border-radius:6px;background:#e9e0f4">
        <div style="flex:1;min-width:0"><div class="nm">${m.name}</div><div class="role">${STAFF[role].name} · ${money(STAFF[role].wage)}/day${m.spec ? ` · loves ${GENRES[m.spec].name}` : ''}</div>
        <div class="task">${m.task}</div><div class="meter"><i style="width:${(m.skill / (role === 'dev' ? 5 : 3)) * 100}%"></i></div></div></div>`;
    }).join('') || '<div class="muted">Nobody yet.</div>'}</div>
    <div class="hire-row">${Object.keys(STAFF).map((r) => `<button data-act="hire" data-arg="${r}" ${S.staff[r].length >= STAFF[r].max ? 'disabled' : ''}>Hire ${STAFF[r].name} · ${money(STAFF[r].wage)}/day</button>`).join('')}</div>
    <div class="hire-row">${Object.keys(STAFF).map((r) => `<button style="background:#e2d8ee" data-act="fire" data-arg="${r}" ${S.staff[r].length ? '' : 'disabled'}>Let a ${STAFF[r].name.toLowerCase()} go</button>`).join('')}</div>
    <div class="section-h">Guest Mix · ${allVisitors.length} on the floor</div>
    <div class="cohort-bar">${COHORT_KEYS.map((k) => `<div class="cohort-pill"><span class="cdot" style="background:${COHORTS[k].color}"></span><b>${COHORTS[k].name}s: ${counts[k]}</b><small>${COHORTS[k].hint}</small></div>`).join('')}</div>
    <div class="visitors">${visitors.map((p) => {
      const c = COHORTS[p.cohort || 'regular'];
      return `<div class="visitor"><b>${p.name}</b> <span class="cbadge" style="background:${c.color}">${c.name}</span><br>
      loves ${GENRES[p.fav].name} · ${money(p.spent)} · ${p.mood > 0.2 ? '😀' : p.mood < -0.2 ? '😠' : '🙂'}<br><span class="muted">${p.state === 'play' ? 'playing' : p.state === 'queue' ? 'queueing' : p.state === 'out' ? 'leaving' : 'browsing'}${p.thought && p.thoughtT > 0 ? ` · "${p.thought}"` : ''}</span></div>`;
    }).join('') || '<div class="muted">The floor is empty.</div>'}</div>
    <div style="position:absolute;right:16px;top:14px"><button data-act="close">Close (Esc)</button></div>
  </div>`);
}

// Which machines carry the hall: lifetime takings per machine, with stale or rigged ones flagged.
function machineTable(r) {
  const rows = (r.machines || []).sort((a, b) => b.earned - a.earned).slice(0, 6);
  if (!rows.length) return '';
  const top = Math.max(1, ...rows.map((m) => m.earned));
  return `<div class="machines"><b>Machines, lifetime takings</b>${rows.map((m) => `<div class="mrow"><span class="dot" style="background:${m.genre ? GENRES[m.genre].color : '#e04f8c'}"></span>
    <span class="mn">${m.title || BUILDINGS[m.type]?.name || 'Claw Crane'}${m.stale ? ' <em>cobwebs</em>' : ''}${m.rigged ? ' <em class="r">rigged</em>' : ''}</span>
    <span class="mbar"><i style="width:${(m.earned / top) * 100}%"></i></span><b>${money(m.earned)}</b></div>`).join('')}</div>`;
}

export function ledgerScreen(S, report, final) {
  const r = report || closeMonth(S);
  const inc = r.income, c = r.cost;
  const days = r.days;
  const posMax = Math.max(60, ...days.map((d) => d.net));
  const negMax = Math.max(0, ...days.map((d) => -d.net));
  const span = posMax + negMax || 1;
  const zero = 170 * (negMax / span);
  const av = r.avoidable.filter((a) => a.amount > 0);
  const worst = days.length ? days.reduce((a, b) => (b.net < a.net ? b : a)) : null;
  const grade = r.grade || (r.net >= 1500 ? 'A' : r.net >= 400 ? 'B' : r.net >= 0 ? 'C' : 'D');
  const milestones = r.milestones || [];
  showModal(`<div class="shade"></div><div class="sheet ledger-sheet">
    <div class="ledger-head">
      <div><div class="kicker">${report ? `Month ${r.month} closed` : `Month ${monthOf(S.day) + 1} so far`} · Profit & loss</div>
      <h2>The Ledger: ${r.net >= 0 ? 'in the black' : 'in the red'} ${money(r.net)}</h2></div>
      <div class="grade-badge g-${grade}"><small>GRADE</small><b>${grade}</b></div>
    </div>
    ${milestones.length ? `<div class="milestones">${milestones.map((m) => `<span class="ms-pill ${m.bad ? 'bad' : m.ok ? 'ok' : ''}">${m.bad ? '✗' : m.ok ? '✓' : '○'} ${m.label}</span>`).join('')}</div>` : ''}
    <div class="bigline"><div><small>Income</small><b class="up" style="color:#2f9d6a">${money(r.incomeTotal)}</b></div><div><small>Costs</small><b style="color:#c0283c">${money(r.costTotal)}</b></div>
      <div><small>Net</small><b style="color:${r.net >= 0 ? '#2f9d6a' : '#c0283c'}">${money(r.net)}</b></div><div><small>Visitors · plays</small><b style="font-size:20px">${r.visitors.toLocaleString("en-US")} · ${r.plays.toLocaleString("en-US")}</b></div>
      <div><small>Net worth · goal</small><b>${money(r.worth)}</b> <span style="font-size:12px">/ ${money(GOAL_WORTH)}</span></div></div>
    <div class="ledger-cols">
      <div><table class="ltable"><tr><td colspan="2"><b>INCOME</b></td></tr>
        <tr><td>Cabinet plays</td><td>${money(inc.plays)}</td></tr><tr><td>Claw, pinball, hockey, photo</td><td>${money(inc.claw)}</td></tr><tr><td>Snack bar</td><td>${money(inc.snacks)}</td></tr>
        <tr class="total"><td>Total</td><td>${money(r.incomeTotal)}</td></tr></table>
      ${machineTable(r)}</div>
      <table class="ltable"><tr><td colspan="2"><b>COSTS</b></td></tr>
        <tr><td>Rent</td><td>${money(c.rent)}</td></tr><tr><td>Wages</td><td>${money(c.wages)}</td></tr><tr><td>Power</td><td>${money(c.power)}</td></tr>
        <tr><td>Repairs</td><td>${money(c.repairs)}</td></tr><tr><td>Builds + upgrades</td><td>${money(c.builds)}</td></tr><tr><td>Game dev</td><td>${money(c.dev)}</td></tr><tr><td>Snack stock</td><td>${money(c.stock)}</td></tr>
        <tr class="total"><td>Total</td><td>${money(r.costTotal)}</td></tr></table>
      <div><b>Net per day</b>${worst ? ` <span class="muted" style="color:#6b5a7f">worst: day ${worst.day + 1}, ${money(worst.net)}</span>` : ''}
        <div class="chart"><div class="zero" style="bottom:${zero}px"></div><span class="ytick" style="top:2px">+${money(posMax)}</span><span class="ytick" style="bottom:${Math.max(2, zero - 7)}px">$0</span>${negMax > 0 ? `<span class="ytick" style="bottom:2px">-${money(negMax)}</span>` : ''}${days.map((d) => `<i class="${d.net < 0 ? 'neg' : ''}" style="height:${Math.abs(d.net) / span * 170}px;margin-bottom:${d.net < 0 ? zero - Math.abs(d.net) / span * 170 : zero}px"></i>`).join('')}</div>
        <div class="reviews"><b>Coin Courier reviews</b>${(r.reviews || []).slice(0, 4).map((v) => `<div>Day ${v.day + 1}: <span style="color:#c9971a">${stars(v.stars)}</span> "${v.headline}"</div>`).join('') || '<div class="muted">No review yet.</div>'}</div>
      </div>
    </div>
    ${av.length ? `<div class="avoid"><b>AVOIDABLE: ${av[0].text}. About ${money(av[0].amount)} lost.</b>
      <ul>${av.slice(1, 4).map((a) => `<li>${a.text}: ${money(a.amount)}</li>`).join('')}</ul></div>` : '<div class="avoid" style="border-color:#2f9d6a;background:#e3f6ea"><b style="color:#1f7a4c">A clean month: nothing obvious left on the table.</b></div>'}
    <div style="position:absolute;right:20px;top:16px"><button data-act="${final ? 'endnext' : 'close'}" style="font-size:16px;padding:6px 16px;background:#b8ef4f">${final ? 'See the result ▶' : report ? 'Next month ▶' : 'Close (Esc)'}</button></div>
  </div>`);
}

export function endScreen(S) {
  const r = S.result;
  const title = r === 'win' ? 'Hall of Fame!' : r === 'bankrupt' ? 'Repossessed.' : 'Doors still open, goal missed';
  const line = r === 'win' ? `Net worth ${money(S.finalWorth)} by day ${LAST_DAY}. Quarterforge is the busiest hall in town.`
    : r === 'bankrupt' ? `Three closing times in the red on day ${S.day}. The bank changed the locks.`
    : `Net worth ${money(S.finalWorth)} of ${money(GOAL_WORTH)} after ${LAST_DAY} days.`;
  showModal(`<div class="shade"></div><div class="sheet end-sheet">
    <div class="kicker">The run is over</div><h2>${title}</h2><p style="font-size:17px">${line}</p>
    <p>Reviews: ${S.reviews.length} · best ${S.reviews.length ? stars(Math.max(...S.reviews.map((v) => v.stars))) : '–'} · visitors ${S.history.reduce((a, h) => a + h.visitors, 0).toLocaleString('en-US')}</p>
    <button data-act="restart" style="font-size:20px;padding:8px 24px;background:#b8ef4f">Play again (R)</button></div>`);
}
