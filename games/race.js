'use strict';
// ĐUA CON GIÁP: 6 con giáp đua. Tỉ lệ cược tính từ xác suất thắng thật (mô phỏng trước mỗi lượt).
// Pháo / lì xì chỉ đổi hình con vật trên đường đua: vọt lên rồi khựng lại đúng chừng đó (hoặc ngược lại). Quãng đường thật (pos) và các sự kiện
// ngẫu nhiên không hề bị đụng tới, nên một người hay cả nhóm ném bao nhiêu cũng không đổi được ai thắng.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { underMax, betSummary } = require('./common');
const { S, players, now, rnd, pick, clamp, toast, toastAll, toastZone, inZone, perk, pay, fmt, playing } = core;

const R_BET = 15000, R_RES = 7000, R_MAX = 45000;
const EDGE = 0.92; // trả lại trung bình 92% tiền cược
const MAX_ODDS = 25, SIMS = 900;
const EVENTS = [
  { txt: 'Bị hỏi bao giờ cưới 😩', type: 'back', d: 1500 },
  { txt: 'Mẹ gọi về ăn cơm 🍚', type: 'stun', d: 2000 },
  { txt: 'Được lì xì! 🧧', type: 'boost', d: 1500 },
  { txt: 'Say rượu nếp 🍶', type: 'drunk', d: 2500 },
  { txt: 'Thấy crush 😍', type: 'boost', d: 2000 },
  { txt: 'Giẫm vỏ hạt dưa', type: 'stun', d: 1000 },
  { txt: 'Bị so sánh con nhà người ta', type: 'back', d: 1200 },
];
const EV_PER_SEC = 0.13;
const MEAN = { '': 1, stun: 0, back: -0.6, boost: 1.9, drunk: 1.15 }; // tốc độ trung bình theo trạng thái
const G = { race: null };

// Mô phỏng nhanh (bước 0,25 giây) để ra xác suất thắng của từng con
function winChances(bases, n = SIMS) {
  const wins = bases.map(() => 0), dt = 0.25;
  for (let k = 0; k < n; k++) {
    const pos = bases.map(() => 0), st = bases.map(() => ''), left = bases.map(() => 0);
    for (let t = 0; t < R_MAX / 1000; t += dt) {
      let best = -1, bp = 1;
      for (let i = 0; i < bases.length; i++) {
        if (left[i] > 0) { left[i] -= dt; if (left[i] <= 0) st[i] = ''; }
        if (!st[i] && t > 1.5 && Math.random() < EV_PER_SEC * dt) { const e = pick(EVENTS); st[i] = e.type; left[i] = e.d / 1000; }
        pos[i] = Math.max(0, pos[i] + bases[i] * MEAN[st[i]] * rnd(0.8, 1.2) * dt);
        if (pos[i] >= bp) { bp = pos[i]; best = i; }
      }
      if (best >= 0) { wins[best]++; break; }
    }
  }
  const m = bases.length;
  return wins.map((w) => (w + 2) / (n + 2 * m)); // làm mượt để con yếu không bị tỉ lệ ảo
}
const oddsOf = (p) => clamp(Math.floor((EDGE / p) * 10) / 10, 1.1, MAX_ODDS);

