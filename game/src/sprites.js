// Hand-drawn canvas sprites: the four floor buildings, people (visitors, staff, the critic),
// speech bubbles and coins. Each building has its own silhouette so the floor reads when shrunk.

import { GENRES } from './config.js';

const INK = '#1b1226';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export { rr };

function box(g, x, y, w, h, fill, r = 4) {
  rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
}

// --- the game screen inside a cabinet, one look per genre ---
function screen(g, x, y, w, h, genre, time, on) {
  g.save();
  rr(g, x, y, w, h, 3); g.fillStyle = on ? '#0b0f1e' : '#16161c'; g.fill(); g.clip();
  if (on) {
    const c = GENRES[genre].color;
    g.fillStyle = c; g.strokeStyle = c;
    const t = time;
    if (genre === 'racer') {
      g.fillStyle = '#2a2f45'; g.beginPath(); g.moveTo(x + w * 0.4, y); g.lineTo(x + w * 0.6, y); g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fill();
      g.fillStyle = '#f5f1e6';
      for (let k = 0; k < 4; k++) { const yy = y + ((k * h / 4 + t * 40) % h); g.fillRect(x + w / 2 - 1.5, yy, 3, 5); }
      g.fillStyle = c; g.fillRect(x + w / 2 - 7 + Math.sin(t * 2) * 6, y + h - 12, 14, 8);
    } else if (genre === 'shooter') {
      g.fillStyle = '#f5f1e6';
      for (let k = 0; k < 7; k++) g.fillRect(x + ((k * 37) % w), y + ((k * 23 + t * 30) % h), 2, 2);
      g.fillStyle = c; g.beginPath(); const sx = x + w / 2 + Math.sin(t * 1.7) * w * 0.3; g.moveTo(sx, y + h - 14); g.lineTo(sx - 6, y + h - 4); g.lineTo(sx + 6, y + h - 4); g.fill();
      g.fillRect(sx - 1, y + h - 14 - ((t * 60) % (h - 14)), 2, 5);
      g.fillStyle = '#ffe27a'; g.fillRect(x + w * 0.2 + Math.sin(t) * 5, y + 6, 8, 5); g.fillRect(x + w * 0.6 - Math.sin(t) * 5, y + 9, 8, 5);
    } else if (genre === 'puzzle') {
      const cols = ['#3fd6e6', '#ffd84a', '#ff4f7b', '#a77bff'];
      const s = Math.max(5, Math.floor(w / 7));
      for (let cx = 0; cx < 6; cx++) for (let cy = 0; cy < 3; cy++) { g.fillStyle = cols[(cx * 3 + cy * 5) % 4]; g.fillRect(x + 2 + cx * s, y + h - (cy + 1) * s - 1, s - 1, s - 1); }
      g.fillStyle = cols[Math.floor(t) % 4]; g.fillRect(x + 2 + s * 2, y + ((t * 20) % (h - 3 * s)), s * 2 - 1, s - 1);
    } else if (genre === 'fighter') {
      g.fillStyle = '#3a2350'; g.fillRect(x, y + h - 7, w, 7);
      const k = Math.sin(t * 4) * 3;
      g.fillStyle = c; g.fillRect(x + w * 0.25 + k, y + h - 22, 8, 15);
      g.fillStyle = '#ffd84a'; g.fillRect(x + w * 0.62 - k, y + h - 22, 8, 15);
      g.fillStyle = '#7df0c8'; g.fillRect(x + 3, y + 3, w * 0.35, 3); g.fillStyle = '#ff5d5d'; g.fillRect(x + w * 0.6, y + 3, w * 0.35, 3);
    } else {
      for (let k = 0; k < 6; k++) { const hh = (Math.sin(t * 5 + k) * 0.5 + 0.5) * (h - 8) + 4; g.fillStyle = k % 2 ? c : '#ff4f7b'; g.fillRect(x + 3 + k * (w - 6) / 6, y + h - hh, (w - 6) / 6 - 2, hh); }
    }
  } else {
    g.fillStyle = '#2b2b35'; g.fillRect(x + 4, y + h / 2 - 1, w - 8, 2);
  }
  // glass shine
  g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.45, y); g.lineTo(x, y + h * 0.7); g.fill();
  g.restore();
}

