// Draws the hall as a cross-section: dev loft and workshop on the left, the arcade floor with its
// seven slots in the middle, the street door on the right, then people, staff, coins and labels.

import { GENRES, BUILDINGS, DEV_TIERS } from './config.js';
import { trendNow, trendNext } from './demand.js';
import { HALL, BACKROOM, DOOR_X, slotX, WORKSHOP_DOOR_X } from './layout.js';
import { drawCabinet, drawClaw, drawTokenBooth, drawSnackBar, drawJukebox, drawPinball, drawAirHockey, drawPhotoBooth, drawLevel, drawEmptySlot, drawPerson, drawCoin, rr, tag, hexA, bubble } from './sprites.js';
import { synergyPairs } from './synergy.js';
import { eventNext, rivalSteal } from './events.js';

const INK = '#1b1226';

function sky(t) {
  // daylight to dusk to night across opening hours
  if (t < 0.45) return ['#7fd0e8', '#f6e3b0'];
  if (t < 0.75) return ['#ff9b6a', '#ffcf8a'];
  return ['#2a2756', '#6a4b8a'];
}

function drawStreet(g, S, time) {
  const [a, b] = sky(S.t);
  const gr = g.createLinearGradient(0, 0, 0, HALL.bottom);
  gr.addColorStop(0, a); gr.addColorStop(1, b);
  g.fillStyle = gr; g.fillRect(HALL.right, 52, 1280 - HALL.right, HALL.bottom - 52);
  // neighbouring block silhouette
  if (S.rival) drawRival(g, S, time);
  else {
    g.fillStyle = 'rgba(40,30,70,0.35)'; g.fillRect(HALL.right + 60, 150, 70, 380);
    g.fillStyle = 'rgba(255,230,150,0.55)'; for (let k = 0; k < 5; k++) g.fillRect(HALL.right + 74 + (k % 2) * 26, 175 + k * 60, 14, 22);
  }
  // pavement
  g.fillStyle = '#8f8aa0'; g.fillRect(HALL.right, HALL.floorY + 30, 1280 - HALL.right, HALL.bottom - (HALL.floorY + 30));
  g.fillStyle = '#6f6a82'; g.fillRect(HALL.right, HALL.floorY + 26, 1280 - HALL.right, 6);
  // vertical neon blade sign on the facade
  rr(g, HALL.right + 8, 120, 40, 190, 8); g.fillStyle = '#1b1226'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffb347'; g.stroke();
  g.save(); g.font = '900 24px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#3fd6e6'; g.shadowBlur = 14; g.fillStyle = (Math.floor(time * 2) % 7) ? '#c9fbff' : '#4a8a90';
  [...'ARCADE'].forEach((ch, k) => g.fillText(ch, HALL.right + 28, 140 + k * 30));
  g.restore();
  // street lamp
  g.fillStyle = INK; g.fillRect(1250, 250, 5, 300); g.fillRect(1226, 250, 30, 5);
  g.beginPath(); g.arc(1228, 262, 9, 0, 7); g.fillStyle = S.t > 0.7 ? '#ffe27a' : '#cfcbe0'; g.fill(); g.stroke();
}

