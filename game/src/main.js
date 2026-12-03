// Boots Quarterforge: scales the 1280x800 stage to the window, runs the fixed-step sim and the
// draw loop, and turns clicks and keys into actions. ?shot=<scene>&seed=N stages a screenshot
// scene instead (see shots.js) and sets window.__shotReady when it is painted.

import { newGame } from './state.js';
import { step } from './economy.js';
import { drawScene } from './scene.js';
import { initHud, updateHud, toast } from './hud.js';
import { titleScreen, crewScreen, ledgerScreen, endScreen, hideModal } from './screens.js';
import { build, setPrice, toggleRig, upgrade, coopUpgrade, swapBoard, sell, restock, levelUp } from './floor.js';
import { startProject } from './studio.js';
import { hire, fire } from './staff.js';
import { slotAt } from './layout.js';
import { sfx, toggleMute } from './audio.js';
import { BUILD_KEYS } from './config.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1e9);
const shot = params.get('shot');

const stage = document.getElementById('stage');
const canvas = document.getElementById('scene');
const g = canvas.getContext('2d');
let S = newGame(seed);
let overlay = null; // 'crew' | 'ledger' | null while playing

function fit() {
  const k = Math.min(innerWidth / 1280, innerHeight / 800);
  stage.style.transform = `translate(${(innerWidth - 1280 * k) / 2}px, ${(innerHeight - 800 * k) / 2}px) scale(${k})`;
  stage.dataset.k = k;
}
addEventListener('resize', fit); fit();

function stagePoint(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 800 / r.height };
}

function report(err, okSound = 'click') { if (err) { toast(err); sfx.bad(); } else sfx[okSound](); }

function act(name, arg) {
  if (S.mode === 'title' && name !== 'start') return;
  const sel = S.selected?.kind === 'slot' ? S.selected.i : -1;
  switch (name) {
    case 'start': S = newGame(seed); S.mode = 'play'; hideModal(); overlay = null; sfx.done(); break;
    case 'restart': S = newGame(Math.floor(Math.random() * 1e9)); S.mode = 'play'; hideModal(); overlay = null; break;
    case 'pick': S.buildType = S.buildType === arg ? null : arg; sfx.click(); break;
    case 'buildhere': report(build(S, sel, arg), 'build'); S.buildType = null; break;
    case 'price': setPrice(S, sel, Number(arg)); sfx.click(); break;
    case 'rig': toggleRig(S, sel); (S.slots[sel]?.rigged ? sfx.bad : sfx.click)(); break;
    case 'upgrade': report(upgrade(S, sel), 'build'); break;
    case 'coop': report(coopUpgrade(S, sel), 'build'); break;
    case 'levelup': report(levelUp(S, sel), 'build'); break;
    case 'swap': report(swapBoard(S, sel), 'build'); break;
    case 'sell': sell(S, sel); S.selected = null; sfx.click(); break;
    case 'restock': report(restock(S)); break;
    case 'genre': S.draft.genre = arg; sfx.click(); break;
    case 'tier': S.draft.tier = Number(arg); sfx.click(); break;
    case 'develop': report(startProject(S)); break;
    case 'hire': report(hire(S, arg)); if (overlay === 'crew') crewScreen(S); break;
    case 'fire': fire(S, arg); sfx.click(); if (overlay === 'crew') crewScreen(S); break;
    case 'pause': S.paused = !S.paused; break;
    case 'speed': S.speed = Number(arg); S.paused = false; break;
    case 'staff': overlay = overlay === 'crew' ? null : 'crew'; overlay ? crewScreen(S) : hideModal(); break;
    case 'ledger': overlay = overlay === 'ledger' ? null : 'ledger'; overlay ? ledgerScreen(S) : hideModal(); break;
    case 'close': overlay = null; hideModal(); if (S.mode === 'month') S.mode = 'play'; break;
    case 'endnext': hideModal(); S.mode = 'end'; endScreen(S); break;
  }
}