function cobweb(g, x, y, s) {
  g.save(); g.strokeStyle = 'rgba(235,235,245,0.85)'; g.lineWidth = 1.2;
  for (let a = 0; a <= 4; a++) { const ang = (a / 4) * Math.PI / 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ang) * s, y + Math.sin(ang) * s); g.stroke(); }
  for (let r = 0.35; r <= 1; r += 0.32) { g.beginPath(); g.arc(x, y, s * r, 0, Math.PI / 2); g.stroke(); }
  g.restore();
}

export function drawCabinet(g, cx, floor, slot, time) {
  const b = slot.board, gen = GENRES[b.genre];
  const w = 70, h = 172, x = cx - w / 2, y = floor - h;
  // glow on the floor
  const glow = g.createRadialGradient(cx, floor, 4, cx, floor, 70);
  glow.addColorStop(0, slot.rigged ? 'rgba(255,60,60,0.55)' : hexA(gen.color, 0.42)); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.fillRect(cx - 80, floor - 40, 160, 60);
  if (slot.rigged) { g.save(); g.shadowColor = '#ff3b3b'; g.shadowBlur = 22; }
  // body: side panel then front
  box(g, x, y + 10, w, h - 10, gen.dark, 5);
  if (slot.rigged) g.restore();
  g.fillStyle = shade(gen.dark, 0.25); g.fillRect(x + 4, y + 14, 8, h - 18);
  // marquee
  box(g, x - 3, y, w + 6, 26, gen.color, 5);
  g.fillStyle = INK; g.font = 'bold 10px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(fit(b.title.toUpperCase(), 11), cx, y + 13);
  const upgStars = (slot.upgraded ? 1 : 0) + (slot.coop ? 1 : 0);
  if (upgStars > 0) {
    g.save();
    g.font = 'bold 11px sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    g.lineWidth = 2.5; g.strokeStyle = INK;
    const st = '★'.repeat(upgStars);
    g.strokeText(st, x + w + 1, y + 3); g.fillStyle = '#ffd84a'; g.fillText(st, x + w + 1, y + 3);
    g.restore();
  }
  // screen bezel + screen
  box(g, x + 6, y + 32, w - 12, 58, '#2a2236', 4);
  screen(g, x + 11, y + 37, w - 22, 48, b.genre, time + cx * 0.01, !slot.broken);
  // control deck
  g.fillStyle = shade(gen.color, -0.15); g.beginPath(); g.moveTo(x - 2, y + 100); g.lineTo(x + w + 2, y + 100); g.lineTo(x + w + 6, y + 116); g.lineTo(x - 6, y + 116); g.closePath(); g.fill();
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.fillRect(x + 14, y + 101, 3, -8); g.beginPath(); g.arc(x + 15.5, y + 93, 4, 0, 7); g.fillStyle = '#ff4f7b'; g.fill(); g.stroke();
  if (slot.coop) {
    // 2nd joystick on right side of deck + 2P badge
    g.fillStyle = INK; g.fillRect(x + w - 17, y + 101, 3, -8); g.beginPath(); g.arc(x + w - 15.5, y + 93, 4, 0, 7); g.fillStyle = '#3fd6e6'; g.fill(); g.stroke();
    g.fillStyle = '#3fd6e6'; g.fillRect(x + w - 20, y + 128, 16, 11); g.lineWidth = 1.5; g.strokeStyle = INK; g.strokeRect(x + w - 20, y + 128, 16, 11);
    g.fillStyle = INK; g.font = 'bold 8px sans-serif'; g.textAlign = 'center'; g.fillText('2P', x + w - 12, y + 134);
  }
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 30 + k * 9, y + 107, 3.2, 0, 7); g.fillStyle = ['#ffd84a', '#3fd6e6', '#b8ef4f'][k]; g.fill(); g.lineWidth = 1.5; g.stroke(); }
  // coin door
  box(g, x + 22, y + 128, 26, 30, '#3a3046', 3);
  g.fillStyle = slot.rigged ? '#ff3b3b' : '#ffd84a'; g.fillRect(x + 31, y + 134, 8, 3);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 9px sans-serif'; g.fillText(`$${slot.price.toFixed(2)}`, cx, y + 148);
  genreKit(g, b.genre, cx, x, y, w, floor, time);
  if (slot.upgraded) { // deluxe seat + speaker
    box(g, x - 16, floor - 34, 14, 34, '#55407a', 3); box(g, x + w + 2, y + 34, 10, 22, '#2a2236', 2);
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(x + w + 7, y + 45, 3, 0, 7); g.fill();
  }
  if (b.novelty < 0.38) { cobweb(g, x - 2, y + 26, 26); g.fillStyle = 'rgba(120,120,130,0.28)'; g.fillRect(x, y + 26, w, h - 26); }
  if (slot.rigged) {
    // tampered coin door hanging open, loose wires and a magnet on the coin chute
    g.save();
    g.fillStyle = '#1b1226'; g.fillRect(x + 22, y + 128, 26, 30);
    g.fillStyle = '#5a5066'; g.beginPath(); g.moveTo(x + 22, y + 128); g.lineTo(x + 8, y + 134); g.lineTo(x + 8, y + 164); g.lineTo(x + 22, y + 158); g.closePath(); g.fill();
    g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
    const wires = ['#ff4f5e', '#ffd84a', '#3fd6e6'];
    wires.forEach((c, k) => { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 28 + k * 6, y + 140); g.quadraticCurveTo(x + 20 + k * 10, y + 168 + k * 3, x + 30 + k * 9, floor - 2); g.stroke(); });
    g.fillStyle = '#ff3b3b'; g.fillRect(x + 30, y + 132, 12, 8); g.fillStyle = '#c9d2e3'; g.fillRect(x + 30, y + 132, 3, 8); g.fillRect(x + 39, y + 132, 3, 8);
    g.restore();
    sparksOnly(g, x + 34, y + 140, time);
    tag(g, cx, y - 14, 'RIGGED', '#ff3b3b', '#fff');
  }
  if (slot.broken) sparks(g, cx, y + 60, time);
}