function drawShell(g, S, time) {
  // outer wall + roof
  g.fillStyle = '#2d2140'; g.fillRect(HALL.left - 6, HALL.top - 8, HALL.right - HALL.left + 12, HALL.bottom - HALL.top + 8);
  // floor wallpaper: warm plum with gold diamonds, lit from the ceiling
  const wall = g.createLinearGradient(0, HALL.ceil, 0, HALL.floorY);
  wall.addColorStop(0, '#5b3d78'); wall.addColorStop(1, '#7a4f86');
  g.fillStyle = wall; g.fillRect(BACKROOM.right + 10, HALL.ceil, HALL.right - BACKROOM.right - 10, HALL.floorY - HALL.ceil);
  g.fillStyle = 'rgba(255,214,120,0.10)';
  for (let x = BACKROOM.right + 30; x < HALL.right; x += 46) for (let y = HALL.ceil + 26; y < HALL.floorY - 30; y += 46) {
    g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 8, y); g.lineTo(x, y + 8); g.lineTo(x - 8, y); g.fill();
  }
  // wainscot
  g.fillStyle = '#3e2a55'; g.fillRect(BACKROOM.right + 10, HALL.floorY - 70, HALL.right - BACKROOM.right - 10, 70);
  g.fillStyle = '#ffb347'; g.fillRect(BACKROOM.right + 10, HALL.floorY - 72, HALL.right - BACKROOM.right - 10, 4);
  // ceiling lamps + cones of light
  for (let i = 0; i < 7; i++) {
    const x = slotX(i);
    const cone = g.createLinearGradient(0, HALL.ceil, 0, HALL.floorY);
    cone.addColorStop(0, 'rgba(255,236,170,0.30)'); cone.addColorStop(1, 'rgba(255,236,170,0.02)');
    g.fillStyle = cone; g.beginPath(); g.moveTo(x - 12, HALL.ceil + 10); g.lineTo(x + 12, HALL.ceil + 10); g.lineTo(x + 60, HALL.floorY); g.lineTo(x - 60, HALL.floorY); g.fill();
    g.fillStyle = INK; g.fillRect(x - 1, HALL.ceil, 2, 8);
    g.beginPath(); g.moveTo(x - 14, HALL.ceil + 16); g.lineTo(x + 14, HALL.ceil + 16); g.lineTo(x + 8, HALL.ceil + 8); g.lineTo(x - 8, HALL.ceil + 8); g.fillStyle = '#ffb347'; g.fill();
  }
  // ceiling beam + neon tube along it
  g.fillStyle = '#21182f'; g.fillRect(HALL.left, HALL.top, HALL.right - HALL.left, HALL.ceil - HALL.top);
  g.save(); g.shadowColor = '#3fd6e6'; g.shadowBlur = 12; g.fillStyle = '#9cf3fb'; g.fillRect(BACKROOM.right + 20, HALL.ceil - 6, HALL.right - BACKROOM.right - 40, 3); g.restore();
  // carpet: teal with a scatter of stars, darker toward the front
  const carpet = g.createLinearGradient(0, HALL.floorY, 0, HALL.bottom);
  carpet.addColorStop(0, '#1f7f7a'); carpet.addColorStop(1, '#145a5c');
  g.fillStyle = carpet; g.fillRect(HALL.left, HALL.floorY, HALL.right - HALL.left, HALL.bottom - HALL.floorY);
  g.fillStyle = 'rgba(255,216,74,0.38)';
  for (let k = 0; k < 85; k++) { const x = HALL.left + ((k * 131) % (HALL.right - HALL.left)); const y = HALL.floorY + 8 + ((k * 41) % (HALL.bottom - HALL.floorY - 14)); g.fillRect(x, y, 3, 3); }
  g.fillStyle = '#ff8a3d'; g.fillRect(HALL.left, HALL.floorY, HALL.right - HALL.left, 3);
  // street door + facade sign
  g.fillStyle = '#21182f'; g.fillRect(HALL.right - 8, HALL.top, 14, HALL.floorY - HALL.top - 150);
  g.fillStyle = 'rgba(255,240,200,0.20)'; g.fillRect(HALL.right - 8, HALL.floorY - 150, 14, 150);
}

