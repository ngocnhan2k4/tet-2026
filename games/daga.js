'use strict';
// ĐÁ GÀ: 2 gà máy (Đỏ / Xanh) có chỉ số sức, tốc, máu; cả chợ cược theo tỉ lệ.
// Hai gà luôn được ghép cân sức, tỉ lệ trả theo xác suất thắng thật.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { underMax, betSummary } = require('./common');
const { S, players, now, rnd, pick, clamp, toast, toastAll, toastZone, inZone, perk, pay, fmt, playing } = core;

const DG_BET = 15000, HIEP_MS = 1200, MAX_HIEP = 12, DG_RES = 8000;
const SIDES = ['Đỏ', 'Xanh'];
const NAMES = ['Gà Nòi Bình Định', 'Gà Tre Củ Chi', 'Gà Chọi Ô Môn', 'Gà Điều Tây Ninh', 'Gà Ri Quảng Ngãi', 'Gà Đông Tảo', 'Gà Mã Lại', 'Gà Tía Hóc Môn', 'Gà Xám Sóc Trăng', 'Gà Ô Chợ Lớn'];
const G = { m: null };

function newCock(name) {
  const hp = Math.round(rnd(60, 100));
  return { name, pow: Math.round(rnd(5, 10) * 10) / 10, spd: Math.round(rnd(5, 10) * 10) / 10, hp, maxHp: hp };
}
// Một đòn: tốc cao hơn thì dễ trúng hơn; 12% trúng cựa (x2)
function strike(a, d) {
  const hitP = clamp(0.75 + (a.spd - d.spd) * 0.03, 0.5, 0.95);
  if (Math.random() >= hitP) return { miss: true, dmg: 0, crit: false };
  const crit = Math.random() < 0.12;
  return { miss: false, crit, dmg: Math.max(1, Math.round(a.pow * rnd(1.2, 2.2) * (crit ? 2 : 1))) };
}
function simulate(c0, c1) { // trả về bên thắng 0/1
  const hp = [c0.maxHp, c1.maxHp], cs = [c0, c1];
  for (let h = 0; h < MAX_HIEP; h++) {
    const first = c0.spd === c1.spd ? (Math.random() < 0.5 ? 0 : 1) : c0.spd > c1.spd ? 0 : 1;
    for (const a of [first, 1 - first]) {
      const r = strike(cs[a], cs[1 - a]); hp[1 - a] -= r.dmg;
      if (hp[1 - a] <= 0) return a;
    }
  }
  const r0 = hp[0] / c0.maxHp, r1 = hp[1] / c1.maxHp;
  return r0 === r1 ? (Math.random() < 0.5 ? 0 : 1) : r0 > r1 ? 0 : 1;
}
// Tỉ lệ trả thưởng theo xác suất thắng (mô phỏng), trả lại trung bình 93% tiền cược
const EDGE = 0.93;
function winRate(c0, c1, n = 1200) { let w = 0; for (let i = 0; i < n; i++) if (simulate(c0, c1) === 0) w++; return w / n; }
function oddsFor(c0, c1, p0 = winRate(c0, c1)) {
  const o = (p) => clamp(Math.floor((EDGE / clamp(p, 0.05, 0.95)) * 100) / 100, 1.05, 10);
  return [o(p0), o(1 - p0)];
}
// Ghép cặp cân sức: mỗi bên thắng 28–72%, để kèo nào cũng đáng cược
function pairUp() {
  const names = [...NAMES], a = names.splice(Math.floor(Math.random() * names.length), 1)[0], b = pick(names);
  for (let k = 0; ; k++) {
    const c = [newCock(a), newCock(b)], p = winRate(c[0], c[1]);
    if ((p > 0.3 && p < 0.7) || k > 40) { c.p = winRate(c[0], c[1], 8000); return c; } // tỉ lệ tính từ chính lần đo này, đo lại thì có lúc lệch ra ngoài khoảng
  }
}