// Each genre's cabinet gets its own hardware, so the floor reads by silhouette alone.
function genreKit(g, genre, cx, x, y, w, floor, time) {
  const c = GENRES[genre].color;
  g.save(); g.lineWidth = 2.5; g.strokeStyle = INK;
  if (genre === 'racer') {
    // steering wheel on the deck and a bucket seat beside the cabinet
    g.beginPath(); g.arc(cx, y + 98, 11, 0, 7); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, y + 98, 11, 0, 7); g.strokeStyle = '#d8d2c2'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = INK; g.lineWidth = 2.5;
    box(g, x - 30, floor - 46, 24, 46, '#2a2236', 6); box(g, x - 34, floor - 62, 12, 30, c, 4);
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#f5f1e6' : INK; g.fillRect(x + w - 8, y + 30 + k * 8, 6, 8); }
  } else if (genre === 'shooter') {
    // two light guns on coiled cords
    for (const side of [-1, 1]) {
      const gx = cx + side * (w / 2 + 6), gy = y + 112;
      g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + side * 22, y + 104);
      for (let k = 1; k <= 5; k++) g.lineTo(cx + side * (22 + k * 2.5), y + 104 + k * 2 + (k % 2 ? 3 : -3));
      g.stroke(); g.lineWidth = 2.5;
      g.fillStyle = side < 0 ? '#ff4f7b' : '#3fd6e6';
      g.beginPath(); g.moveTo(gx - 9 * side, gy); g.lineTo(gx + 9 * side, gy); g.lineTo(gx + 9 * side, gy + 7); g.lineTo(gx, gy + 7); g.lineTo(gx - 2 * side, gy + 16); g.lineTo(gx - 8 * side, gy + 16); g.closePath(); g.fill(); g.stroke();
    }
  } else if (genre === 'puzzle') {
    // tall light tower of falling-block bulbs above the marquee
    box(g, cx - 12, y - 46, 24, 46, '#2a2236', 4);
    const cols = ['#3fd6e6', '#ffd84a', '#ff4f7b', '#a77bff'];
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(cx, y - 38 + k * 10, 4, 0, 7); g.fillStyle = cols[(k + Math.floor(time * 2)) % 4]; g.fill(); g.lineWidth = 1.5; g.stroke(); }
  } else if (genre === 'fighter') {
    // wide two-player deck with spiky side art
    box(g, x - 14, y + 98, w + 28, 16, shade(c, -0.25), 4);
    for (const px of [x - 2, x + w - 22]) { g.fillStyle = INK; g.fillRect(px + 6, y + 90, 3, 9); g.beginPath(); g.arc(px + 7.5, y + 90, 4, 0, 7); g.fillStyle = '#ffd84a'; g.fill(); g.stroke(); }
    g.fillStyle = '#ffd84a';
    for (const sx of [x - 4, x + w + 4]) { g.beginPath(); g.moveTo(sx, y + 40); g.lineTo(sx + (sx < cx ? -10 : 10), y + 52); g.lineTo(sx, y + 60); g.lineTo(sx + (sx < cx ? -8 : 8), y + 72); g.lineTo(sx, y + 80); g.fill(); g.stroke(); }
  } else if (genre === 'rhythm') {
    // dance pad on the floor and speaker horns on top
    g.fillStyle = '#2a2236'; g.beginPath(); g.moveTo(x - 10, floor); g.lineTo(x + w + 10, floor); g.lineTo(x + w + 22, floor + 16); g.lineTo(x - 22, floor + 16); g.closePath(); g.fill(); g.stroke();
    const arrows = ['#ff4f7b', '#3fd6e6', '#b8ef4f', '#ffd84a'];
    for (let k = 0; k < 4; k++) { g.fillStyle = (Math.floor(time * 4) % 4) === k ? '#ffffff' : arrows[k]; g.fillRect(x - 8 + k * ((w + 16) / 4) + 3, floor + 3, (w + 16) / 4 - 6, 10); }
    for (const sx of [x + 4, x + w - 18]) box(g, sx, y - 20, 14, 18, '#2a2236', 3);
    g.fillStyle = c; g.beginPath(); g.arc(x + 11, y - 11, 4, 0, 7); g.arc(x + w - 11, y - 11, 4, 0, 7); g.fill();
  }
  g.restore();
}