function drawBackroom(g, S, time) {
  const x0 = HALL.left, x1 = BACKROOM.right;
  // loft
  g.fillStyle = '#34506b'; g.fillRect(x0, HALL.ceil, x1 - x0, BACKROOM.loftFloor - HALL.ceil);
  g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = HALL.ceil + 12; y < BACKROOM.loftFloor; y += 18) g.fillRect(x0, y, x1 - x0, 2);
  // workshop
  g.fillStyle = '#4a3c35'; g.fillRect(x0, BACKROOM.loftFloor + 12, x1 - x0, HALL.floorY - BACKROOM.loftFloor - 12);
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let x = x0 + 20; x < x1; x += 40) g.fillRect(x, BACKROOM.loftFloor + 12, 3, HALL.floorY - BACKROOM.loftFloor - 12);
  // slab + partition wall with doorway
  g.fillStyle = '#21182f'; g.fillRect(x0, BACKROOM.loftFloor, x1 - x0 + 10, 12);
  g.fillRect(x1, HALL.ceil, 12, HALL.floorY - HALL.ceil - 112);
  g.fillStyle = '#ffb347'; g.fillRect(x1, HALL.floorY - 114, 12, 4);
  // room labels
  tag(g, x0 + 54, HALL.ceil + 16, 'DEV LOFT', '#3fd6e6', INK);
  tag(g, x0 + 58, BACKROOM.loftFloor + 30, 'WORKSHOP', '#ffb347', INK);

  // --- loft: desks, monitors, whiteboard, devs ---
  // a window onto the street sky, plus a pinned genre chart
  const [skyA, skyB] = sky(S.t);
  const wg = g.createLinearGradient(0, HALL.ceil + 36, 0, HALL.ceil + 110);
  wg.addColorStop(0, skyA); wg.addColorStop(1, skyB);
  g.fillStyle = wg; g.fillRect(x0 + 24, HALL.ceil + 36, 100, 72);
  g.fillStyle = 'rgba(40,30,70,0.45)'; g.fillRect(x0 + 30, HALL.ceil + 78, 22, 30); g.fillRect(x0 + 90, HALL.ceil + 64, 26, 44);
  g.lineWidth = 4; g.strokeStyle = '#21182f'; g.strokeRect(x0 + 24, HALL.ceil + 36, 100, 72);
  g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + 74, HALL.ceil + 36); g.lineTo(x0 + 74, HALL.ceil + 108); g.moveTo(x0 + 24, HALL.ceil + 72); g.lineTo(x0 + 124, HALL.ceil + 72); g.stroke();
  g.fillStyle = '#8a5a3c'; g.fillRect(x0 + 18, HALL.ceil + 108, 112, 6);
  const p = S.project;
  const devs = S.staff.dev;
  const gen = p ? GENRES[p.genre] : null;
  // whiteboard with the current brief
  rr(g, x0 + 150, HALL.ceil + 30, 150, 78, 4); g.fillStyle = '#f2f0e8'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  if (p) {
    g.fillText(`"${p.title}"`, x0 + 158, HALL.ceil + 36);
    g.font = '10px sans-serif'; g.fillText(`${gen.name} · ${DEV_TIERS[p.tier].name}`, x0 + 158, HALL.ceil + 52);
    g.fillStyle = '#d8d2c2'; g.fillRect(x0 + 158, HALL.ceil + 70, 134, 12);
    g.fillStyle = gen.color; g.fillRect(x0 + 158, HALL.ceil + 70, 134 * Math.min(1, p.done / p.days), 12);
    g.strokeRect(x0 + 158, HALL.ceil + 70, 134, 12);
    g.fillStyle = INK; g.font = 'bold 9px sans-serif'; g.fillText(`${Math.round(Math.min(1, p.done / p.days) * 100)}%  ·  ${Math.max(0, p.days - p.done).toFixed(1)} days left`, x0 + 158, HALL.ceil + 88);
  } else {
    g.fillText('NO GAME IN THE WORKS', x0 + 158, HALL.ceil + 40);
    g.font = '10px sans-serif'; g.fillText('Pick a genre + budget', x0 + 158, HALL.ceil + 58); g.fillText('in the Studio panel ↓', x0 + 158, HALL.ceil + 72);
  }
  // desks
  for (let k = 0; k < 2; k++) {
    const dx = x0 + 30 + k * 150, dy = BACKROOM.loftFloor - 42;
    g.fillStyle = '#8a5a3c'; g.fillRect(dx, dy, 110, 8); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(dx, dy, 110, 8);
    g.fillStyle = '#5c3b27'; g.fillRect(dx + 6, dy + 8, 6, 34); g.fillRect(dx + 98, dy + 8, 6, 34);
    rr(g, dx + 34, dy - 46, 54, 38, 3); g.fillStyle = '#1b1226'; g.fill(); g.stroke();
    const on = devs[k] && p;
    g.fillStyle = on ? hexA(gen.color, 0.9) : '#2c3a4a'; g.fillRect(dx + 38, dy - 42, 46, 30);
    if (on) { g.fillStyle = INK; for (let l = 0; l < 4; l++) g.fillRect(dx + 41, dy - 38 + l * 6, 10 + ((l * 17 + Math.floor(time * 3)) % 28), 2); }
    g.fillStyle = INK; g.fillRect(dx + 58, dy - 8, 6, 8);
    if (devs[k]) {
      const d = devs[k];
      drawPerson(g, { x: dx + 20, y: dy + 34, shirt: '#3a7bd5', skin: ['#d9a878', '#f3d3b0', '#a8714a'][k], hair: ['#1c1c28', '#c98b3a'][k], dir: 1, phase: 0, state: 'sit' }, time);
      g.fillStyle = '#ff4f7b'; g.fillRect(dx + 10, dy - 18 + 34 - 34, 20, 4); // headphones band
      g.fillStyle = '#f5f1e6'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center';
      g.fillText(d.name, dx + 20, dy - 60 + 2);
    } else {
      g.fillStyle = 'rgba(245,241,230,0.6)'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.fillText('empty desk', dx + 20, dy + 14);
    }
  }

  // --- workshop: board rack, pegboard, work lamp, CRT test rig, bench ---
  const ry = BACKROOM.loftFloor + 46;
  rr(g, x0 + 16, ry, 132, 102, 4); g.fillStyle = '#2b2230'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.fillStyle = '#f5f1e6'; g.font = 'bold 10px sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top';
  g.fillText(`BOARDS IN STOCK: ${S.boards.length}`, x0 + 22, ry + 6);
  S.boards.slice(0, 6).forEach((b, k) => {
    const bx = x0 + 24 + (k % 3) * 40, by = ry + 22 + Math.floor(k / 3) * 38;
    g.fillStyle = '#2f8f4e'; g.fillRect(bx, by, 34, 28); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(bx, by, 34, 28);
    g.fillStyle = GENRES[b.genre].color; g.fillRect(bx + 3, by + 3, 28, 7);
    g.fillStyle = '#111'; g.fillRect(bx + 6, by + 13, 9, 8); g.fillRect(bx + 19, by + 15, 9, 6);
    g.fillStyle = '#ffd84a'; for (let l = 0; l < 5; l++) g.fillRect(bx + 3 + l * 6, by + 25, 3, 3);
  });
  // pegboard with hanging tools on workshop wall
  const pbx = x0 + 168, pby = BACKROOM.loftFloor + 44;
  rr(g, pbx, pby, 138, 62, 3); g.fillStyle = '#6c5344'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.fillStyle = 'rgba(27,18,38,0.45)';
  for (let gx = 0; gx < 12; gx++) for (let gy = 0; gy < 4; gy++) g.fillRect(pbx + 9 + gx * 11, pby + 9 + gy * 14, 2, 2);
  // wrench, screwdriver, soldering iron silhouettes
  g.fillStyle = '#c9d2e3'; g.fillRect(pbx + 18, pby + 16, 6, 32); g.fillRect(pbx + 14, pby + 14, 14, 6);
  g.fillStyle = '#ff8a3d'; g.fillRect(pbx + 48, pby + 16, 7, 14); g.fillStyle = '#d8e0ef'; g.fillRect(pbx + 50, pby + 30, 3, 18);
  g.fillStyle = '#3fd6e6'; g.fillRect(pbx + 78, pby + 16, 8, 16); g.fillStyle = '#ffd84a'; g.fillRect(pbx + 81, pby + 32, 2, 16);
  g.fillStyle = '#ff4f7b'; g.fillRect(pbx + 106, pby + 20, 18, 22); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(pbx + 106, pby + 20, 18, 22);
  // overhead work lamp + warm light cone over bench
  const lampX = x0 + 238, lampY = BACKROOM.loftFloor + 12;
  const wCone = g.createLinearGradient(0, lampY + 12, 0, HALL.floorY - 48);
  wCone.addColorStop(0, 'rgba(255,226,122,0.30)'); wCone.addColorStop(1, 'rgba(255,226,122,0.02)');
  g.fillStyle = wCone; g.beginPath(); g.moveTo(lampX - 10, lampY + 16); g.lineTo(lampX + 10, lampY + 16); g.lineTo(lampX + 70, HALL.floorY - 48); g.lineTo(lampX - 70, HALL.floorY - 48); g.fill();
  g.fillStyle = INK; g.fillRect(lampX - 1, lampY, 2, 10);
  g.fillStyle = '#ffb347'; g.beginPath(); g.moveTo(lampX - 14, lampY + 16); g.lineTo(lampX + 14, lampY + 16); g.lineTo(lampX + 8, lampY + 8); g.lineTo(lampX - 8, lampY + 8); g.closePath(); g.fill(); g.stroke();
  // bench + CRT test rig
  g.fillStyle = '#8a5a3c'; g.fillRect(x0 + 166, HALL.floorY - 48, 146, 10); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x0 + 166, HALL.floorY - 48, 146, 10);
  g.fillStyle = '#5c3b27'; g.fillRect(x0 + 172, HALL.floorY - 38, 7, 38); g.fillRect(x0 + 298, HALL.floorY - 38, 7, 38);
  // CRT oscilloscope / test monitor on bench
  rr(g, x0 + 178, HALL.floorY - 82, 42, 34, 4); g.fillStyle = '#2d2538'; g.fill(); g.stroke();
  g.fillStyle = '#0d261e'; g.fillRect(x0 + 183, HALL.floorY - 77, 32, 22);
  g.strokeStyle = '#7df0c8'; g.lineWidth = 1.6; g.beginPath();
  for (let k = 0; k <= 14; k++) {
    const sx = x0 + 185 + k * 2, sy = HALL.floorY - 66 + Math.sin(time * 8 + k * 0.7) * 5;
    if (k === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
  }
  g.stroke();
  // toolbox + test board on bench
  g.fillStyle = '#c9d2e3'; g.fillRect(x0 + 230, HALL.floorY - 56, 26, 8); g.fillStyle = '#ff4f7b'; g.fillRect(x0 + 266, HALL.floorY - 62, 22, 14); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(x0 + 266, HALL.floorY - 62, 22, 14);
  // snack crates
  for (let k = 0; k < Math.min(4, Math.ceil(S.snacks / 15)); k++) { g.fillStyle = '#c2552f'; g.fillRect(x0 + 20 + k * 30, HALL.floorY - 24, 26, 24); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x0 + 20 + k * 30, HALL.floorY - 24, 26, 24); }
}

