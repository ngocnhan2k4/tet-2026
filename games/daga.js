'use strict';
// ĐÁ GÀ: 2 gà máy (Đỏ / Xanh) có chỉ số sức, tốc, máu; cả chợ cược theo tỉ lệ.
// Trò bịp: cho gà uống thuốc (mạnh hơn). Tố trúng thì kẻ bịp mất tiền thắng trận đó và đền người tố.
const core = require('../lib/core');
const P = require('../lib/progress');
const { missAccuse, sniff, betSummary } = require('./common');
const { S, players, now, rnd, pick, clamp, toast, toastAll, inZone, pay, fmt, playing } = core;

const DG_BET = 20000, HIEP_MS = 1200, MAX_HIEP = 12, DG_RES = 8000;
const SIDES = ['Đỏ', 'Xanh'];
const NAMES = ['Gà Nòi Bình Định', 'Gà Tre Củ Chi', 'Gà Chọi Ô Môn', 'Gà Điều Tây Ninh', 'Gà Ri Quảng Ngãi', 'Gà Đông Tảo', 'Gà Mã Lại', 'Gà Tía Hóc Môn', 'Gà Xám Sóc Trăng', 'Gà Ô Chợ Lớn'];
const G = { m: null };

function newCock(name) {
  const hp = Math.round(rnd(60, 100));
  return { name, pow: Math.round(rnd(5, 10) * 10) / 10, spd: Math.round(rnd(5, 10) * 10) / 10, hp, maxHp: hp };
}
// Một đòn: tốc cao hơn thì dễ trúng hơn; 12% trúng cựa (x2)
function strike(a, d, powMul = 1) {
  const hitP = clamp(0.75 + (a.spd - d.spd) * 0.03, 0.5, 0.95);
  if (Math.random() >= hitP) return { miss: true, dmg: 0, crit: false };
  const crit = Math.random() < 0.12;
  return { miss: false, crit, dmg: Math.max(1, Math.round(a.pow * powMul * rnd(1.2, 2.2) * (crit ? 2 : 1))) };
}
function simulate(c0, c1, mul = [1, 1]) { // trả về bên thắng 0/1
  const hp = [c0.maxHp, c1.maxHp], cs = [c0, c1];
  for (let h = 0; h < MAX_HIEP; h++) {
    const first = c0.spd === c1.spd ? (Math.random() < 0.5 ? 0 : 1) : c0.spd > c1.spd ? 0 : 1;
    for (const a of [first, 1 - first]) {
      const r = strike(cs[a], cs[1 - a], mul[a]); hp[1 - a] -= r.dmg;
      if (hp[1 - a] <= 0) return a;
    }
  }
  const r0 = hp[0] / c0.maxHp, r1 = hp[1] / c1.maxHp;
  return r0 === r1 ? (Math.random() < 0.5 ? 0 : 1) : r0 > r1 ? 0 : 1;
}
// Tỉ lệ trả thưởng theo xác suất thắng (mô phỏng 400 trận), nhà cái giữ ~10%
function oddsFor(c0, c1, n = 400) {
  let w0 = 0; for (let i = 0; i < n; i++) if (simulate(c0, c1) === 0) w0++;
  const p0 = clamp(w0 / n, 0.05, 0.95);
  const o = (p) => clamp(Math.round((0.9 / p) * 10) / 10, 1.2, 6);
  return [o(p0), o(1 - p0)];
}

