'use strict';
// SÒNG BÀI: XÌ DÁCH + CÀO 3 LÁ, đấu nhà cái máy. Trò bịp: lá trong tay áo, nhìn trộm.
const core = require('../lib/core');
const P = require('../lib/progress');
const { resolveAccuse, sniff } = require('./common');
const { S, players, now, pick, online, toast, toastAll, inZone, pay, fmt, playing } = core;

const CD_BET = 12000, XD_PLAY = 16000, CAO_PLAY = 9000, CD_RES = 9000;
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
  if (p.rank === 2) return p.t === d.t ? 0 : p.t > d.t ? 1 : -1;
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
  if (p.rank !== d.rank) return p.rank > d.rank ? 3 : -1;
  if (p.rank === 2) return 0;
  return p.t === d.t ? 0 : p.t > d.t ? 1 : -1;
}
function tblNew(kind) {
  const old = tables[kind];
  tables[kind] = {
    kind, phase: 'bet', until: now() + CD_BET, round: old ? old.round + 1 : 1,
    deck: [], dealer: [], dealerEv: null, seats: new Map(), cheater: null, rigged: false, accusers: new Set(), paid: false,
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
  if ((s ? s.bet : 0) + amt > S.CARD_MAX_BET) return toast(p, `Tối đa ${fmt(S.CARD_MAX_BET)} mỗi ván`);
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền!');
  if (!s) { s = { bet: 0, hand: [], done: false, sleeve: null, swapped: false, peeks: [], ev: null, out: null }; tb.seats.set(p.token, s); }
  s.bet += amt;
}
function cdUndo(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'bet') return;
  p.money += tb.seats.get(p.token).bet; tb.seats.delete(p.token);
}
function cdDeal(tb, t) {
  if (!tb.seats.size) { tb.until = t + CD_BET; tb.round++; return; } // chưa ai cược thì chờ tiếp
  tb.deck = newDeck();
  const n = tb.kind === 'xidach' ? 2 : 3;
  for (const s of tb.seats.values()) for (let i = 0; i < n; i++) s.hand.push(drawCard(tb));
  for (let i = 0; i < n; i++) tb.dealer.push(drawCard(tb));
  if (tb.kind === 'xidach') for (const s of tb.seats.values()) if (xdEval(s.hand).rank >= 4) s.done = true;
  const seated = [...tb.seats.keys()].map((k) => players.get(k)).filter((p) => p && p.ws);
  const around = online().filter((p) => inZone(p, tb.kind));
  if (seated.length && around.length >= 2 && Math.random() < 0.6) {
    const c = pick(seated);
    tb.seats.get(c.token).sleeve = drawCard(tb);
    tb.cheater = c.token;
    toast(c, '🎴 Bạn có 1 lá giấu trong tay áo! Muốn bịp thì bấm đổi vào bài, không thì thôi.', 'secret');
  }
  tb.phase = 'play'; tb.until = t + (tb.kind === 'xidach' ? XD_PLAY : CAO_PLAY);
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
function cdSwap(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token), i = m.idx | 0;
  if (s.sleeve === null || s.swapped || i < 0 || i >= s.hand.length) return;
  s.hand[i] = s.sleeve; s.sleeve = null; s.swapped = true; tb.rigged = true;
  if (tb.kind === 'xidach') { const ev = xdEval(s.hand); if (ev.rank === 0 || ev.rank >= 4) s.done = true; }
  toast(p, '🤫 Tráo bài xong. Giữ bình tĩnh...', 'secret');
}
function cdPeek(p, m) {
  const tb = cdTable(p, m, true); if (!tb || tb.phase !== 'play') return;
  const s = tb.seats.get(p.token);
  const next = m.target === 'next';
  if (next && tb.kind !== 'xidach') return;
  const i = m.idx | 0;
  if (!next && (i < 0 || i >= tb.dealer.length || s.peeks.some((x) => x.idx === i))) return;
  if (!pay(p, S.PEEK_COST)) return toast(p, `Không đủ ${fmt(S.PEEK_COST)} để nhìn trộm`);
  const catchRate = P.luck(p) === 'daicat' ? 0.2 : 0.3; // quẻ Đại cát: khó bị bắt hơn
  if (Math.random() < catchRate) {
    const fine = Math.min(p.money, s.bet * 2);
    p.money -= fine;
    toastAll(`🚨 ${S.DEALERS[tb.kind]} bắt quả tang ${p.name} nhìn trộm bài! Phạt ${fmt(fine)}`, 'big');
    return;
  }
  if (next) {
    if (!tb.deck.length) tb.deck = newDeck();
    s.peeks = s.peeks.filter((x) => !x.next);
    s.peeks.push({ next: true, card: tb.deck[tb.deck.length - 1] });
  } else s.peeks.push({ idx: i, card: tb.dealer[i] });
  toast(p, '👀 Nhìn trộm trót lọt!', 'secret');
}
function cdShowdown(tb, t) {
  const xd = tb.kind === 'xidach';
  if (xd) {
    for (const s of tb.seats.values()) while (xdTotal(s.hand) < 16 && s.hand.length < 5) s.hand.push(drawCard(tb));
    const d = tb.dealer;
    if (xdEval(d).rank < 4) {
      while (d.length < 5) {
        const tt = xdTotal(d);
        if (tt > 21) break;
        if (tt < 16 || (tt === 16 && Math.random() < 0.5) || (tt === 17 && Math.random() < 0.2)) d.push(drawCard(tb)); else break;
      }
    }
  }
  const dEv = xd ? xdEval(tb.dealer) : caoEval(tb.dealer);
  tb.dealerEv = dEv;
  for (const [tk, s] of tb.seats) {
    const p = players.get(tk); if (!p) continue;
    s.ev = xd ? xdEval(s.hand) : caoEval(s.hand);
    const k = xd ? xdCompare(s.ev, dEv) : caoCompare(s.ev, dEv);
    let delta;
    if (k > 0) { delta = s.bet * k; p.money += s.bet + delta; }
    else if (k === 0) { delta = 0; p.money += s.bet; }
    else {
      delta = -s.bet;
      if (k < -1) { const extra = Math.min(p.money, s.bet * (-k - 1)); p.money -= extra; delta -= extra; }
    }
    s.out = delta;
    const name = xd ? 'Xì dách' : 'Cào';
    toast(p, `🃏 ${name}: ${s.ev.label} vs nhà cái ${dEv.label} → ${delta > 0 ? '+' : ''}${fmt(delta)}`, delta > 0 ? 'win' : delta < 0 ? 'lose' : '');
    if (delta >= 600000) toastAll(`🔥 ${p.name} ăn ${fmt(delta)} của ${S.DEALERS[tb.kind]}!`);
    P.round(p, 'cd', delta);
  }
  tb.paid = true; tb.phase = 'result'; tb.until = t + CD_RES;
  if (tb.rigged) sniff(tb.kind, [tb.cheater], '🕶️ Kính râm đánh hơi được: bàn này có người TRÁO BÀI! Tố ngay!');
}
function cdAccuse(p, m) {
  const tb = cdTable(p, m); if (!tb || tb.phase !== 'result' || tb.accusers.has(p.token) || p.token === tb.cheater && tb.rigged) return;
  if (!pay(p, S.ACCUSE_COST)) return toast(p, `Không đủ ${fmt(S.ACCUSE_COST)} để tố!`);
  tb.accusers.add(p.token);
  toastAll(`🚨 ${p.name} hô ở bàn ${S.ZONES[tb.kind].label}: "CÓ BỊP!"`);
}
function cdTick(tb, t) {
  if (!tb) return;
  if (tb.phase === 'bet' && t >= tb.until) cdDeal(tb, t);
  else if (tb.phase === 'play') {
    const allDone = tb.kind === 'xidach' && [...tb.seats.values()].every((s) => s.done);
    if (t >= tb.until || allDone) cdShowdown(tb, t);
  } else if (tb.phase === 'result' && t >= tb.until) {
    resolveAccuse(tb.rigged, tb.cheater, tb.accusers, 'giấu lá trong tay áo');
    tblNew(tb.kind);
  }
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
    accusers: tb.accusers.size,
  };
}
function tblMe(tb, p) {
  if (!tb) return null;
  const s = tb.seats.get(p.token);
  const base = { accused: tb.accusers.has(p.token) };
  if (!s) return base;
  const ev = tb.kind === 'xidach' ? xdEval(s.hand) : caoEval(s.hand);
  return Object.assign(base, { bet: s.bet, hand: s.hand, label: s.hand.length ? ev.label : '', total: tb.kind === 'xidach' ? xdTotal(s.hand) : ev.t, done: s.done, sleeve: s.sleeve, swapped: s.swapped, peeks: s.peeks });
}
const kindOk = (fn) => (p, m) => { if (KINDS.includes(m.kind)) fn(p, m); };