// The next sensible move, written on the ceiling beam so a new player always has one.
export function nextTip(S) {
  const empty = S.slots.findIndex((s) => !s.type);
  const stale = S.slots.findIndex((s) => s.board && s.board.novelty < 0.38);
  if (S.cash < 0) return ['bad', `IN THE RED: ${3 - S.redDays} closing times left before the bank takes the keys. Sell a machine or cut staff (C).`];
  if (S.slots.some((s) => s.rigged)) return ['bad', 'A cabinet is rigged: it eats quarters, players get angry, and the critic visits every Saturday.'];
  if (S.boards.length && empty >= 0 && S.cash >= BUILDINGS.cabinet.cost) return ['go', `${S.boards.length} game board${S.boards.length > 1 ? 's' : ''} ready: press 1, then click an empty slot to build a cabinet.`];
  if (!S.project && S.staff.dev.length) return ['go', `The loft is idle: pick a genre (next week HOT: ${GENRES[trendNext(S).hot].name}) and press G.`];
  if (S.slots.some((s) => s.broken) && !S.staff.tech.length) return ['bad', 'A machine is broken: hire a Technician (C) or pay a $90 call-out tonight.'];
  if (stale >= 0 && S.boards.length) return ['go', `Cobwebs on cabinet ${stale + 1}: click it and press W to swap in a fresh board.`];
  if (S.slots.some((s) => s.type === 'snack') && S.snacks < 10 && !S.staff.clerk.length) return ['bad', 'Snacks almost gone: press S to restock, or hire a Floor Clerk.'];
  if (!S.slots.some((s) => s.type === 'tokens') && empty >= 0) return ['go', 'Tip: a Token Booth (3) makes every visitor bring 35% more to spend.'];
  return ['go', `Tip: click a cabinet to tune its price. Next week ${GENRES[trendNext(S).hot].name} games are HOT.`];
}