canvas.addEventListener('pointerdown', (e) => {
  if (S.mode !== 'play') return;
  const { x, y } = stagePoint(e);
  const i = slotAt(x, y);
  if (i < 0) { S.selected = null; S.buildType = null; return; }
  if (S.buildType && !S.slots[i].type) { report(build(S, i, S.buildType), 'build'); S.buildType = null; S.selected = { kind: 'slot', i }; return; }
  S.selected = S.selected?.i === i ? null : { kind: 'slot', i };
  sfx.click();
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (S.mode === 'title') { if (k === 'enter' || k === ' ') act('start'); return; }
  if (S.mode === 'end') { if (k === 'r') act('restart'); return; }
  if (k === 'escape') { if (overlay || S.mode === 'month') act('close'); else { S.selected = null; S.buildType = null; } return; }
  if (S.mode === 'month') { if (k === 'enter' || k === ' ') act('close'); return; }
  const n = Number(k);
  if (n >= 1 && n <= BUILD_KEYS.length) act('pick', BUILD_KEYS[n - 1]);
  else if (k === ' ') { e.preventDefault(); act('pause'); }
  else if (k === 'f') act('speed', S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1);
  else if (k === '[') act('price', -1);
  else if (k === ']') act('price', 1);
  else if (k === 'x') act('rig');
  else if (k === 'g') act('develop');
  else if (k === 's') act('restock');
  else if (k === 'u') act('upgrade');
  else if (k === 'o') act('coop');
  else if (k === 'v') act('levelup');
  else if (k === 'w') act('swap');
  else if (k === 'c') act('staff');
  else if (k === 'l') act('ledger');
  else if (k === 'm') toast(toggleMute() ? 'Sound off' : 'Sound on');
});

initHud(S, act);
// debugging and playtests: read the live run, or fast-forward it, from the console
window.__game = { get state() { return S; }, step: (sec) => { for (let k = 0; k < sec * 20; k++) step(S, 0.05); } };

let last = performance.now(), acc = 0, hudT = 0, coinsSeen = 0, modeSeen = '';
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (!S.paused && (S.mode === 'play' || S.mode === 'title')) {
    acc += dt * (S.mode === 'title' ? 1 : S.speed);
    while (acc >= 0.05) { step(S, 0.05); acc -= 0.05; }
  }
  if (S.mode !== modeSeen) {
    modeSeen = S.mode;
    if (S.mode === 'month') { overlay = null; ledgerScreen(S, S.report); sfx.done(); }
    if (S.mode === 'end') { if (S.report && S.result !== 'bankrupt' && !S.endShown) { S.endShown = true; ledgerScreen(S, S.report, true); } else endScreen(S); }
  }
  const coins = S.fx.filter((f) => f.kind === 'coin' && f.t > 0.95).length;
  if (coins > coinsSeen && S.mode === 'play') sfx.coin();
  coinsSeen = coins;
  drawScene(g, S, now / 1000);
  if ((hudT -= dt) <= 0) {
    hudT = 0.2; updateHud(S);
    if (overlay === 'crew') crewScreen(S);
    document.getElementById('status').textContent = `Day ${S.day + 1}, cash ${Math.round(S.cash)} dollars`;
  }
  requestAnimationFrame(frame);
}

if (shot) {
  S = stageShot(shot, seed, { ledgerScreen, crewScreen, titleScreen, endScreen });
  overlay = shot === 'crew' ? 'crew' : null;
  updateHud(S);
  drawScene(g, S, 1.2);
  if (overlay === 'crew') crewScreen(S);
  if (shot === 'ledger') ledgerScreen(S, S.report);
  if (shot === 'title') titleScreen();
  requestAnimationFrame(() => { drawScene(g, S, 1.2); window.__shotReady = true; });
} else {
  S.mode = 'title';
  // attract mode: a pre-built hall runs behind the title
  S = stageShot('attract', seed, {});
  S.mode = 'title';
  titleScreen();
  requestAnimationFrame(frame);
}