module.exports = {
  zone: 'xidach', // + cao
  tables, KINDS,
  xdTotal, xdEval, xdCompare, caoEval, caoCompare,
  tblNew, cdBet, cdUndo, cdDeal, cdHit, cdStand, cdSwap, cdPeek, cdShowdown, cdAccuse, cdTick,
  open() { tables.xidach = tables.cao = null; tblNew('xidach'); tblNew('cao'); },
  tick(t) { cdTick(tables.xidach, t); cdTick(tables.cao, t); },
  handlers: {
    cd_bet: kindOk(cdBet), cd_undo: kindOk(cdUndo), cd_hit: kindOk(cdHit), cd_stand: kindOk(cdStand),
    cd_swap: kindOk(cdSwap), cd_peek: kindOk(cdPeek), cd_accuse: kindOk(cdAccuse),
  },
  pending(token) { let sum = 0; for (const k of KINDS) { const tb = tables[k]; if (tb && !tb.paid) { const s = tb.seats.get(token); if (s) sum += s.bet; } } return sum; },
  pub(t) { return { xidach: tblPub(tables.xidach, t), cao: tblPub(tables.cao, t) }; },
  me(p) { return { cards: { xidach: tblMe(tables.xidach, p), cao: tblMe(tables.cao, p) } }; },
};