function drawTip(g, S) {
  const [tone, text] = nextTip(S);
  g.save();
  g.font = 'bold 13px "Trebuchet MS", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
  const w = g.measureText(text).width + 70;
  const x = BACKROOM.right + 24;
  rr(g, x, HALL.top + 2, w, 18, 6); g.fillStyle = tone === 'bad' ? '#ff4f5e' : '#ffd84a'; g.fill();
  g.fillStyle = INK; g.fillText('NEXT ▸', x + 8, HALL.top + 11.5);
  g.font = '600 13px "Trebuchet MS", sans-serif'; g.fillText(text, x + 60, HALL.top + 11.5);
  g.restore();
}

// A numbered warning card over the first rigged cabinet: what it earns, how hot suspicion is,
// and when the critic comes, so the gamble reads at a glance.
function drawRigCallout(g, S) {
  const i = S.slots.findIndex((s) => s.rigged);
  if (i < 0) return;
  const susp = Math.round(S.suspicion || 0);
  const days = (5 - (S.day % 7) + 7) % 7;
  const when = S.critic ? 'CRITIC ON THE FLOOR NOW' : days === 0 ? 'CRITIC VISITS TODAY' : `CRITIC IN ${days} DAY${days > 1 ? 'S' : ''}`;
  const risk = susp >= 45 ? '1★ REVIEW LIKELY' : susp >= 25 ? '2★ RISK' : 'LOW RISK';
  const x = Math.max(HALL.left + 340, slotX(i) - 40), y = HALL.ceil + 168, w = 196, h = 46;
  g.save();
  rr(g, x, y, w, h, 7); g.fillStyle = '#2a0f18'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#ff4f5e'; g.stroke();
  g.beginPath(); g.moveTo(slotX(i) - 6, y + h); g.lineTo(slotX(i), y + h + 10); g.lineTo(slotX(i) + 6, y + h); g.fillStyle = '#ff4f5e'; g.fill();
  g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillStyle = '#ff8a95'; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.fillText(`RIGGED: 2x QUARTERS · SUSPICION ${susp}%`, x + 8, y + 14);
  g.fillStyle = '#ffe27a'; g.fillText(`${when} → ${risk}`, x + 8, y + 32);
  g.restore();
}

