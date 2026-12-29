'use strict';
// CỜ CARO: mở bàn chờ người vào, hoặc đánh với máy (3 mức). Đấu trí cho vui, không cược tiền.
// Thắng máy từ mức vừa trở lên thì ván đầu trong ngày được thưởng nhỏ (S.CARO.reward).
const core = require('../lib/core');
const P = require('../lib/progress');
const R = require('../public/caro-rules.js');
const { S, players, now, toast, toastAll, fmt, playing } = core;
const C = S.CARO;

const games = new Map(); let seq = 1; // mã người chơi -> ván (hai người trỏ cùng một ván)
const free = (p) => { const g = games.get(p.token); return !g || g.phase === 'end'; };
const seat = (g, s) => players.get(g.tk[s]);
const nameOf = (g, s) => { const p = g.tk[s] && seat(g, s); return p ? p.name : g.tk[s] ? 'Người chơi' : C.BOTS[g.lv].name; };
const all = () => new Set(games.values());
function drop(g) { for (const tk of g.tk) if (tk && games.get(tk) === g) games.delete(tk); }
function begin(g, t) { Object.assign(g, { phase: 'play', b: R.fresh(), turn: Math.random() < 0.5 ? 0 : 1, n: 0, last: -1, miss: [0, 0], line: null, ready: t + 500, until: t + C.TURN }); }
const start = (p, g) => { const old = games.get(p.token); if (old && old.phase === 'wait') drop(old); games.set(p.token, g); return g; };

function bot(p, m) {
  if (!playing() || !Number.isInteger(m.lv) || !C.BOTS[m.lv]) return; if (!free(p)) return toast(p, 'Bạn đang có ván caro chưa xong');
  begin(start(p, { i: seq++, tk: [p.token, null], lv: m.lv }), now());
}
function open(p) { // mở bàn chờ bạn
  if (!playing()) return; if (!free(p)) return toast(p, 'Bạn đang có ván caro chưa xong');
  start(p, { i: seq++, tk: [p.token, null], lv: -1, phase: 'wait', until: now() + C.WAIT });
  if (now() - (p.lastCaro || 0) > 60000) { p.lastCaro = now(); toastAll(`❌⭕ ${p.name} mở bàn cờ caro, vào 🎪 Vui hội đánh một ván nào!`); }
}
function join(p, m) {
  const g = [...all()].find((x) => x.i === m.i && x.phase === 'wait'); if (!playing()) return; if (!g) return toast(p, 'Bàn này vừa có người vào rồi');
  if (g.tk[0] === p.token) return; const mine = games.get(p.token); if (mine && mine.phase === 'play') return toast(p, 'Bạn đang có ván caro chưa xong');
  start(p, g); g.tk[1] = p.token; begin(g, now()); toast(seat(g, 0), `❌⭕ ${p.name} vào bàn, đánh thôi!`, 'secret');
}
function go(p, m) {
  const g = games.get(p.token), t = now(); if (!g || g.phase !== 'play' || t < g.ready || !Number.isInteger(m.c) || m.c < 0 || m.c >= R.N * R.N) return;
  const s = g.tk.indexOf(p.token); if (g.turn !== s || g.b[m.c]) return; g.miss[s] = 0; put(g, m.c, t);
}
function put(g, c, t) {
  const s = g.turn; g.b[c] = s + 1; g.last = c; g.n++; g.line = R.five(g.b, c); g.ver = 0;
  if (g.line) return end(g, t, s); if (R.full(g.b)) return end(g, t, -1);
  g.turn = 1 - s; g.ready = t + (g.tk[g.turn] ? 0 : 500 + Math.random() * 700); g.until = t + C.TURN;
}
function end(g, t, win, quit = -1) {
  g.phase = 'end'; g.win = win; g.quit = quit; g.until = t + C.END; const w = win >= 0 && g.tk[win] && seat(g, win);
  if (!w || g.lv === 0 || g.n < 9) return; // máy mức dễ, hay bỏ cuộc sớm quá, thì không tính
  if (g.lv > 0 || quit < 0) P.track(w, 'caro_win'); const day = S.vnDay(core.time());
  if (g.lv > 0 && w.username && w.daily.caro !== day) { w.daily.caro = day; w.money += C.reward; toast(w, `❌⭕ Thắng ${C.BOTS[g.lv].name}: thưởng ${fmt(C.reward)} (mỗi ngày một lần)`, 'win'); }
  if (g.lv < 0) toastAll(`❌⭕ ${w.name} thắng ${nameOf(g, 1 - win)} một ván cờ caro sau ${g.n} nước!`);
}
function quit(p) {
  const g = games.get(p.token); if (!g) return;
  if (g.phase === 'play') { const s = g.tk.indexOf(p.token), o = g.tk[1 - s] && seat(g, 1 - s); end(g, now(), 1 - s, s); if (o) toast(o, `❌⭕ ${p.name} bỏ cuộc, bạn thắng!`, 'win'); }
  else if (g.phase === 'wait') return drop(g);
  games.delete(p.token);
}
function tick(t) {
  for (const g of all()) {
    if (g.phase === 'wait') { const p = seat(g, 0); if (t >= g.until || !p || !p.ws) { drop(g); if (p) toast(p, 'Chưa ai vào bàn caro, lát nữa mở lại nhé'); } continue; }
    if (g.phase === 'end') { if (t >= g.until) drop(g); continue; }
    if (t < g.ready) continue;
    if (!g.tk[g.turn]) { put(g, R.best(g.b, g.turn + 1, g.lv), t); continue; } // máy đánh
    if (t < g.until) continue; // hết giờ: đánh thay một nước, hai lần liền thì xử thua
    const s = g.turn, p = seat(g, s); if (!p || !p.ws || ++g.miss[s] >= 2) { const o = g.tk[1 - s] && seat(g, 1 - s); if (o) toast(o, `❌⭕ ${nameOf(g, s)} bỏ ván, bạn thắng!`, 'win'); end(g, t, 1 - s, s); continue; }
    toast(p, '❌⭕ Hết giờ nghĩ, đánh thay bạn một nước'); put(g, R.best(g.b, s + 1, 1), t);
  }
}
module.exports = {
  games, tick, put, end, begin, open() { games.clear(); },
  handlers: { cr_bot: bot, cr_mo: open, cr_vao: join, cr_go: go, cr_thoi: quit }, pending() { return 0; },
  pub() { return [...all()].filter((g) => g.phase === 'wait').map((g) => ({ i: g.i, n: nameOf(g, 0) })); }, // các bàn đang chờ người
  me(p) {
    const g = games.get(p.token); if (!g) return { caro: null }; const s = g.tk.indexOf(p.token), left = Math.max(0, Math.ceil((g.until - now()) / 1000));
    if (g.phase === 'wait') return { caro: { ph: 'wait', i: g.i, left } };
    return { caro: { ph: g.phase, i: g.i, s, foe: nameOf(g, 1 - s), lv: g.lv, turn: g.turn, left: g.phase === 'play' ? left : 0, b: g.b.join(''), n: g.n, last: g.last, line: g.line, win: g.phase !== 'end' ? null : g.win < 0 ? 0 : g.win === s ? 1 : -1, quit: g.quit } };
  },
};