export function drawClaw(g, cx, floor, slot, time) {
  const w = 84, h = 176, x = cx - w / 2, y = floor - h;
  box(g, x, y + 120, w, h - 120, '#e04f8c', 5);
  box(g, x - 2, y, w + 4, 22, '#ffd84a', 6);
  g.fillStyle = INK; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CLAW', cx, y + 11);
  // glass case
  rr(g, x + 3, y + 22, w - 6, 98, 2); g.fillStyle = 'rgba(160,230,255,0.25)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  const plush = ['#ffb3c7', '#b8ef4f', '#3fd6e6', '#ffd84a', '#a77bff', '#ff8a3d'];
  for (let k = 0; k < 9; k++) {
    const px = x + 14 + (k % 5) * 14 + (k > 4 ? 7 : 0), py = y + 108 - (k > 4 ? 12 : 0);
    g.beginPath(); g.arc(px, py, 7, 0, 7); g.fillStyle = plush[k % 6]; g.fill(); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = INK; g.fillRect(px - 3, py - 2, 1.5, 1.5); g.fillRect(px + 2, py - 2, 1.5, 1.5);
  }
  const clx = cx + Math.sin(time * 0.9 + cx) * 22, cly = y + 46 + Math.sin(time * 1.3) * 10;
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(clx, y + 22); g.lineTo(clx, cly); g.stroke();
  g.lineWidth = 2.5; g.beginPath(); g.moveTo(clx - 8, cly + 10); g.lineTo(clx, cly); g.lineTo(clx + 8, cly + 10); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 8, y + 26, 6, 88);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 9px sans-serif'; g.fillText('$1.00', cx, y + 140);
  box(g, x + 30, y + 150, 24, 16, '#3a3046', 3);
}

export function drawTokenBooth(g, cx, floor, slot, time) {
  const w = 74, h = 132, x = cx - w / 2, y = floor - h;
  box(g, x, y + 40, w, h - 40, '#2f8f7c', 6);
  // round coin sign on a pole
  g.fillStyle = INK; g.fillRect(cx - 2, y - 6, 4, 46);
  g.beginPath(); g.arc(cx, y, 26, 0, 7); g.fillStyle = '#ffd84a'; g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(cx, y, 18, 0, 7); g.strokeStyle = '#c9971a'; g.lineWidth = 2; g.stroke();
  g.fillStyle = INK; g.font = 'bold 12px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('¢', cx, y + 1);
  box(g, x + 8, y + 52, w - 16, 30, '#bff3e6', 3);
  g.fillStyle = INK; g.font = 'bold 11px sans-serif'; g.fillText('TOKENS', cx, y + 67);
  box(g, x + 26, y + 96, 22, 22, '#1d5e52', 3);
  g.fillStyle = '#ffd84a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(cx, y + 112 - k * 3, 7, 2.5, 0, 0, 7); g.fill(); }
}