function dgNew() {
  const old = G.m, names = [...NAMES], c = [];
  for (let i = 0; i < 2; i++) c.push(newCock(names.splice(Math.floor(Math.random() * names.length), 1)[0]));
  const odds = oddsFor(c[0], c[1]);
  c[0].odds = odds[0]; c[1].odds = odds[1];
  G.m = {
    phase: 'bet', until: now() + DG_BET, round: old ? old.round + 1 : 1, cocks: c, hiep: 0, nextHit: 0,
    bets: new Map(), doped: new Map(), mul: [1, 1], winner: -1, log: [], hit: null, accusers: new Set(), paid: false, rets: new Map(),
  };
}
function dgBet(p, m) {
  const d = G.m;
  if (!playing() || !d || d.phase !== 'bet') return;
  if (!inZone(p, 'daga')) return toast(p, 'Lại gần sới gà mới cược được!');
  const side = m.side | 0, amt = m.amount | 0;
  if (side < 0 || side > 1 || !S.CHIPS.includes(amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  const b = d.bets.get(p.token) || [0, 0];
  b[side] += amt; d.bets.set(p.token, b);
}
function dgUndo(p) {
  const d = G.m;
  if (!d || d.phase !== 'bet') return;
  const b = d.bets.get(p.token); if (!b) return;
  p.money += b[0] + b[1]; d.bets.delete(p.token);
}
// Cho gà uống thuốc: +25% sức mỗi liều (tối đa +50%), mỗi người 1 liều mỗi trận
function dgDope(p, m) {
  const d = G.m;
  if (!playing() || !d || d.phase !== 'bet' || !inZone(p, 'daga') || d.doped.has(p.token)) return;
  const side = m.side | 0; if (side < 0 || side > 1) return;
  if (!pay(p, S.DOPE_COST)) return toast(p, `Không đủ ${fmt(S.DOPE_COST)} mua thuốc`);
  d.doped.set(p.token, side);
  d.mul[side] = Math.min(1.5, d.mul[side] + 0.25);
  toast(p, `💊 Đã lén cho ${d.cocks[side].name} (${SIDES[side]}) uống thuốc. Đừng để ai phát hiện!`, 'secret');
}
function dgTick(t) {
  const d = G.m; if (!d) return;
  if (d.phase === 'bet' && t >= d.until) {
    d.phase = 'fight'; d.nextHit = t + 800; d.hiep = 0;
    d.log = [`🐓 Hiệp 1: ${d.cocks[0].name} (Đỏ) đối đầu ${d.cocks[1].name} (Xanh)!`];
    toastAll('🐓 Sới gà: VÀO TRẬN!');
  } else if (d.phase === 'fight' && t >= d.nextHit) {
    d.hiep++; d.nextHit = t + HIEP_MS;
    const c = d.cocks, first = c[0].spd === c[1].spd ? (Math.random() < 0.5 ? 0 : 1) : c[0].spd > c[1].spd ? 0 : 1;
    for (const a of [first, 1 - first]) {
      const r = strike(c[a], c[1 - a], d.mul[a]);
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
  } else if (d.phase === 'result' && t >= d.until) {
    dgResolveAccuse();
    dgNew();
  }
}
function dgPayout() {
  const d = G.m, w = d.winner, odds = d.cocks[w].odds;
  toastAll(`🏆 ${d.cocks[w].name} (${SIDES[w]}) thắng trận! (x${odds})`, 'big');
  for (const [tk, b] of d.bets) {
    const p = players.get(tk); if (!p) continue;
    const total = b[0] + b[1], ret = Math.round(b[w] * odds);
    p.money += ret; d.rets.set(tk, ret);
    const net = ret - total;
    toast(p, `🐓 Đá gà: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= 600000) toastAll(`🔥 ${p.name} ăn đậm ${fmt(net)} ở sới gà!`);
    P.round(p, 'daga', net);
  }
  d.paid = true;
  if (d.doped.size) sniff('daga', [...d.doped.keys()], '🕶️ Kính râm đánh hơi được: có gà bị CHO UỐNG THUỐC! Tố ngay!');
}
function dgAccuse(p) {
  const d = G.m;
  if (!d || d.phase !== 'result' || d.accusers.has(p.token) || d.doped.has(p.token) || !inZone(p, 'daga')) return;
  if (!pay(p, S.ACCUSE_COST)) return toast(p, `Không đủ ${fmt(S.ACCUSE_COST)} để tố!`);
  d.accusers.add(p.token);
  toastAll(`🚨 ${p.name} hô ở sới gà: "GÀ UỐNG THUỐC!"`);
}
function dgResolveAccuse() {
  const d = G.m;
  if (!d.doped.size) { if (d.accusers.size) missAccuse(d.accusers); return; }
  if (!d.accusers.size) { for (const tk of d.doped.keys()) { const c = players.get(tk); if (c) { toast(c, '😎 Gà uống thuốc trót lọt, không ai phát hiện!', 'secret'); P.track(c, 'cheat_ok'); } } return; }
  const acc = [...d.accusers].map((tk) => players.get(tk)).filter(Boolean);
  for (const a of acc) a.money += S.ACCUSE_COST; // tố trúng: hoàn phí
  for (const [tk] of d.doped) {
    const c = players.get(tk); if (!c) continue;
    const claw = Math.min(c.money, d.rets.get(tk) || 0); // mất số tiền thắng trận này (coi như mất tiền cược)
    c.money -= claw;
    let lost = claw;
    for (const a of acc) { const amt = Math.min(S.ACCUSE_REWARD, c.money); c.money -= amt; lost += amt; a.money += amt; P.seasonNet(a, amt); }
    P.seasonNet(c, -lost); P.track(c, 'cheat_caught');
    toastAll(`👮 BẮT QUẢ TANG! ${c.name} cho gà uống thuốc, mất ${fmt(lost)}!`, 'big');
  }
  for (const a of acc) P.track(a, 'accuse_hit');
}

module.exports = {
  zone: 'daga',
  get m() { return G.m; },
  newCock, strike, simulate, oddsFor, dgNew, dgBet, dgUndo, dgDope, dgTick, dgPayout, dgAccuse, dgResolveAccuse,
  open() { G.m = null; dgNew(); },
  tick(t) { dgTick(t); },
  handlers: { dg_bet: dgBet, dg_undo: dgUndo, dg_dope: dgDope, dg_accuse: dgAccuse },
  pending(token) { const d = G.m; if (!d || d.paid) return 0; const b = d.bets.get(token); return b ? b[0] + b[1] : 0; },
  pub(t) {
    const d = G.m; if (!d) return null;
    return {
      phase: d.phase, left: d.phase === 'fight' ? 0 : Math.max(0, d.until - t), round: d.round, hiep: d.hiep, winner: d.winner,
      cocks: d.cocks.map((c) => ({ name: c.name, pow: c.pow, spd: c.spd, hp: c.hp, maxHp: c.maxHp, odds: c.odds })),
      log: d.log, hit: d.hit && t - d.hit.at < 900 ? { by: d.hit.by, miss: d.hit.miss, crit: d.hit.crit, dmg: d.hit.dmg } : null,
      totals: betSummary(d.bets, 2), accusers: d.accusers.size,
    };
  },
  me(p) {
    const d = G.m;
    return { dgBets: d ? d.bets.get(p.token) || null : null, dgDoped: d && d.doped.has(p.token) ? d.doped.get(p.token) : null, dgAccused: !!(d && d.accusers.has(p.token)) };
  },
};
