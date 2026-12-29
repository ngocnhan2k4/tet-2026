'use strict';
// BẦU CUA: cả chợ cược 6 mặt, 3 viên xúc xắc hoàn toàn ngẫu nhiên.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { underMax, betSummary } = require('./common');
const { S, players, now, toast, toastAll, inZone, perk, pay, fmt, playing } = core;

const BC_BET = 15000, BC_ROLL = 2500, BC_RES = 6000;
const G = { bc: null };

function bcNew() {
  const old = G.bc;
  G.bc = { phase: 'bet', until: now() + BC_BET, round: old ? old.round + 1 : 1, bets: new Map(), dice: null, paid: false, hist: old ? old.hist : [] };
}
function bcBet(p, m) {
  const bc = G.bc;
  if (!playing() || !bc || bc.phase !== 'bet') return;
  if (!inZone(p, 'baucua')) return toast(p, 'Lại gần bàn bầu cua mới cược được!');
  const face = m.face | 0, amt = m.amount | 0;
  if (face < 0 || face > 5 || !S.CHIPS.includes(amt)) return;
  const b = bc.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  if (!underMax(p, b, amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền! Ghé Ông Địa xin lì xì đi.');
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
    bc.phase = 'roll'; bc.until = t + BC_ROLL;
  } else if (bc.phase === 'roll' && t >= bc.until) {
    bc.phase = 'result'; bc.until = t + BC_RES;
    bcPayout();
  } else if (bc.phase === 'result' && t >= bc.until) bcNew();
}
function bcPayout() {
  const bc = G.bc;
  const counts = [0, 0, 0, 0, 0, 0];
  for (const d of bc.dice) counts[d]++;
  bc.hist = [...bc.hist, bc.dice].slice(-8);
  const diceTxt = bc.dice.map((d) => S.FACES[d].name).join(' – ');
  board.result('bc', diceTxt);
  for (const [token, b] of bc.bets) {
    const p = players.get(token); if (!p) continue;
    let ret = 0, total = 0, mu = 0, ao = 0;
    b.forEach((amt, f) => {
      if (!amt) return;
      total += amt;
      const c = counts[f];
      if (c > 0) { ret += amt + amt * c; if (perk(p, 'mu_than_tai')) mu += amt * c * S.PERK; } else if (perk(p, 'ao_dai_vang')) ao += amt * S.PERK;
    });
    ret = Math.round(ret + mu + ao); const them = [mu ? `mũ Thần Tài cộng ${fmt(Math.round(mu))}` : '', ao ? `áo dài vàng đỡ ${fmt(Math.round(ao))}` : ''].filter(Boolean).join(', ');
    p.money += ret;
    const net = ret - total;
    toast(p, `🎲 Bầu cua ra ${diceTxt}: ${net >= 0 ? '+' : ''}${fmt(net)}${them ? ` (${them})` : ''}`, net > 0 ? 'win' : 'lose');
    if (net >= S.BIG_WIN) toastAll(`🔥 ${p.name} vừa ăn đậm ${fmt(net)} ở bàn bầu cua!`);
    board.add('bc', total, ret); P.round(p, 'bc', net);
  }
  bc.paid = true;
}

module.exports = {
  zone: 'baucua',
  get bc() { return G.bc; },
  bcNew, bcBet, bcUndo, bcTick, bcPayout,
  open() { G.bc = null; bcNew(); },
  tick(t) { bcTick(t); },
  handlers: { bc_bet: bcBet, bc_undo: bcUndo },
  pending(token) { const bc = G.bc; if (!bc || bc.paid) return 0; const b = bc.bets.get(token); return b ? b.reduce((x, y) => x + y, 0) : 0; },
  pub(t) {
    const bc = G.bc; if (!bc) return null;
    return { phase: bc.phase, left: Math.max(0, bc.until - t), round: bc.round, dice: bc.phase === 'result' ? bc.dice : null, totals: betSummary(bc.bets), hist: bc.hist };
  },
  me(p) { const bc = G.bc; return { bcBets: bc ? bc.bets.get(p.token) || null : null }; },
};