export function drawSnackBar(g, cx, floor, slot, time, snacks) {
  const w = 98, h = 118, x = cx - w / 2, y = floor - h;
  box(g, x, y + 54, w, h - 54, '#c2552f', 5);
  // striped awning
  for (let k = 0; k < 7; k++) { g.fillStyle = k % 2 ? '#f5f1e6' : '#ff4f7b'; g.fillRect(x - 6 + k * 15.7, y + 22, 15.7, 20); }
  g.lineWidth = 2.5; g.strokeStyle = INK; g.strokeRect(x - 6, y + 22, w + 12, 20);
  for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(x + 1.8 + k * 15.7, y + 42, 7.8, 0, Math.PI); g.fillStyle = k % 2 ? '#f5f1e6' : '#ff4f7b'; g.fill(); g.stroke(); }
  box(g, x + 10, y - 2, w - 20, 22, '#ffd84a', 5);
  g.fillStyle = INK; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SNACKS', cx, y + 9);
  // fries + soda on the counter
  if (snacks > 0) {
    box(g, x + 18, y + 44, 16, 14, '#ff4f7b', 2); g.fillStyle = '#ffd84a'; for (let k = 0; k < 4; k++) g.fillRect(x + 19 + k * 4, y + 36, 2.5, 9);
    box(g, x + 62, y + 38, 13, 20, '#3fd6e6', 2); g.fillStyle = INK; g.fillRect(x + 69, y + 30, 2, 9);
  } else { g.fillStyle = '#ffe9a8'; g.font = 'bold 10px sans-serif'; g.fillText('SOLD OUT', cx, y + 66); }
  // stock & price badges on upper awning/fascia (above customer heads)
  rr(g, cx - 32, y + 26, 64, 15, 4); g.fillStyle = 'rgba(27,18,38,0.88)'; g.fill();
  g.fillStyle = '#ffe9a8'; g.font = 'bold 10px sans-serif'; g.fillText(`stock ${snacks}`, cx, y + 34);
  rr(g, cx - 26, y + 43, 52, 14, 4); g.fillStyle = 'rgba(27,18,38,0.85)'; g.fill();
  g.fillStyle = '#ffd84a'; g.fillText('$4 fries', cx, y + 50);
}

export function drawJukebox(g, cx, floor, slot, time) {
  const w = 74, h = 156, x = cx - w / 2, y = floor - h;
  // neon glow on floor
  const glow = g.createRadialGradient(cx, floor, 4, cx, floor, 68);
  glow.addColorStop(0, 'rgba(63,214,230,0.45)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.fillRect(cx - 72, floor - 34, 144, 52);
  // arched cabinet body
  g.save();
  g.beginPath();
  g.arc(cx, y + 38, w / 2, Math.PI, 0);
  g.lineTo(x + w, floor); g.lineTo(x, floor); g.closePath();
  g.fillStyle = '#4a245d'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  // glowing neon arch tube
  g.beginPath(); g.arc(cx, y + 38, w / 2 - 5, Math.PI, 0);
  g.lineTo(x + w - 5, floor - 6); g.moveTo(x + 5, y + 38); g.lineTo(x + 5, floor - 6);
  g.shadowColor = '#ff4f7b'; g.shadowBlur = 12; g.lineWidth = 4; g.strokeStyle = '#ff6b9d'; g.stroke();
  g.shadowBlur = 0;
  // inner cyan arch window + animated equalizer bars
  g.beginPath(); g.arc(cx, y + 38, w / 2 - 12, Math.PI, 0); g.lineTo(x + w - 12, y + 76); g.lineTo(x + 12, y + 76); g.closePath();
  g.fillStyle = '#151b30'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#3fd6e6'; g.stroke();
  const eqCols = ['#3fd6e6', '#b8ef4f', '#ffd84a', '#ff4f7b', '#a77bff', '#3fd6e6'];
  for (let k = 0; k < 6; k++) {
    const bh = 8 + (Math.sin(time * 6 + k * 1.1) * 0.5 + 0.5) * 24;
    g.fillStyle = eqCols[k];
    g.fillRect(x + 16 + k * 7, y + 72 - bh, 5, bh);
  }
  // chrome speaker grille
  box(g, x + 11, y + 84, w - 22, 56, '#ffd84a', 5);
  g.fillStyle = '#2d2140';
  for (let r = 0; r < 5; r++) g.fillRect(x + 16, y + 92 + r * 9, w - 32, 4);
  // title strip
  box(g, x + 14, y + 72, w - 28, 15, '#1b1226', 3);
  g.fillStyle = '#9cf3fb'; g.font = 'bold 9px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('JUKEBOX', cx, y + 79.5);
  // floating music notes
  g.font = 'bold 15px "Trebuchet MS", sans-serif';
  for (let k = 0; k < 2; k++) {
    const phase = (time * 0.9 + k * 0.5) % 1;
    g.globalAlpha = Math.sin(phase * Math.PI);
    g.fillStyle = k ? '#3fd6e6' : '#ffd84a';
    g.fillText('♪', cx + (k ? 18 : -18) + Math.sin(time * 3 + k) * 5, y - 6 - phase * 22);
  }
  g.restore();
}

// Pinball: a sloped table on legs with a lit backglass; the ball skitters between bumpers.
export function drawPinball(g, cx, floor, slot, time) {
  const x = cx - 44, top = floor - 168;
  // backglass
  box(g, cx + 6, top, 40, 70, '#2a2236', 4);
  g.save(); rr(g, cx + 10, top + 4, 32, 50, 3); g.clip();
  const bg = g.createLinearGradient(0, top, 0, top + 54); bg.addColorStop(0, '#ff4f7b'); bg.addColorStop(1, '#ffd84a');
  g.fillStyle = bg; g.fillRect(cx + 10, top + 4, 32, 50);
  g.fillStyle = INK; g.font = 'bold 10px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('PIN', cx + 26, top + 18); g.fillText('BALL', cx + 26, top + 32);
  g.restore();
  g.fillStyle = '#7df0c8'; g.font = 'bold 8px monospace'; g.textAlign = 'center'; g.fillText(String(10000 + Math.floor(time * 731) % 89999), cx + 26, top + 62);
  // sloped playfield (side view): low at the player end (left), high at the backglass
  g.fillStyle = '#1f6f9a'; g.beginPath(); g.moveTo(x, floor - 78); g.lineTo(cx + 8, floor - 100); g.lineTo(cx + 8, floor - 84); g.lineTo(x, floor - 62); g.closePath(); g.fill();
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  box(g, x, floor - 70, cx + 8 - x, 22, '#e85d3d', 4);
  // glass top with bumpers seen at an angle
  for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + 22 + k * 16, floor - 84 - k * 4, 4.5, 0, 7); g.fillStyle = ['#ffd84a', '#3fd6e6', '#ff4f7b'][(k + Math.floor(time * 3)) % 3]; g.fill(); g.lineWidth = 1.5; g.stroke(); }
  const bx = x + 14 + ((time * 70) % 60), by = floor - 78 - ((time * 70) % 60) * 0.35;
  g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fillStyle = '#f5f1e6'; g.fill();
  // legs + flipper buttons
  g.fillStyle = INK; g.fillRect(x + 4, floor - 48, 5, 48); g.fillRect(cx + 0, floor - 48, 5, 48); g.fillRect(cx + 24, top + 70, 5, floor - top - 70);
  g.fillStyle = '#ffd84a'; g.fillRect(x - 3, floor - 64, 4, 6);
  g.fillStyle = '#ffe9a8'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('75¢', x + 36, floor - 58);
}