function dgNew() {
  const old = G.m, c = pairUp();
  const odds = oddsFor(c[0], c[1], c.p);
  c[0].odds = odds[0]; c[1].odds = odds[1];
  G.m = {
    phase: 'bet', until: now() + DG_BET, round: old ? old.round + 1 : 1, cocks: c, hiep: 0, nextHit: 0,
    bets: new Map(), winner: -1, log: [], hit: null, paid: false,
  };
}
function dgBet(p, m) {
  const d = G.m;
  if (!playing() || !d || d.phase !== 'bet') return;
  if (!inZone(p, 'daga')) return toast(p, 'Lại gần sới gà mới cược được!');
  const side = m.side | 0, amt = m.amount | 0;
  if (side < 0 || side > 1 || !S.CHIPS.includes(amt)) return;
  const b = d.bets.get(p.token) || [0, 0];
  if (!underMax(p, b, amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  b[side] += amt; d.bets.set(p.token, b);
}
function dgUndo(p) {
  const d = G.m;
  if (!d || d.phase !== 'bet') return;
  const b = d.bets.get(p.token); if (!b) return;
  p.money += b[0] + b[1]; d.bets.delete(p.token);
}
function dgTick(t) {
  const d = G.m; if (!d) return;
  if (d.phase === 'bet' && t >= d.until) {
    d.phase = 'fight'; d.nextHit = t + 800; d.hiep = 0;
    d.log = [`🐓 Hiệp 1: ${d.cocks[0].name} (Đỏ) đối đầu ${d.cocks[1].name} (Xanh)!`];
    toastZone('daga', '🐓 Sới gà: VÀO TRẬN!');
  } else if (d.phase === 'fight' && t >= d.nextHit) {
    d.hiep++; d.nextHit = t + HIEP_MS;
    const c = d.cocks, first = c[0].spd === c[1].spd ? (Math.random() < 0.5 ? 0 : 1) : c[0].spd > c[1].spd ? 0 : 1;
    for (const a of [first, 1 - first]) {
      const r = strike(c[a], c[1 - a]);
      c[1 - a].hp = Math.max(0, c[1 - a].hp - r.dmg);
      d.hit = { by: a, miss: r.miss, crit: r.crit, dmg: r.dmg, at: t };
      d.log.push(r.miss ? `Hiệp ${d.hiep}: ${SIDES[1 - a]} né được cú đá của ${SIDES[a]}` : `Hiệp ${d.hiep}: ${SIDES[a]} ${r.crit ? 'đá trúng CỰA' : 'mổ trúng'} −${r.dmg} máu`);
      if (c[1 - a].hp <= 0) { d.winner = a; break; }
    }
    if (d.log.length > 5) d.log.splice(0, d.log.length - 5);
    if (d.winner < 0 && d.hiep >= MAX_HIEP) {
      const r0 = c[0].hp / c[0].maxHp, r1 = c[1].hp / c[1].maxHp;
      d.winner = r0 === r1 ? (Math.random() < 0.5 ? 0 : 1) : r0 > r1 ? 0 : 1;
      d.log.push(`Hết ${MAX_HIEP} hiệp, ${SIDES[d.winner]} còn nhiều máu hơn!`);
    }
    if (d.winner >= 0) { d.phase = 'result'; d.until = t + DG_RES; dgPayout(); }
  } else if (d.phase === 'result' && t >= d.until) dgNew();
}
function dgPayout() {
  const d = G.m, w = d.winner, odds = d.cocks[w].odds;
  board.result('daga', `${SIDES[w]} ×${odds}`);
  toastZone('daga', `🏆 ${d.cocks[w].name} (${SIDES[w]}) thắng trận! (x${odds})`, 'big');
  for (const [tk, b] of d.bets) {
    const p = players.get(tk); if (!p) continue;
    const total = b[0] + b[1], vest = b[w] > 0 && perk(p, 'vest'), ret = Math.round(b[w] + b[w] * (odds - 1) * (vest ? 1 + S.PERK : 1));
    p.money += ret;
    const net = ret - total;
    const them = vest ? Math.round(b[w] * (odds - 1) * S.PERK) : 0;
    toast(p, `🐓 Đá gà: ${net >= 0 ? '+' : ''}${fmt(net)}${them ? ` (vest kim tuyến cộng ${fmt(them)})` : ''}`, net > 0 ? 'win' : 'lose');
    if (net >= S.BIG_WIN) toastAll(`🔥 ${p.name} ăn đậm ${fmt(net)} ở sới gà!`);
    board.add('daga', total, ret); P.round(p, 'daga', net);
  }
  d.paid = true;
}
module.exports = {
  zone: 'daga',
  get m() { return G.m; },
  newCock, strike, simulate, oddsFor, winRate, dgNew, dgBet, dgUndo, dgTick, dgPayout,
  open() { G.m = null; dgNew(); },
  tick(t) { dgTick(t); },
  handlers: { dg_bet: dgBet, dg_undo: dgUndo },
  pending(token) { const d = G.m; if (!d || d.paid) return 0; const b = d.bets.get(token); return b ? b[0] + b[1] : 0; },
  pub(t) {
    const d = G.m; if (!d) return null;
    return {
      phase: d.phase, left: d.phase === 'fight' ? 0 : Math.max(0, d.until - t), round: d.round, hiep: d.hiep, winner: d.winner,
      cocks: d.cocks.map((c) => ({ name: c.name, pow: c.pow, spd: c.spd, hp: c.hp, maxHp: c.maxHp, odds: c.odds })),
      log: d.log, hit: d.hit && t - d.hit.at < 900 ? { by: d.hit.by, miss: d.hit.miss, crit: d.hit.crit, dmg: d.hit.dmg } : null,
      totals: betSummary(d.bets, 2),
    };
  },
  me(p) {
    const d = G.m;
    return { dgBets: d ? d.bets.get(p.token) || null : null };
  },
};
