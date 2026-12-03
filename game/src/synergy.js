// Neighbour adjacency synergies between floor slots: rewards thoughtful layout on the 7-slot floor
// and feeds both simulation bonuses (pull, spend, snack impulse) and visible neon bridge arcs.

const PAIR_RULES = [
  {
    kind: 'token', label: 'Token Boost', bonus: 0.15, color: '#3fd6e6',
    match: (a, b) => (a.type === 'tokens' && (b.type === 'cabinet' || b.type === 'claw'))
      || (b.type === 'tokens' && (a.type === 'cabinet' || a.type === 'claw')),
  },
  {
    kind: 'claw', label: 'Prize Draw', bonus: 0.15, color: '#ff4f7b',
    match: (a, b) => (a.type === 'claw' && b.type === 'cabinet') || (b.type === 'claw' && a.type === 'cabinet'),
  },
  {
    kind: 'snack', label: 'Snack Break', bonus: 0.20, color: '#ffb347',
    match: (a, b) => (a.type === 'snack' && (b.type === 'cabinet' || b.type === 'jukebox'))
      || (b.type === 'snack' && (a.type === 'cabinet' || a.type === 'jukebox')),
  },
  {
    kind: 'genre', label: 'Genre Row', bonus: 0.15, color: '#b8ef4f',
    match: (a, b) => a.type === 'cabinet' && b.type === 'cabinet' && a.board && b.board && a.board.genre === b.board.genre,
  },
];

export function synergyPairs(S) {
  const pairs = [];
  for (let i = 0; i < S.slots.length - 1; i++) {
    const a = S.slots[i], b = S.slots[i + 1];
    if (!a?.type || !b?.type) continue;
    for (const rule of PAIR_RULES) {
      if (rule.match(a, b)) {
        pairs.push({ left: i, right: i + 1, kind: rule.kind, label: rule.label, bonus: rule.bonus, color: rule.color });
        break;
      }
    }
  }
  return pairs;
}

export function slotSynergies(S, i) {
  const out = [];
  const s = S.slots[i];
  if (!s?.type) return out;
  for (const j of [i - 1, i + 1]) {
    const o = S.slots[j];
    if (!o?.type) continue;
    for (const rule of PAIR_RULES) {
      if (rule.match(s, o)) {
        out.push({ partner: j, kind: rule.kind, label: rule.label, bonus: rule.bonus, color: rule.color });
        break;
      }
    }
  }
  return out;
}

export function pullSynergyMult(S, i) {
  let mult = 1;
  for (const syn of slotSynergies(S, i)) {
    if (syn.kind === 'token' || syn.kind === 'claw' || syn.kind === 'genre') mult += syn.bonus;
  }
  return mult;
}

export function spendSynergyMult(S, i) {
  for (const syn of slotSynergies(S, i)) {
    if (syn.kind === 'token') return 1 + syn.bonus;
  }
  return 1;
}

export function snackSynergyBonus(S) {
  for (let i = 0; i < S.slots.length; i++) {
    if (S.slots[i]?.type === 'snack' && slotSynergies(S, i).some((x) => x.kind === 'snack')) return 0.20;
  }
  return 0;
}

export function hasJukebox(S) {
  return S.slots.some((s) => s.type === 'jukebox');
}
