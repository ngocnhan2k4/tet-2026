'use strict';
// ĐUA CON GIÁP: 6 con giáp đua, cả chợ cược và ném pháo / lì xì phá kèo.
const core = require('../lib/core');
const P = require('../lib/progress');
const { betSummary } = require('./common');
const { S, players, now, rnd, pick, clamp, toast, toastAll, inZone, wearing, pay, fmt, playing } = core;

const R_BET = 15000, R_RES = 7000, R_MAX = 45000;
const ODDS = [2, 3, 4, 5, 6, 8];
const EVENTS = [
  { txt: 'Bị hỏi bao giờ cưới 😩', type: 'back', d: 1500 },
  { txt: 'Mẹ gọi về ăn cơm 🍚', type: 'stun', d: 2000 },
  { txt: 'Được lì xì! 🧧', type: 'boost', d: 1500 },
  { txt: 'Say rượu nếp 🍶', type: 'drunk', d: 2500 },
  { txt: 'Thấy crush 😍', type: 'boost', d: 2000 },
  { txt: 'Giẫm vỏ hạt dưa', type: 'stun', d: 1000 },
  { txt: 'Bị so sánh con nhà người ta', type: 'back', d: 1200 },
];
const G = { race: null };

function raceNew() {
  const t = now(), old = G.race;
  const forms = S.RACERS.map(() => Math.random());
  const order = forms.map((f, i) => i).sort((a, b) => forms[b] - forms[a]);
  const odds = []; order.forEach((ri, k) => { odds[ri] = ODDS[k]; });
  G.race = {
    phase: 'bet', until: t + R_BET, start: 0, round: old ? old.round + 1 : 1,
    racers: S.RACERS.map((r, i) => ({ pos: 0, base: 0.043 + forms[i] * 0.02, odds: odds[i], ev: '', evUntil: 0, st: '', stUntil: 0 })),
    bets: new Map(), winner: -1, paid: false,
  };
}
function raceBet(p, m) {
  const race = G.race;
  if (!playing() || !race || race.phase !== 'bet') return;
  if (!inZone(p, 'race')) return toast(p, 'Lại gần trường đua mới cược được!');
  const r = m.racer | 0, amt = m.amount | 0;
  if (r < 0 || r > 5 || !S.CHIPS.includes(amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  const b = race.bets.get(p.token) || [0, 0, 0, 0, 0, 0];
  b[r] += amt; race.bets.set(p.token, b);
}
function raceUndo(p) {
  const race = G.race;
  if (!race || race.phase !== 'bet') return;
  const b = race.bets.get(p.token); if (!b) return;
  p.money += b.reduce((a, c) => a + c, 0); race.bets.delete(p.token);
}
function setState(r, st, d, ev, t) { r.st = st; r.stUntil = t + d; if (ev) { r.ev = ev; r.evUntil = t + Math.max(d, 1500); } }
function raceItem(p, m) {
  const race = G.race;
  if (!playing() || !race || race.phase !== 'run') return;
  if (!inZone(p, 'race')) return;
  const t = now();
  if (t - p.lastItem < 1200) return;
  const ri = m.racer | 0; if (ri < 0 || ri > 5) return;
  const cost = wearing(p, 'vest') ? S.ITEM_COST / 2 : S.ITEM_COST;
  const r = race.racers[ri];
  if (m.kind === 'phao') {
    if (!pay(p, cost)) return toast(p, 'Không đủ tiền mua pháo!');
    setState(r, 'stun', 1500, `💥 Pháo của ${p.name}`, t);
  } else if (m.kind === 'lixi') {
    if (!pay(p, cost)) return toast(p, 'Không đủ tiền lì xì!');
    setState(r, 'boost', 2000, `🧧 ${p.name} tiếp sức`, t);
  } else return;
  p.lastItem = t;
  P.track(p, 'race_item');
}
function raceTick(t, dt) {
  const race = G.race;
  if (!race) return;
  if (race.phase === 'bet' && t >= race.until) {
    race.phase = 'run'; race.start = t;
    toastAll('🏁 Trường đua: XUẤT PHÁT!');
  } else if (race.phase === 'run') {
    let best = -1, bestPos = 1;
    race.racers.forEach((r, i) => {
      if (r.st && t >= r.stUntil) r.st = '';
      if (!r.st && t - race.start > 1500 && Math.random() < 0.0065) {
        const e = pick(EVENTS); setState(r, e.type, e.d, e.txt, t);
      }
      let mult = rnd(0.55, 1.45);
      if (r.st === 'stun') mult = 0;
      else if (r.st === 'back') mult = -0.6;
      else if (r.st === 'boost') mult *= 1.9;
      else if (r.st === 'drunk') mult = rnd(-0.3, 2.6);
      r.pos = clamp(r.pos + r.base * mult * dt, 0, 1.05);
      if (r.pos >= bestPos) { bestPos = r.pos; best = i; }
    });
    if (best < 0 && t - race.start > R_MAX) {
      best = race.racers.reduce((bi, r, i, a) => (r.pos > a[bi].pos ? i : bi), 0);
    }
    if (best >= 0) {
      race.winner = best; race.phase = 'result'; race.until = t + R_RES;
      racePayout();
    }
  } else if (race.phase === 'result' && t >= race.until) {
    raceNew();
  }
}
function racePayout() {
  const race = G.race;
  const w = race.winner, odds = race.racers[w].odds;
  toastAll(`🏆 ${S.RACERS[w].name} về nhất! (x${odds})`, 'big');
  for (const [token, b] of race.bets) {
    const p = players.get(token); if (!p) continue;
    const total = b.reduce((a, c) => a + c, 0);
    let ret = 0;
    if (b[w]) {
      let profit = b[w] * (odds - 1);
      if (wearing(p, 'khan_dong')) profit *= 1.15;
      ret = Math.round(b[w] + profit);
    }
    p.money += ret;
    const net = ret - total;
    toast(p, `🏇 Đua: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= 600000) toastAll(`🔥 ${p.name} trúng đậm ${fmt(net)} ở trường đua!`);
    P.round(p, 'race', net);
  }
  race.paid = true;
}

module.exports = {
  zone: 'race',
  get race() { return G.race; },
  raceNew, raceBet, raceUndo, raceItem, raceTick, racePayout,
  open() { G.race = null; raceNew(); },
  tick(t, dt) { raceTick(t, dt); },
  handlers: { race_bet: raceBet, race_undo: raceUndo, race_item: raceItem },
  pending(token) { const r = G.race; if (!r || r.paid) return 0; const b = r.bets.get(token); return b ? b.reduce((x, y) => x + y, 0) : 0; },
  pub(t) {
    const race = G.race; if (!race) return null;
    return {
      phase: race.phase, left: race.phase === 'run' ? 0 : Math.max(0, race.until - t), round: race.round, winner: race.winner,
      racers: race.racers.map((r) => ({ pos: +r.pos.toFixed(4), odds: r.odds, ev: r.evUntil > t ? r.ev : '', st: r.st })),
      totals: betSummary(race.bets),
    };
  },
  me(p) { const r = G.race; return { raceBets: r ? r.bets.get(p.token) || null : null }; },
};
