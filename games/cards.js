'use strict';
// SÒNG BÀI: XÌ DÁCH + CÀO 3 LÁ, đấu nhà cái máy. Bài xào ngẫu nhiên, không ai xem trước được.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { underMax } = require('./common');
const { S, players, now, toast, toastAll, inZone, pay, fmt, playing } = core;

const CD_BET = 12000, XD_PLAY = 16000, CAO_PLAY = 9000, CD_RES = 8000;
const KINDS = ['xidach', 'cao'];
const tables = { xidach: null, cao: null };
const rankOf = (c) => (c % 13) + 1; // 1=A … 13=K
function newDeck() {
  const d = [...Array(52).keys()];
  for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
function xdTotal(hand) { // luật Việt: A = 11/10/1 khi 2 lá, 10/1 khi từ 3 lá
  let base = 0, aces = 0;
  for (const c of hand) { const r = rankOf(c); if (r === 1) aces++; else base += Math.min(10, r); }
  const opts = hand.length <= 2 ? [11, 10, 1] : [10, 1];
  let best = null, min = Infinity;
  (function rec(i, sum) {
    if (i === aces) { if (sum <= 21 && (best === null || sum > best)) best = sum; if (sum < min) min = sum; return; }
    for (const o of opts) rec(i + 1, sum + o);
  })(0, base);
  return best !== null ? best : min;
}
function xdEval(hand) {
  const t = xdTotal(hand);
  if (hand.length === 2) {
    const r = hand.map(rankOf);
    if (r[0] === 1 && r[1] === 1) return { rank: 5, t: 21, label: 'Xì bàn' };
    if (r.includes(1) && (r[0] >= 10 || r[1] >= 10)) return { rank: 4, t: 21, label: 'Xì dách' };
  }
  if (t > 21) return { rank: 0, t, label: `Quắc (${t})` };
  if (hand.length === 5) return { rank: 3, t, label: `Ngũ linh (${t})` };
  if (t < 16) return { rank: 1, t, label: `Non (${t})` };
  return { rank: 2, t, label: `${t} điểm` };
}
function xdCompare(p, d) { // >0 thắng xN, <0 thua xN, 0 hoà
  if (p.rank === 0 && d.rank === 0) return 0;
  if (p.rank === 0 || p.rank === 1) return d.rank >= 3 ? -2 : -1;
  if (d.rank === 0) return p.rank >= 3 ? 2 : 1;
  if (p.rank !== d.rank) return p.rank > d.rank ? (p.rank >= 3 ? 2 : 1) : (d.rank >= 3 ? -2 : -1);
  if (p.rank === 2) return p.t === d.t ? (p.t <= 18 ? -1 : 0) : // bằng điểm từ 18 trở xuống thì nhà cái ăn
    p.t > d.t ? 1 : -1;
  if (p.rank === 3) return p.t === d.t ? 0 : p.t < d.t ? 2 : -2; // ngũ linh: ít điểm hơn thắng
  return 0;
}
function caoEval(hand) {
  const rs = hand.map(rankOf);
  if (rs.every((r) => r >= 11)) return { rank: 2, t: 10, label: 'Ba tiên' };
  const t = rs.reduce((s, r) => s + (r >= 10 ? 0 : r), 0) % 10;
  return { rank: 1, t, label: t === 0 ? 'Bù (0 nút)' : `${t} nút` };
}
function caoCompare(p, d) {
  if (p.rank !== d.rank) return p.rank > d.rank ? 3 : -3; // ba tiên: ăn x3, thua cũng x3
  if (p.rank === 2) return 0;
  if (p.t === 0 && d.t === 0) return -1; // cùng bù thì nhà cái ăn (phần lời duy nhất của nhà cái)
  return p.t === d.t ? 0 : p.t > d.t ? 1 : -1;
}
function tblNew(kind) {
  const old = tables[kind];
  tables[kind] = {
    kind, phase: 'bet', until: now() + CD_BET, round: old ? old.round + 1 : 1,
    deck: [], dealer: [], dealerEv: null, seats: new Map(), paid: false,
  };
}
function drawCard(tb) { if (!tb.deck.length) tb.deck = newDeck(); return tb.deck.pop(); }
function cdTable(p, m, needSeat) {
  const tb = tables[m.kind];
  if (!playing() || !tb || !inZone(p, m.kind)) return null;
  if (needSeat && !tb.seats.get(p.token)) return null;
  return tb;
}
function cdBet(p, m) {
  const tb = cdTable(p, m); if (!tb || tb.phase !== 'bet') return;
  const amt = m.amount | 0; if (!S.CHIPS.includes(amt)) return;
  let s = tb.seats.get(p.token);
  if (!underMax(p, s ? s.bet : 0, amt)) return;
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  if (!s) { s = { bet: 0, hand: [], done: false, ev: null, out: null }; tb.seats.set(p.token, s); }
  s.bet += amt;
}
function cdUndo(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'bet') return;
  p.money += tb.seats.get(p.token).bet; tb.seats.delete(p.token);
}
// Ăn x2/x3 thì thua cũng x2/x3, nên lúc chia bài giữ cọc phần có thể thua thêm, hết ván trả lại.
// Không đủ cọc (cược tất tay) thì phần ăn thêm cũng chỉ tới mức cọc: trước đây tất tay chỉ có thể lời thêm chứ không thua thêm.
function holdStake(tb) {
  const more = tb.kind === 'xidach' ? 1 : 2;
  for (const [tk, s] of tb.seats) if (s.hold === undefined) { const p = players.get(tk); s.hold = p ? Math.min(p.money, s.bet * more) : 0; if (p) p.money -= s.hold; }
}
function cdDeal(tb, t) {
  if (!tb.seats.size) { tb.until = t + CD_BET; tb.round++; return; } // chưa ai cược thì chờ tiếp
  tb.deck = newDeck();
  const n = tb.kind === 'xidach' ? 2 : 3;
  for (const s of tb.seats.values()) for (let i = 0; i < n; i++) s.hand.push(drawCard(tb));
  for (let i = 0; i < n; i++) tb.dealer.push(drawCard(tb));
  if (tb.kind === 'xidach') for (const s of tb.seats.values()) if (xdEval(s.hand).rank >= 4) s.done = true;
  holdStake(tb); tb.phase = 'play'; tb.until = t + (tb.kind === 'xidach' ? XD_PLAY : CAO_PLAY);
}
function cdHit(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.kind !== 'xidach' || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token); if (s.done) return;
  s.hand.push(drawCard(tb));
  const ev = xdEval(s.hand);
  if (ev.rank === 0 || s.hand.length >= 5) s.done = true;
  if (ev.rank === 0) toast(p, `💥 Quắc rồi! (${ev.t} điểm)`, 'lose');
}
function cdStand(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.kind !== 'xidach' || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token);
  if (xdTotal(s.hand) < 16) return toast(p, 'Chưa đủ 16 điểm (non), phải rút thêm!');
  s.done = true;
}
function cdShowdown(tb, t) {
  const xd = tb.kind === 'xidach'; holdStake(tb);
  if (xd) {
    for (const s of tb.seats.values()) while (xdTotal(s.hand) < 16 && s.hand.length < 5) s.hand.push(drawCard(tb));
    const d = tb.dealer;
    if (xdEval(d).rank < 4) {
      while (d.length < 5) {
        const tt = xdTotal(d);
        if (tt > 21) break;
        if (tt <= 16) d.push(drawCard(tb)); else break;
      }
    }
  }
  const dEv = xd ? xdEval(tb.dealer) : caoEval(tb.dealer);
  tb.dealerEv = dEv; board.result(tb.kind, dEv.label);
  for (const [tk, s] of tb.seats) {
    const p = players.get(tk); if (!p) continue;
    s.ev = xd ? xdEval(s.hand) : caoEval(s.hand);
    const k = xd ? xdCompare(s.ev, dEv) : caoCompare(s.ev, dEv);
    let delta;
    const extra = Math.min(s.hold, s.bet * (Math.abs(k) - 1)); // phần nhân thêm, hai chiều như nhau
    if (k > 0) delta = s.bet + extra; else if (k === 0) delta = 0; else delta = -s.bet - extra;
    p.money += s.bet + s.hold + delta;
    s.out = delta;
    const name = xd ? 'Xì dách' : 'Cào';
    toast(p, `🃏 ${name}: ${s.ev.label} vs nhà cái ${dEv.label} → ${delta > 0 ? '+' : ''}${fmt(delta)}`, delta > 0 ? 'win' : delta < 0 ? 'lose' : '');
    if (delta >= S.BIG_WIN) toastAll(`🔥 ${p.name} ăn ${fmt(delta)} của ${S.DEALERS[tb.kind]}!`);
    board.add(tb.kind, s.bet, s.bet + delta); P.round(p, 'cd', delta);
  }
  tb.paid = true; tb.phase = 'result'; tb.until = t + CD_RES;
}
function cdTick(tb, t) {
  if (!tb) return;
  if (tb.phase === 'bet' && t >= tb.until) cdDeal(tb, t);
  else if (tb.phase === 'play') {
    const allDone = tb.kind === 'xidach' && [...tb.seats.values()].every((s) => s.done);
    if (t >= tb.until || allDone) cdShowdown(tb, t);
  } else if (tb.phase === 'result' && t >= tb.until) tblNew(tb.kind);
}
function tblPub(tb, t) {
  if (!tb) return null;
  const res = tb.phase === 'result';
  return {
    phase: tb.phase, left: Math.max(0, tb.until - t), round: tb.round,
    dealer: res ? { cards: tb.dealer, label: tb.dealerEv.label } : { n: tb.dealer.length },
    seats: [...tb.seats].map(([tk, s]) => {
      const p = players.get(tk);
      return { name: p ? p.name : '?', bet: s.bet, n: s.hand.length, done: s.done, cards: res ? s.hand : null, label: res && s.ev ? s.ev.label : null, out: res ? s.out : null };
    }),
  };
}
function tblMe(tb, p) {
  if (!tb) return null;
  const s = tb.seats.get(p.token);
  if (!s) return null;
  const ev = tb.kind === 'xidach' ? xdEval(s.hand) : caoEval(s.hand);
  return { bet: s.bet, hand: s.hand, label: s.hand.length ? ev.label : '', total: tb.kind === 'xidach' ? xdTotal(s.hand) : ev.t, done: s.done, hold: tb.paid ? 0 : s.hold || 0 };
}
const kindOk = (fn) => (p, m) => { if (KINDS.includes(m.kind)) fn(p, m); };

module.exports = {
  zone: 'xidach', // + cao
  tables, KINDS,
  xdTotal, xdEval, xdCompare, caoEval, caoCompare,
  tblNew, cdBet, cdUndo, cdDeal, cdHit, cdStand, cdShowdown, cdTick,
  open() { tables.xidach = tables.cao = null; tblNew('xidach'); tblNew('cao'); },
  tick(t) { cdTick(tables.xidach, t); cdTick(tables.cao, t); },
  handlers: {
    cd_bet: kindOk(cdBet), cd_undo: kindOk(cdUndo), cd_hit: kindOk(cdHit), cd_stand: kindOk(cdStand),
  },
  pending(token) { let sum = 0; for (const k of KINDS) { const tb = tables[k]; if (tb && !tb.paid) { const s = tb.seats.get(token); if (s) sum += s.bet + (s.hold || 0); } } return sum; },
  pub(t) { return { xidach: tblPub(tables.xidach, t), cao: tblPub(tables.cao, t) }; },
  me(p) { return { cards: { xidach: tblMe(tables.xidach, p), cao: tblMe(tables.cao, p) } }; },
};