function drawSlots(g, S, time) {
  const floor = HALL.floorY + 4;
  S.slots.forEach((s, i) => {
    const cx = slotX(i);
    const sel = S.selected?.kind === 'slot' && S.selected.i === i;
    if (sel) { g.save(); g.fillStyle = 'rgba(255,216,74,0.18)'; g.fillRect(cx - 52, HALL.ceil + 20, 104, floor - HALL.ceil - 16); g.restore(); }
    if (!s.type) drawEmptySlot(g, cx, floor, i, !!S.buildType || sel, S.buildType ? `$${BUILDINGS[S.buildType].cost}` : 'click to build');
    else if (s.type === 'cabinet') drawCabinet(g, cx, floor, s, time);
    else if (s.type === 'claw') drawClaw(g, cx, floor, s, time);
    else if (s.type === 'tokens') drawTokenBooth(g, cx, floor, s, time);
    else if (s.type === 'snack') drawSnackBar(g, cx, floor, s, time, S.snacks);
    else if (s.type === 'jukebox') drawJukebox(g, cx, floor, s, time);
    else if (s.type === 'pinball') drawPinball(g, cx, floor, s, time);
    else if (s.type === 'hockey') drawAirHockey(g, cx, floor, s, time);
    else if (s.type === 'photo') drawPhotoBooth(g, cx, floor, s, time);
    if (s.type) drawLevel(g, cx, floor - 186, s.level);
    // slot number plate on the floor
    g.fillStyle = sel ? '#ffd84a' : 'rgba(10,30,30,0.55)'; rr(g, cx - 13, floor + 4, 26, 13, 4); g.fill();
    g.fillStyle = sel ? INK : '#bfeee4'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), cx, floor + 11);
  });
  drawSynergies(g, S, time);
  drawRigCallout(g, S);
}

function drawSynergies(g, S, time) {
  const pairs = synergyPairs(S);
  if (!pairs.length) return;
  const baseY = HALL.floorY - 178;
  g.save();
  for (const pair of pairs) {
    const x1 = slotX(pair.left) + 18, x2 = slotX(pair.right) - 18, mx = (x1 + x2) / 2;
    const pulse = 0.72 + 0.28 * Math.sin(time * 4 + pair.left);
    g.strokeStyle = pair.color;
    g.shadowColor = pair.color; g.shadowBlur = 10 * pulse;
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(x1, baseY + 12); g.quadraticCurveTo(mx, baseY - 22, x2, baseY + 12); g.stroke();
    g.shadowBlur = 0;
    const pct = `+${Math.round(pair.bonus * 100)}%`;
    g.font = '900 10px "Trebuchet MS", sans-serif';
    const w = g.measureText(pct).width + 10;
    rr(g, mx - w / 2, baseY - 16, w, 16, 5);
    g.fillStyle = INK; g.fill(); g.lineWidth = 1.8; g.strokeStyle = pair.color; g.stroke();
    g.fillStyle = pair.color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(pct, mx, baseY - 7.5);
  }
  g.restore();
}

function drawStaffOnFloor(g, S, time) {
  for (const t of S.staff.tech) {
    if (t.state === 'home') {
      drawPerson(g, { x: HALL.left + 236 + S.staff.tech.indexOf(t) * 40, y: HALL.floorY + 2, shirt: '#2f6fb0', skin: '#d9a878', hair: '#1c1c28', dir: -1, phase: 0, state: 'idle' }, time, { cap: '#ffb347', tool: true, pants: '#24456b' });
    } else {
      drawPerson(g, { x: t.x, y: HALL.floorY + 30, shirt: '#2f6fb0', skin: '#d9a878', hair: '#1c1c28', dir: 1, phase: t.phase, state: t.state === 'fix' ? 'idle' : 'go', thought: t.state === 'fix' ? 'Fixing…' : null, thoughtT: 1 }, time, { cap: '#ffb347', tool: true, pants: '#24456b' });
    }
  }
  const bar = S.slots.findIndex((s) => s.type === 'snack');
  for (const c of S.staff.clerk) {
    const x = bar >= 0 ? slotX(bar) - 30 : HALL.left + 120;
    drawPerson(g, { x, y: bar >= 0 ? HALL.floorY - 2 : HALL.floorY + 2, shirt: '#ff4f7b', skin: '#f3d3b0', hair: '#8a2c2c', dir: 1, phase: 0, state: 'idle' }, time, { cap: '#f5f1e6' });
  }
}

