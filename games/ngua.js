'use strict';
// CỜ CÁ NGỰA: bàn 4 người, thiếu người thì máy ngồi thế. Chơi cho vui, không cược tiền.
// Ai lập bàn thì cả chợ thấy và bấm vào được trong S.NGUA.WAIT giây; ván đầu thắng trong ngày được thưởng nhỏ.
const core = require('../lib/core');
const P = require('../lib/progress');
const N = require('../public/ngua-rules.js');
const { S, players, now, toast, toastAll, fmt, playing } = core;
const C = S.NGUA;

const HOP = 115, END = 90000, MAX_ROLL = 1200;
const tables = new Set(), of = new Map(); // mã người chơi -> bàn
let shoutAt = 0;
const who = (x) => (x.tk ? players.get(x.tk) : null);
const live = (x) => { const p = who(x); return !!(p && p.ws); };
const seatOf = (g, p) => g.seats.findIndex((x) => x.tk === p.token);
const tell = (g, txt, k, not) => g.seats.forEach((x) => { const p = who(x); if (p && p !== not) toast(p, txt, k); });
function drop(g) { tables.delete(g); for (const x of g.seats) if (x.tk && of.get(x.tk) === g) of.delete(x.tk); }

function join(p) {
  if (!playing()) return; const cur = of.get(p.token), t = now();
  if (cur) { if (cur.phase !== 'end') return; leaveSeat(cur, p); }
  let g = [...tables].find((q) => q.phase === 'wait' && q.seats.length < 4 && t < q.until);
  if (!g) {
    g = { phase: 'wait', seats: [], until: t + C.WAIT * 1000, n: 0, host: p.token }; tables.add(g);
    if (t >= shoutAt) { shoutAt = t + 300000; toastAll(`🐴 ${p.name} lập bàn cờ cá ngựa, mở 🎪 Vui hội là vào chơi được!`); }
  } else tell(g, `🐴 ${p.name} vào bàn cờ cá ngựa`);
  g.seats.push({ tk: p.token, name: p.name, miss: 0, auto: false }); of.set(p.token, g);
  if (g.seats.length === 4) start(g, t);
}
function start(g, t) {
  const bots = [...C.BOTS]; while (g.seats.length < 4) g.seats.push({ tk: null, name: bots.splice(Math.floor(Math.random() * bots.length), 1)[0], miss: 0, auto: true });
  for (let i = 3; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [g.seats[i], g.seats[j]] = [g.seats[j], g.seats[i]]; }
  Object.assign(g, { phase: 'play', h: N.fresh(C.HORSES), turn: Math.floor(Math.random() * 4), step: 'roll', d: 0, bonus: 0, n: 0, last: null, ready: t + 1200, until: t + 1200 + C.THINK * 1000 });
}
function startNow(p) { const g = of.get(p.token); if (g && g.phase === 'wait' && g.host === p.token) start(g, now()); }
function next(g, t) { // xong một nước: đổ được 1 hoặc 6 thì đi tiếp, tối đa ba lần liền
  if ((g.d === 6 || g.d === 1) && ++g.bonus < 3) { /* giữ lượt */ } else { g.turn = (g.turn + 1) % 4; g.bonus = 0; }
  g.step = 'roll'; g.until = Math.max(t, g.ready) + C.THINK * 1000;
}
function roll(g, t) {
  g.d = 1 + Math.floor(Math.random() * 6); g.n++; g.last = { s: g.turn, d: g.d, k: -1 }; g.ready = t + 900;
  const ms = N.moves(g.h, g.turn, g.d);
  if (g.n >= MAX_ROLL) return finish(g, [0, 1, 2, 3].sort((a, b) => N.score(g.h, b) - N.score(g.h, a))[0], t);
  if (!ms.length) { g.ready = t + 1300; return next(g, t); }
  g.step = 'pick'; g.until = g.ready + C.THINK * 1000;
}
function move(g, k, t) {
  const s = g.turn, from = g.h[s][k], m = N.go(g.h, s, k, g.d); if (!m) return false;
  g.n++; g.last = { s, d: g.d, k, from, to: m.to, kick: m.kick }; g.ready = t + (from < 0 ? 1 : m.to - from) * HOP + (m.kick ? 900 : 350);
  if (m.kick) { const v = g.seats[m.kick[0]], p = who(v); if (p) toast(p, `🐴 ${g.seats[s].name} đá ngựa của bạn về chuồng!`); }
  if (N.won(g.h, s)) finish(g, s, t); else next(g, t); return true;
}
function finish(g, s, t) {
  g.phase = 'end'; g.win = s; g.until = t + END; const w = who(g.seats[s]); if (!w || g.seats[s].auto) return;
  P.track(w, 'ngua_win'); const day = S.vnDay(core.time());
  if (w.username && w.daily.ngua !== day) { w.daily.ngua = day; w.money += C.reward; toast(w, `🐴 Thắng cờ cá ngựa: thưởng ${fmt(C.reward)} (mỗi ngày một lần)`, 'win'); }
  if (g.seats.filter((x) => x.tk).length > 1) toastAll(`🐴 ${w.name} về đích đầu tiên bàn cờ cá ngựa!`);
}
const mine = (p) => { const g = of.get(p.token), t = now(); if (!g || g.phase !== 'play') return null; const s = seatOf(g, p), x = g.seats[s]; if (x.auto) { x.auto = false; toast(p, '🐴 Bạn cầm lại ngựa của mình rồi'); } x.miss = 0; return t < g.ready || g.turn !== s ? null : g; };
function doRoll(p) { const g = mine(p); if (g && g.step === 'roll') roll(g, now()); }
function doGo(p, m) { const g = mine(p); if (g && g.step === 'pick' && Number.isInteger(m.k) && m.k >= 0 && m.k < C.HORSES) move(g, m.k, now()); }
function leaveSeat(g, p) {
  const s = seatOf(g, p); of.delete(p.token); if (s < 0) return;
  if (g.phase === 'wait') { g.seats.splice(s, 1); if (g.host === p.token && g.seats[0]) g.host = g.seats[0].tk; } else if (g.phase === 'play') { g.seats[s] = { ...g.seats[s], tk: null, auto: true, name: g.seats[s].name + ' (máy)' }; tell(g, `🐴 ${p.name} rời bàn, máy đánh thay`); } else g.seats[s] = { ...g.seats[s], tk: null };
  if (!g.seats.some((x) => x.tk)) drop(g);
}
function quit(p) { const g = of.get(p.token); if (g) leaveSeat(g, p); }
function tick(t) {
  for (const g of tables) {
    if (g.phase === 'wait') { for (const x of [...g.seats]) { const p = who(x); if (!p) { g.seats.splice(g.seats.indexOf(x), 1); of.delete(x.tk); } else if (!p.ws) leaveSeat(g, p); } if (!g.seats.length) drop(g); else if (t >= g.until) start(g, t); continue; }
    if (g.phase === 'end') { if (t >= g.until) drop(g); continue; }
    if (!g.seats.some((x) => live(x))) { if (!g.empty) g.empty = t; if (t - g.empty > 60000) drop(g); continue; } g.empty = 0; // ai cũng rớt mạng: chờ một phút
    if (t < g.ready) continue;
    const x = g.seats[g.turn], away = x.auto || !live(x), one = g.step === 'pick' && N.moves(g.h, g.turn, g.d);
    if (!away && t < g.until && !(one && one.length === 1)) continue; // chỉ có một nước thì đi luôn cho nhanh
    if (away && t < g.ready + 350) continue;
    if (!away && t >= g.until && ++x.miss >= 2) { x.auto = true; toast(who(x), '🐴 Bạn nghỉ lâu quá, máy đánh thay. Bấm đổ xí ngầu để cầm lại.'); }
    if (g.step === 'roll') roll(g, t); else move(g, N.best(g.h, g.turn, g.d), t);
  }
}
module.exports = {
  tables, of, join, startNow, doRoll, doGo, quit, tick, start, move, roll,
  open() { tables.clear(); of.clear(); shoutAt = 0; },
  handlers: { ng_vao: join, ng_batdau: startNow, ng_do: doRoll, ng_di: doGo, ng_thoi: quit },
  pending() { return 0; },
  pub() { const g = [...tables].find((q) => q.phase === 'wait'); return g ? { n: g.seats.length, left: Math.max(0, Math.ceil((g.until - now()) / 1000)) } : null; },
  me(p) {
    const g = of.get(p.token); if (!g) return { ngua: null }; const t = now(), s = seatOf(g, p), left = Math.max(0, Math.ceil((g.until - t) / 1000)), seats = g.seats.map((x) => ({ n: x.name, m: x.tk ? (x.auto ? 2 : live(x) ? 0 : 3) : 1 }));
    if (g.phase === 'wait') return { ngua: { ph: 'wait', seats, s, left, host: g.host === p.token ? 1 : 0 } };
    return { ngua: { ph: g.phase, seats, s, h: g.h, turn: g.turn, step: g.step, d: g.d, n: g.n, last: g.last, go: t >= g.ready ? 1 : 0, left, win: g.phase === 'end' ? g.win : -1, auto: g.seats[s].auto ? 1 : 0 } };
  },
};
