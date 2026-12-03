// Balance check: plays whole runs headless with the scripted pilot and prints each month.
// Usage: node tools/simcheck.mjs [style=good|mon_thu|greedy|idle] [seeds=5]
import { newGame } from '../game/src/state.js';
import { step } from '../game/src/economy.js';
import { pilotMorning } from '../game/src/pilot.js';
import { netWorth } from '../game/src/economy.js';

const style = process.argv[2] || 'good', seeds = +(process.argv[3] || 5);
for (let seed = 1; seed <= seeds; seed++) {
  const S = newGame(seed); S.mode = 'play';
  let lastDay = -1; const months = [];
  while (S.mode !== 'end') {
    if (S.mode === 'month') { months.push(S.report); S.mode = 'play'; }
    if (S.day !== lastDay) { lastDay = S.day; if (style !== 'idle') pilotMorning(S, style); }
    step(S, 0.05);
  }
  if (S.report && !months.includes(S.report)) months.push(S.report);
  const fmt = months.map((m) => `M${m.month}: in ${Math.round(m.incomeTotal)} out ${Math.round(m.costTotal)} net ${Math.round(m.net)} vis ${m.visitors} rep ${m.rep.toFixed(1)} top-avoid ${m.avoidable[0].key}:${m.avoidable[0].amount}`).join(' | ');
  console.log(`seed ${seed} ${style}: ${S.result} day ${S.day} worth ${netWorth(S)} cash ${Math.round(S.cash)} slots ${S.slots.map((s) => s.type?.[0] || '.').join('')} || ${fmt}`);
}