function raceNew() {
  const old = G.race;
  const bases = S.RACERS.map(() => 0.05 + Math.random() * 0.008);
  const odds = winChances(bases).map(oddsOf);
  G.race = {
    phase: 'bet', until: now() + R_BET, start: 0, round: old ? old.round + 1 : 1,
    racers: bases.map((base, i) => ({ pos: 0, base, odds: odds[i], ev: '', evUntil: 0, st: '', stUntil: 0, tr: null, hits: 0 })),
    bets: new Map(), used: new Map(), winner: -1, paid: false,
  };
}
function raceBet(p, m) {
  const race = G.race;
  if (!playing() || !race || race.phase !== 'bet') return;
  if (!inZone(p, 'race')) return toast(p, 'Lại gần trường đua mới cược được!');
  const r = m.racer | 0, amt = m.amount | 0;
  if (r < 0 || r > 5 || !S.CHIPS.includes(amt)) return;
  const b = race.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  if (!underMax(p, b, amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  b[r] += amt; race.bets.set(p.token, b);
}
function raceUndo(p) {
  const race = G.race;
  if (!race || race.phase !== 'bet') return;
  const b = race.bets.get(p.token); if (!b) return;
  p.money += b.reduce((a, c) => a + c, 0); race.bets.delete(p.token);
}
function setState(r, st, d, ev, t) { r.st = st; r.stUntil = t + d; if (ev) { r.ev = ev; r.evUntil = t + Math.max(d, 1500); } }
const trick = (r, t) => (r.tr && t < r.tr.at + r.tr.d1 + r.tr.d2 ? r.tr : null);
function shift(r, t) { // hình đang lệch bao nhiêu so với quãng đường thật vì vừa bị ném
  const k = trick(r, t); if (!k) return 0; const u = t - k.at;
  return k.far * (u < k.d1 ? u / k.d1 : 1 - (u - k.d1) / k.d2);
}
function look(r, t, run) { // con vật trông ra sao trên đường đua
  const k = run ? trick(r, t) : null, one = k && t - k.at < k.d1, off = k ? shift(r, t) : 0;
  return { pos: +(off > 0 ? Math.max(r.pos, Math.min(0.985, r.pos + off)) : Math.max(0, r.pos + off)).toFixed(4), odds: r.odds, ev: k ? k.txt[one ? 0 : 1] : r.evUntil > t ? r.ev : '', st: k ? (one === k.far > 0 ? 'boost' : 'stun') : r.st };
}
function raceItem(p, m) {
  const race = G.race;
  if (!playing() || !race || race.phase !== 'run' || !inZone(p, 'race')) return;
  const t = now(), ri = m.racer | 0;
  if (ri < 0 || ri > 5 || !['phao', 'lixi'].includes(m.kind)) return;
  if (t - p.lastItem < 1200) return toast(p, 'Từ từ, đợi một giây rồi ném tiếp!');
  const used = race.used.get(p.token) || 0, r = race.racers[ri];
  if (used >= S.ITEM_PER_RACE) return toast(p, `Mỗi lượt đua chỉ được ném ${S.ITEM_PER_RACE} món thôi!`);
  if (r.hits >= S.ITEM_PER_RACER) return toast(p, `${S.RACERS[ri].name} bị ném nhiều quá rồi, tha cho nó đi!`);
  if (r.st || trick(r, t)) return toast(p, `${S.RACERS[ri].name} đang bận, chờ chút hoặc ném con khác!`);
  if (race.racers.some((x) => x.pos > S.ITEM_STOP)) return toast(p, 'Sắp tới đích rồi, thôi ném!');
  if (!pay(p, S.ITEM_COST)) return toast(p, 'Không đủ tiền!');
  p.lastItem = t; race.used.set(p.token, used + 1); r.hits++;
  const d = m.kind === 'phao' ? 1300 : 800, up = Math.random() < 0.5;
  const txt = m.kind === 'phao'
    ? [`🧨 ${p.name} ném: hoảng quá chạy vọt!`, 'Hết hồn, đứng thở 😮‍💨', `💥 ${p.name} ném: đứng hình`, 'Hoàn hồn, chạy bù! 💨']
    : [`🧧 ${p.name} lì xì: sung lên!`, 'Dừng lại đếm tiền 🤑', `🧧 ${p.name} lì xì: dừng lại đếm tiền`, 'Có tiền có sức! 💨'];
  const far = 0.9 * r.base * d / 1000; // vọt nhanh gấp 1,9 trong d, rồi đứng yên 0,9 d là về đúng chỗ
  r.tr = up ? { at: t, d1: d, d2: d * 0.9, far, txt: txt.slice(0, 2) } : { at: t, d1: d * 0.9, d2: d, far: -far, txt: txt.slice(2) };
  P.track(p, 'race_item');
}
function raceTick(t, dt) {
  const race = G.race;
  if (!race) return;
  if (race.phase === 'bet' && t >= race.until) {
    race.phase = 'run'; race.start = t;
    toastZone('race', '🏁 Trường đua: XUẤT PHÁT!');
  } else if (race.phase === 'run') {
    let best = -1, bestPos = 1;
    race.racers.forEach((r, i) => {
      if (r.st && t >= r.stUntil) r.st = '';
      if (!r.st && t - race.start > 1500 && Math.random() < EV_PER_SEC * dt) { const e = pick(EVENTS); setState(r, e.type, e.d, e.txt, t); }
      let mult = rnd(0.55, 1.45);
      if (r.st === 'stun') mult = 0;
      else if (r.st === 'back') mult = -0.6;
      else if (r.st === 'boost') mult *= 1.9;
      else if (r.st === 'drunk') mult = rnd(-0.3, 2.6);
      r.pos = clamp(r.pos + r.base * mult * dt, 0, 1.05);
      if (r.pos >= bestPos) { bestPos = r.pos; best = i; }
    });
    if (best < 0 && t - race.start > R_MAX) best = race.racers.reduce((bi, r, i, a) => (r.pos > a[bi].pos ? i : bi), 0);
    if (best >= 0) { race.winner = best; race.phase = 'result'; race.until = t + R_RES; racePayout(); }
  } else if (race.phase === 'result' && t >= race.until) raceNew();
}
function racePayout() {
  const race = G.race;
  const w = race.winner, odds = race.racers[w].odds;
  board.result('race', `${S.RACERS[w].name} ×${odds}`);
  toastZone('race', `🏆 ${S.RACERS[w].name} về nhất! (x${odds})`, 'big');
  for (const [token, b] of race.bets) {
    const p = players.get(token); if (!p) continue;
    const total = b.reduce((a, c) => a + c, 0);
    const khan = b[w] > 0 && perk(p, 'khan_dong') ? Math.round(b[w] * (odds - 1) * S.PERK) : 0, ret = b[w] ? Math.round(b[w] + b[w] * (odds - 1) * (perk(p, 'khan_dong') ? 1 + S.PERK : 1)) : 0;
    p.money += ret;
    const net = ret - total;
    toast(p, `🏇 Đua: ${net >= 0 ? '+' : ''}${fmt(net)}${khan ? ` (khăn đóng cộng ${fmt(khan)})` : ''}`, net > 0 ? 'win' : 'lose');
    if (net >= S.BIG_WIN) toastAll(`🔥 ${p.name} trúng đậm ${fmt(net)} ở trường đua!`);
    board.add('race', total, ret); P.round(p, 'race', net);
  }
  race.paid = true;
}

module.exports = {
  zone: 'race',
  get race() { return G.race; },
  raceNew, raceBet, raceUndo, raceItem, raceTick, racePayout, look, winChances, oddsOf,
  open() { G.race = null; raceNew(); },
  tick(t, dt) { raceTick(t, dt); },
  handlers: { race_bet: raceBet, race_undo: raceUndo, race_item: raceItem },
  pending(token) { const r = G.race; if (!r || r.paid) return 0; const b = r.bets.get(token); return b ? b.reduce((x, y) => x + y, 0) : 0; },
  pub(t) {
    const race = G.race; if (!race) return null;
    return {
      phase: race.phase, left: race.phase === 'run' ? 0 : Math.max(0, race.until - t), round: race.round, winner: race.winner,
      racers: race.racers.map((r) => look(r, t, race.phase === 'run')),
      totals: betSummary(race.bets),
    };
  },
  me(p) { const r = G.race; return { raceBets: r ? r.bets.get(p.token) || null : null, raceUsed: r ? r.used.get(p.token) || 0 : 0 }; },
};