function neon(g, text, x, y, size, color) {
  g.save();
  g.font = `900 ${size}px "Trebuchet MS", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 18; g.lineWidth = 3; g.strokeStyle = color; g.strokeText(text, x, y);
  g.shadowBlur = 6; g.fillStyle = '#fff6e8'; g.fillText(text, x, y);
  g.restore();
}

// Pixel Palace, the rival across the street: pink facade, its own neon, a line at its door.
function drawRival(g, S, time) {
  const x = HALL.right + 56, top = 130, foot = HALL.floorY + 28;
  g.fillStyle = '#5b2350'; g.fillRect(x, top, 1280 - x, foot - top);
  g.fillStyle = '#ff4f7b'; g.fillRect(x, top, 1280 - x, 8);
  g.save(); g.font = '900 17px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ff4f7b'; g.shadowBlur = 12; g.fillStyle = '#ffd1e3';
  [...'PIXEL'].forEach((ch, k) => g.fillText(ch, x + 30, top + 28 + k * 22));
  g.restore();
  g.fillStyle = 'rgba(255,230,150,0.75)'; g.fillRect(x + 8, foot - 92, 44, 64);
  g.fillStyle = INK; g.fillRect(x + 8, foot - 30, 44, 2);
  const steal = rivalSteal(S, trendNow(S).hot);
  const line = steal > 0.1 ? 3 : 1;
  for (let k = 0; k < line; k++) drawPerson(g, { x: x + 14 + k * 12, y: foot - 2, shirt: ['#ff9f43', '#6c8cff', '#9ad15a'][k], skin: '#d9a878', hair: '#2b1d14', dir: -1, phase: time * 3 + k, state: 'idle', kid: true }, time);
  tag(g, x + 30, top - 12, steal > 0.1 ? `RIVAL -${Math.round(steal * 100)}%` : 'RIVAL', steal > 0.1 ? '#ff4f5e' : '#d8d2e8', steal > 0.1 ? '#fff' : INK);
}

// Back-wall signage: the hall's neon name, this week's hot genre, and the last review pinned up.
function drawWallSigns(g, S, time) {
  rr(g, 560, 102, 400, 62, 12); g.fillStyle = '#1b1226'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffb347'; g.stroke();
  neon(g, 'QUARTERFORGE', 760, 125, 34, '#ff4f7b');
  g.fillStyle = '#9cf3fb'; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.fillText('★  ARCADE  ·  GAMES MADE IN-HOUSE  ★', 760, 153);
  // mid-wall Arcade Rank / Suspicion plaque
  const rank = S.rep >= 4.5 ? 'LEGENDARY HALL' : S.rep >= 3.8 ? 'HOTSPOT ARCADE' : S.rep >= 2.8 ? 'NEIGHBORHOOD HIT' : 'DUSTY BACKROOM';
  const susp = Math.round(S.suspicion || 0);
  rr(g, 588, 174, 344, 30, 7); g.fillStyle = susp >= 35 ? '#3a1322' : '#241936'; g.fill();
  g.lineWidth = 2; g.strokeStyle = susp >= 35 ? '#ff4f5e' : '#3fd6e6'; g.stroke();
  g.fillStyle = '#f5efdc'; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(susp > 0 ? `${rank}  ·  ⚠ SUSPICION ${susp}%` : `${rank}  ·  SYNERGIES: ${synergyPairs(S).length} ACTIVE`, 760, 189);
  // this week's town event and next week's forecast
  const ev = S.event, en = eventNext(S);
  if (ev || en) {
    rr(g, 588, 212, 344, 28, 7); g.fillStyle = ev ? '#ffd84a' : '#241936'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    g.fillStyle = ev ? INK : '#b9a9cf'; g.font = 'bold 11px "Trebuchet MS", sans-serif';
    g.fillText(ev ? `THIS WEEK: ${ev.name.toUpperCase()} · ${ev.blurb}` : `NEXT WEEK: ${en.name.toUpperCase()} · ${en.blurb}`, 760, 226.5, 334);
  }
  const t = trendNow(S), nx = trendNext(S);
  const hot = GENRES[t.hot];
  rr(g, 990, 112, 150, 96, 8); g.fillStyle = '#1b1226'; g.fill(); g.lineWidth = 3; g.strokeStyle = hot.color; g.stroke();
  g.fillStyle = '#f5efdc'; g.font = 'bold 11px sans-serif'; g.fillText('HOT THIS WEEK', 1065, 128);
  neon(g, hot.name.toUpperCase(), 1065, 156, 26, hot.color);
  g.fillStyle = '#b9a9cf'; g.font = 'bold 10px sans-serif';
  g.fillText(`out: ${GENRES[t.cold].name} · next: ${GENRES[nx.hot].name}`, 1065, 188);
  const r = S.reviews[0];
  g.save(); g.translate(436, 150); g.rotate(-0.05);
  g.fillStyle = '#f2ecd8'; g.fillRect(-62, -34, 124, 84); g.lineWidth = 2; g.strokeStyle = '#1b1226'; g.strokeRect(-62, -34, 124, 84);
  g.fillStyle = '#ff4f7b'; g.beginPath(); g.arc(0, -34, 5, 0, 7); g.fill();
  g.fillStyle = '#1b1226'; g.font = 'bold 12px Georgia, serif'; g.textAlign = 'center'; g.fillText('COIN COURIER', 0, -20);
  g.fillRect(-52, -13, 104, 1.5);
  if (r) {
    g.fillStyle = r.stars <= 2 ? '#c0283c' : '#b07a00'; g.font = 'bold 15px sans-serif'; g.fillText('★'.repeat(r.stars) + '☆'.repeat(5 - r.stars), 0, 2);
    g.fillStyle = '#1b1226'; g.font = 'bold 9px Georgia, serif';
    const words = r.headline.split(' '); let line = '', yy = 20;
    for (const w of words) { if (g.measureText(line + w).width > 104) { g.fillText(line.trim(), 0, yy); line = ''; yy += 11; } line += w + ' '; }
    g.fillText(line.trim(), 0, yy);
  } else { g.font = 'italic 10px Georgia, serif'; g.fillText('Saturday: our critic', 0, 4); g.fillText('visits the hall.', 0, 18); }
  g.restore();
}

export function drawScene(g, S, time) {
  g.clearRect(0, 0, 1280, 800);
  drawStreet(g, S, time);
  drawShell(g, S, time);
  drawWallSigns(g, S, time);
  drawTip(g, S);
  drawBackroom(g, S, time);
  drawSlots(g, S, time);
  drawStaffOnFloor(g, S, time);
  // people sorted by depth; players stand at their machine, back to us
  const people = [...S.people].sort((a, b) => a.y - b.y);
  // deduplicated speech bubbles: max 1 per identical text, min 85px gap, max 4 total
  const weight = (t) => (/RIGGED/.test(t) ? 10 : /Got plush|Great game|Fries/.test(t) ? 6 : /Pricey|Sold out|Broken|died/.test(t) ? 4 : 1);
  const candidates = S.people
    .filter((p) => p.thought && p.thoughtT > 0)
    .sort((a, b) => weight(b.thought) - weight(a.thought) || b.thoughtT - a.thoughtT);
  const talkers = new Set();
  const usedText = new Set();
  const usedX = [];
  for (const p of candidates) {
    if (talkers.size >= 4) break;
    if (usedText.has(p.thought)) continue;
    const px = p.x + (['in', 'go', 'out', 'booth-go', 'snack-go'].includes(p.state) ? (p.jx || 0) : 0);
    if (usedX.some((ux) => Math.abs(ux - px) < 85)) continue;
    talkers.add(p.id); usedText.add(p.thought); usedX.push(px);
  }
  for (const raw of people) {
    const p = talkers.has(raw.id) ? raw : { ...raw, thought: null };
    if (['in', 'go', 'out', 'booth-go', 'snack-go'].includes(p.state)) p.x += p.jx || 0;
    if (p.state === 'play') drawPerson(g, { ...p, y: HALL.floorY + 18 }, time, { back: true });
    else if (p.state === 'snack' || p.state === 'booth') drawPerson(g, { ...p, y: HALL.floorY + 16 }, time, { back: true });
    else if (p.state === 'queue') drawPerson(g, { ...p, y: HALL.floorY + 28 }, time);
    else drawPerson(g, p, time);
  }
  if (S.critic) {
    const c = S.critic;
    drawPerson(g, { ...c, shirt: '#c9a46a', skin: '#f3d3b0', hair: '#5a3a1e', dir: c.state === 'out' ? 1 : -1, y: c.state === 'judge' ? HALL.floorY + 22 : c.y, state: c.state === 'judge' ? 'idle' : 'go' }, time, { hat: '#3a2e22', badge: true, pad: true, lens: c.state !== 'out', coat: '#c9a46a', pants: '#3a2e22', scale: 1.22 });
    if (!c.thought) bubble(g, c.x, (c.state === 'judge' ? HALL.floorY + 22 : c.y) - 74, c.state === 'judge' ? 'Taking notes…' : 'CRITIC');
  }
  // money in flight and floating labels
  for (const f of S.fx) {
    if (f.kind === 'coin') drawCoin(g, f.x, f.y, 10);
    else {
      g.save(); g.globalAlpha = Math.min(1, f.life * 1.5);
      g.font = '900 18px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 4.5; g.strokeStyle = INK; g.strokeText(f.text, f.x, f.y); g.fillStyle = f.color; g.fillText(f.text, f.x, f.y);
      g.restore();
    }
  }
}