// Air hockey: a long low table with rails, two mallets and a sliding puck, a score tower at one end.
export function drawAirHockey(g, cx, floor, slot, time) {
  const w = 104, x = cx - w / 2, y = floor - 62;
  // score tower
  box(g, x + w - 18, floor - 150, 16, 92, '#2a2236', 3);
  box(g, x + w - 40, floor - 166, 44, 26, '#1b1226', 4);
  g.fillStyle = '#ff4f7b'; g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${Math.floor(time / 3) % 7}:${Math.floor(time / 4) % 7}`, x + w - 18, floor - 153);
  // table top (thick slab, seen from the side) and the playing surface
  g.fillStyle = '#bff3e6'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + w + 4, y); g.lineTo(x + w - 4, y - 16); g.lineTo(x + 4, y - 16); g.closePath(); g.fill();
  g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke();
  g.strokeStyle = '#ff4f7b'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, y - 15); g.lineTo(cx, y - 1); g.stroke();
  box(g, x - 4, y, w + 8, 18, '#2f8f7c', 4);
  // legs
  g.fillStyle = INK; g.fillRect(x + 6, y + 18, 6, floor - y - 18); g.fillRect(x + w - 12, y + 18, 6, floor - y - 18);
  // mallets + puck
  const px = cx + Math.sin(time * 4) * (w / 2 - 14);
  g.fillStyle = '#ffd84a'; g.beginPath(); g.ellipse(px, y - 8, 5, 2.5, 0, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
  for (const [mx, col] of [[x + 12, '#ff4f7b'], [x + w - 12, '#3fd6e6']]) {
    g.fillStyle = col; g.beginPath(); g.ellipse(mx, y - 10, 7, 3.5, 0, 0, 7); g.fill(); g.stroke(); g.fillRect(mx - 2, y - 18, 4, 8);
  }
  g.fillStyle = '#ffe9a8'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('AIR HOCKEY · $1', cx - 6, y + 10);
}

// Photo booth: a tall box with a half-drawn curtain, a flash bulb and a strip of photos in the tray.
export function drawPhotoBooth(g, cx, floor, slot, time) {
  const w = 72, h = 172, x = cx - w / 2, y = floor - h;
  box(g, x, y + 20, w, h - 20, '#3a7bd5', 6);
  box(g, x - 4, y, w + 8, 24, '#f5f1e6', 6);
  g.fillStyle = INK; g.font = 'bold 11px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PHOTO', cx, y + 12);
  // doorway + curtain
  box(g, x + 8, y + 34, 38, h - 44, '#1b1226', 3);
  g.fillStyle = '#ff4f7b';
  for (let k = 0; k < 4; k++) g.fillRect(x + 10 + k * 8, y + 36, 6, h - 58 - (k % 2) * 6);
  g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(x + 10, y + 36, 32, h - 58);
  // flash
  const flash = (Math.floor(time * 1.3) % 4) === 0;
  g.beginPath(); g.arc(x + 59, y + 46, 7, 0, 7); g.fillStyle = flash ? '#ffffff' : '#ffe27a'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  if (flash) { g.save(); g.globalAlpha = 0.35; g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 59, y + 46, 22, 0, 7); g.fill(); g.restore(); }
  // photo strip in the tray
  box(g, x + 52, y + 70, 14, 46, '#f5f1e6', 2);
  for (let k = 0; k < 3; k++) { g.fillStyle = ['#a77bff', '#3fd6e6', '#ffb347'][k]; g.fillRect(x + 54, y + 73 + k * 14, 10, 11); }
  g.fillStyle = '#ffe9a8'; g.font = 'bold 9px sans-serif'; g.fillText('$3', x + 59, y + 132);
}

// Level badge: Lv2 silver, Lv3 gold, pinned above any machine.
export function drawLevel(g, cx, top, level) {
  if (!level || level < 2) return;
  const gold = level >= 3;
  g.save();
  g.font = 'bold 10px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  rr(g, cx + 18, top - 8, 30, 15, 6); g.fillStyle = gold ? '#ffd84a' : '#d8d2e8'; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.fillText(`Lv${level}`, cx + 33, top);
  if (gold) { g.fillStyle = '#ffd84a'; g.font = 'bold 12px sans-serif'; g.fillText('★', cx + 54, top); }
  g.restore();
}

export function drawEmptySlot(g, cx, floor, i, highlight, cost) {
  g.save();
  g.setLineDash([7, 6]); g.lineWidth = 2.5;
  g.strokeStyle = highlight ? '#ffd84a' : 'rgba(255,233,168,0.55)';
  rr(g, cx - 42, floor - 150, 84, 146, 8); g.stroke();
  g.fillStyle = highlight ? 'rgba(255,216,74,0.16)' : 'rgba(255,233,168,0.05)'; g.fill();
  g.setLineDash([]);
  g.fillStyle = highlight ? '#ffd84a' : 'rgba(255,233,168,0.75)';
  g.font = 'bold 30px "Trebuchet MS", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('+', cx, floor - 88);
  g.font = 'bold 11px sans-serif'; g.fillText(`SLOT ${i + 1}`, cx, floor - 56);
  if (cost) g.fillText(cost, cx, floor - 40);
  g.restore();
}

// --- people ---
export function drawPerson(g, p, time, opts = {}) {
  const s = opts.scale || (p.kid ? 0.8 : 1);
  const x = p.x, y = p.y;
  const moving = ['in', 'go', 'out', 'booth-go', 'snack-go'].includes(p.state) || p.state === 'back';
  const step = moving ? Math.sin(p.phase || time * 6) : 0;
  const back = opts.back;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(0, 0, 12, 4, 0, 0, 7); g.fill();
  g.lineWidth = 2; g.strokeStyle = INK;
  // legs
  g.fillStyle = opts.pants || '#2e2a44';
  g.fillRect(-6 + step * 2, -16, 5, 16); g.strokeRect(-6 + step * 2, -16, 5, 16);
  g.fillRect(1 - step * 2, -16, 5, 16); g.strokeRect(1 - step * 2, -16, 5, 16);
  // body
  rr(g, -9, -38, 18, 24, 5); g.fillStyle = opts.coat || p.shirt; g.fill(); g.stroke();
  // head
  g.beginPath(); g.arc(0, -46, 9, 0, 7); g.fillStyle = p.skin || '#f3d3b0'; g.fill(); g.stroke();
  g.fillStyle = p.hair || '#2b1d14';
  if (back) { g.beginPath(); g.arc(0, -47, 9, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(0, -49, 9, Math.PI, 0); g.fill(); g.fillStyle = INK; const d = p.dir < 0 ? -2 : 2; g.fillRect(-3 + d, -46, 2, 2.5); g.fillRect(2 + d, -46, 2, 2.5); }
  if (opts.hat) { g.fillStyle = opts.hat; g.fillRect(-12, -55, 24, 4); rr(g, -8, -64, 16, 11, 3); g.fill(); g.strokeRect(-12, -55, 24, 4); }
  if (opts.cap) { g.fillStyle = opts.cap; g.beginPath(); g.arc(0, -50, 9.5, Math.PI, 0); g.fill(); g.fillRect(0, -52, 13, 3); }
  if (opts.badge) { g.fillStyle = '#f5f1e6'; g.fillRect(2, -34, 9, 6); g.fillStyle = INK; g.font = 'bold 4px sans-serif'; g.fillText('PRESS', 2.5, -30); }
  if (opts.tool) { g.fillStyle = '#c9d2e3'; g.fillRect(9, -30, 10, 3); g.fillRect(17, -33, 3, 9); }
  if (opts.pad) { g.fillStyle = '#f5f1e6'; g.fillRect(-15, -34, 9, 12); g.strokeRect(-15, -34, 9, 12); }
  if (opts.lens) { g.lineWidth = 2.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(-10, -30); g.lineTo(-20, -40); g.stroke(); g.beginPath(); g.arc(-24, -44, 7, 0, 7); g.fillStyle = 'rgba(180,240,255,0.6)'; g.fill(); g.stroke(); }
  if (p.plush) {
    // tiny plush prize held in hand
    g.fillStyle = '#ffb3c7';
    g.beginPath(); g.arc(12, -26, 5, 0, 7); g.fill(); g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.arc(9.5, -30.5, 2, 0, 7); g.arc(14.5, -30.5, 2, 0, 7); g.fill();
  }
  g.restore();
  if (p.thought && p.thoughtT > 0) bubble(g, x, y - 66 * s, p.thought);
}

export function bubble(g, x, y, text) {
  g.save();
  const bad = /RIGGED|SCAM|Pricey|Sold out|Broken|died|Too|Ugh|Nothing|Out of/.test(text);
  const star = /★/.test(text);
  g.font = 'bold 12px "Trebuchet MS", sans-serif';
  const w = g.measureText(text).width + 14;
  rr(g, x - w / 2, y - 20, w, 20, 8);
  g.fillStyle = bad ? '#ff4f5e' : star ? '#ffe27a' : '#f5f1e6'; g.fill();
  g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x, y + 6); g.lineTo(x + 4, y); g.fill();
  g.fillStyle = bad ? '#fff' : INK; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, x, y - 10);
  g.restore();
}

export function tag(g, x, y, text, bg, fg) {
  g.save(); g.font = 'bold 11px "Trebuchet MS", sans-serif';
  const w = g.measureText(text).width + 12;
  rr(g, x - w / 2, y - 9, w, 18, 5); g.fillStyle = bg; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 0.5);
  g.restore();
}

function sparksOnly(g, x, y, time) {
  g.save(); g.strokeStyle = '#ffe27a'; g.lineWidth = 1.8;
  for (let k = 0; k < 4; k++) { const a = time * 11 + k * 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 11, y + Math.sin(a) * 8); g.stroke(); }
  g.restore();
}

export function sparks(g, x, y, time) {
  g.save();
  tag(g, x, y - 40, 'BROKEN', '#ffd84a', INK);
  g.strokeStyle = '#ffe27a'; g.lineWidth = 2;
  for (let k = 0; k < 5; k++) { const a = time * 9 + k * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 12); g.stroke(); }
  g.restore();
}

export function drawCoin(g, x, y, r = 10) {
  g.save();
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#ffd84a'; g.fill();
  g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.68, 0, 7); g.lineWidth = 1.5; g.strokeStyle = '#c9971a'; g.stroke();
  g.fillStyle = '#fff9d6'; g.beginPath(); g.ellipse(x - r * 0.28, y - r * 0.28, r * 0.24, r * 0.36, -0.5, 0, 7); g.fill();
  g.restore();
}

function fit(t, n) { return t.length > n ? t.slice(0, n - 1) + '…' : t; }
export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
