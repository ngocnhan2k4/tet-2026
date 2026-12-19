'use strict';
// BẦU CUA BỊP: cả chợ cược 6 mặt, có thể có một người được làm nhà cái gian.
const core = require('../lib/core');
const P = require('../lib/progress');
const { resolveAccuse, sniff, betSummary } = require('./common');
const { S, players, now, pick, clamp, online, toast, toastAll, inZone, wearing, pay, fmt, playing } = core;

const BC_BET = 15000, BC_ROLL = 2500, BC_RES = 8000;
const G = { bc: null };

function bcNew() {
  const t = now(), old = G.bc;
  G.bc = {
    phase: 'bet', until: t + BC_BET, round: old ? old.round + 1 : 1,
    bets: new Map(), dice: null, cheater: null, cheatFace: null, rigged: false,
    accusers: new Set(), paid: false, results: [],
  };
  const at = online().filter((p) => inZone(p, 'baucua'));
  if (at.length >= 2 && Math.random() < 0.75) {
    const c = pick(at);
    G.bc.cheater = c.token;
    toast(c, '🤫 Ván này BẠN là nhà cái gian! Chọn 1 mặt để lắc gian (bảng bên phải).', 'secret');
  }
}
function bcBet(p, m) {
  const bc = G.bc;
  if (!playing() || !bc || bc.phase !== 'bet') return;
  if (!inZone(p, 'baucua')) return toast(p, 'Lại gần bàn bầu cua mới cược được!');
  const face = m.face | 0, amt = m.amount | 0;
  if (face < 0 || face > 5 || !S.CHIPS.includes(amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền! Ghé Ông Địa xin lì xì đi.');
  const b = bc.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  b[face] += amt;
  bc.bets.set(p.token, b);
}
function bcUndo(p) {
  const bc = G.bc;
  if (!bc || bc.phase !== 'bet') return;
  const b = bc.bets.get(p.token);
  if (!b) return;
  p.money += b.reduce((a, c) => a + c, 0);
  bc.bets.delete(p.token);
}
function bcTick(t) {
  const bc = G.bc;
  if (!bc) return;
  if (bc.phase === 'bet' && t >= bc.until) {
    bc.dice = [0, 1, 2].map(() => Math.floor(Math.random() * 6));
    if (bc.cheatFace !== null && players.get(bc.cheater)) {
      bc.rigged = true;
      bc.dice[Math.floor(Math.random() * 3)] = bc.cheatFace;
    }
    bc.phase = 'roll'; bc.until = t + BC_ROLL;
  } else if (bc.phase === 'roll' && t >= bc.until) {
    bc.phase = 'result'; bc.until = t + BC_RES;
    bcPayout();
  } else if (bc.phase === 'result' && t >= bc.until) {
    bcResolveAccuse();
    bcNew();
  }
}
function bcPayout() {
  const bc = G.bc;
  const counts = [0, 0, 0, 0, 0, 0];
  for (const d of bc.dice) counts[d]++;
  const diceTxt = bc.dice.map((d) => S.FACES[d].name).join(' – ');
  for (const [token, b] of bc.bets) {
    const p = players.get(token); if (!p) continue;
    let ret = 0, total = 0;
    b.forEach((amt, f) => {
      if (!amt) return;
      total += amt;
      const c = counts[f];
      if (c > 0) {
        let profit = amt * c;
        if (wearing(p, 'mu_than_tai')) profit *= 1.15;
        ret += amt + profit;
      } else if (wearing(p, 'ao_dai_vang')) ret += amt * 0.2;
    });
    ret = Math.round(ret);
    p.money += ret;
    const net = ret - total;
    bc.results.push({ name: p.name, net });
    toast(p, `🎲 Bầu cua ra ${diceTxt}: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= 500000) toastAll(`🔥 ${p.name} vừa ăn đậm ${fmt(net)} ở bàn bầu cua!`);
    P.round(p, 'bc', net);
  }
  bc.paid = true;
  if (bc.rigged) sniff('baucua', [bc.cheater], '🕶️ Kính râm đánh hơi được: ván này CÓ BỊP! Tố ngay!');
}
function bcAccuse(p) {
  const bc = G.bc;
  if (!bc || bc.phase !== 'result' || p.token === bc.cheater || bc.accusers.has(p.token)) return;
  if (!inZone(p, 'baucua')) return;
  if (!pay(p, S.ACCUSE_COST)) return toast(p, `Không đủ ${fmt(S.ACCUSE_COST)} để tố!`);
  bc.accusers.add(p.token);
  toastAll(`🚨 ${p.name} hô: "CÓ BỊP!"`);
}
function bcResolveAccuse() {
  const bc = G.bc;
  resolveAccuse(bc.rigged, bc.cheater, bc.accusers, `lắc gian mặt ${bc.cheatFace !== null ? S.FACES[bc.cheatFace].name : ''}`);
}

module.exports = {
  zone: 'baucua',
  get bc() { return G.bc; },
  bcNew, bcBet, bcUndo, bcTick, bcPayout, bcAccuse, bcResolveAccuse,
  open() { G.bc = null; bcNew(); },
  tick(t) { bcTick(t); },
  handlers: {
    bc_bet: bcBet, bc_undo: bcUndo, bc_accuse: bcAccuse,
    bc_cheat(p, m) { const bc = G.bc; if (bc && bc.phase === 'bet' && bc.cheater === p.token) bc.cheatFace = m.face === null ? null : clamp(m.face | 0, 0, 5); },
  },
  pending(token) { const bc = G.bc; if (!bc || bc.paid) return 0; const b = bc.bets.get(token); return b ? b.reduce((x, y) => x + y, 0) : 0; },
  pub(t) {
    const bc = G.bc; if (!bc) return null;
    return { phase: bc.phase, left: Math.max(0, bc.until - t), round: bc.round, dice: bc.phase === 'result' ? bc.dice : null, totals: betSummary(bc.bets), accusers: bc.accusers.size };
  },
  me(p) {
    const bc = G.bc;
    return {
      bcBets: bc ? bc.bets.get(p.token) || null : null,
      cheater: !!(bc && bc.cheater === p.token && bc.phase === 'bet'),
      cheatFace: bc && bc.cheater === p.token ? bc.cheatFace : null,
      accused: !!(bc && bc.accusers.has(p.token)),
    };
  },
};
