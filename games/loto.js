'use strict';
// LÔ TÔ: mỗi vé 3 hàng × 5 số (1–45). Kêu số ngẫu nhiên, ai đủ một hàng trước thì "KINH!" và ăn cả hũ.
// Luôn có đủ vé tối thiểu: thiếu thì khách chợ (máy) mua thêm, nên chơi một mình vẫn được và mọi vé có cơ hội như nhau.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { S, players, now, toast, toastAll, toastZone, inZone, pay, fmt, playing } = core;

const L = S.LOTO, BET = 18000, CALL = 1300, RES = 8000;
const NPC = ['Bà Tám', 'Chú Sáu', 'Dì Ba', 'Cậu Út', 'Ông Bảy', 'Cô Hai', 'Thím Tư', 'Anh Năm'];
const G = { m: null };

function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i + 1);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function newTicket() {
  const nums = shuffled(L.balls).slice(0, L.rows * L.cols), rows = [];
  for (let r = 0; r < L.rows; r++) rows.push(nums.slice(r * L.cols, (r + 1) * L.cols).sort((a, b) => a - b));
  return rows;
}
function ltNew() {
  const old = G.m;
  G.m = { phase: 'bet', until: now() + BET, round: old ? old.round + 1 : 1, tickets: [], balls: [], called: [], pot: 0, winners: [], paid: false };
}
const mine = (tk) => (G.m ? G.m.tickets.filter((x) => x.token === tk) : []);
function ltBuy(p) {
  const m = G.m;
  if (!playing() || !m || m.phase !== 'bet') return;
  if (!inZone(p, 'loto')) return toast(p, 'Lại gần sân lô tô mới mua vé được!');
  if (mine(p.token).length >= L.max) return toast(p, `Mỗi ván tối đa ${L.max} vé`);
  if (!pay(p, L.price)) return toast(p, '💸 Không đủ tiền mua vé!');
  m.tickets.push({ token: p.token, name: p.name, rows: newTicket() });
}
function ltUndo(p) {
  const m = G.m; if (!m || m.phase !== 'bet') return;
  p.money += mine(p.token).length * L.price;
  m.tickets = m.tickets.filter((x) => x.token !== p.token);
}
// Hàng còn thiếu ít số nhất của một vé
const missing = (tk, called) => Math.min(...tk.rows.map((r) => r.filter((n) => !called.includes(n)).length));
function ltTick(t) {
  const m = G.m; if (!m) return;
  if (m.phase === 'bet' && t >= m.until) {
    if (!m.tickets.length) { m.until = t + BET; m.round++; return; } // chưa ai mua vé thì chờ tiếp
    for (let i = 0; m.tickets.length < L.minTickets; i++) m.tickets.push({ token: null, name: NPC[i % NPC.length], rows: newTicket() });
    m.pot = Math.round(m.tickets.length * L.price * L.back);
    m.balls = shuffled(L.balls); m.phase = 'call'; m.until = t + CALL;
    toastZone('loto', `🎤 Lô tô bắt đầu! Hũ ${fmt(m.pot)} với ${m.tickets.length} vé.`);
  } else if (m.phase === 'call' && t >= m.until) {
    m.called.push(m.balls.pop()); m.until = t + CALL;
    m.winners = m.tickets.filter((x) => missing(x, m.called) === 0);
    if (m.winners.length) { m.phase = 'result'; m.until = t + RES; ltPayout(); }
  } else if (m.phase === 'result' && t >= m.until) ltNew();
}
function ltPayout() {
  const m = G.m, share = Math.floor(m.pot / m.winners.length), got = new Map();
  for (const x of m.tickets) if (x.token) got.set(x.token, (got.get(x.token) || 0) - L.price);
  for (const w of m.winners) if (w.token) { const p = players.get(w.token); if (p) p.money += share; got.set(w.token, got.get(w.token) + share); }
  m.paid = true;
  const names = [...new Set(m.winners.map((w) => w.name))].join(', ');
  board.result('loto', `${m.called.length} số`);
  toastZone('loto', `🎉 KINH! ${names} ăn hũ lô tô ${fmt(m.pot)}!`, 'big');
  for (const [tk, net] of got) {
    const p = players.get(tk); if (!p) continue;
    toast(p, `🎱 Lô tô: ${net >= 0 ? '+' : ''}${fmt(net)}`, net > 0 ? 'win' : 'lose');
    if (net >= S.BIG_WIN) toastAll(`🔥 ${p.name} ẵm hũ lô tô ${fmt(net)}!`);
    const paid = m.tickets.filter((x) => x.token === tk).length * L.price; board.add('loto', paid, paid + net); P.round(p, 'loto', net);
  }
}

module.exports = {
  zone: 'loto',
  get m() { return G.m; },
  newTicket, missing, ltNew, ltBuy, ltUndo, ltTick, ltPayout,
  open() { G.m = null; ltNew(); },
  tick(t) { ltTick(t); },
  handlers: { lt_buy: ltBuy, lt_undo: ltUndo },
  pending(token) { return G.m && !G.m.paid ? mine(token).length * L.price : 0; },
  pub(t) {
    const m = G.m; if (!m) return null;
    const by = new Map(); for (const x of m.tickets) by.set(x.name, (by.get(x.name) || 0) + 1);
    const near = m.phase === 'call' ? m.tickets.filter((x) => missing(x, m.called) === 1).length : 0;
    return {
      phase: m.phase, left: Math.max(0, m.until - t), round: m.round, called: m.called, n: m.tickets.length, near,
      pot: m.pot || Math.round(Math.max(L.minTickets, m.tickets.length) * L.price * L.back),
      who: [...by].map(([name, n]) => ({ name, n })), winners: m.winners.map((w) => w.name),
    };
  },
  me(p) { return { loto: mine(p.token).map((x) => x.rows) }; },
};
