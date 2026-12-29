'use strict';
// CỜ TƯỚNG: mở bàn chờ người vào, hoặc đánh với máy (3 mức). Đấu trí cho vui, không cược tiền.
// Thắng máy mức vừa trở lên thì ván đầu trong ngày được thưởng (S.COT.reward). Luật ở public/cotuong-rules.js.
const core = require('../lib/core');
const P = require('../lib/progress');
const R = require('../public/cotuong-rules.js');
const { S, players, now, toast, toastAll, fmt, playing } = core;
const C = S.COT, ben = (s) => (s ? -1 : 1); // ghế 0 cầm Đỏ (đi trước), ghế 1 cầm Đen

const games = new Map(); let seq = 1;
const free = (p) => { const g = games.get(p.token); return !g || g.phase === 'end'; };
const seat = (g, s) => players.get(g.tk[s]);
const nameOf = (g, s) => { const p = g.tk[s] && seat(g, s); return p ? p.name : g.tk[s] ? 'Người chơi' : C.BOTS[g.lv].name; };
const all = () => new Set(games.values());
function drop(g) { for (const tk of g.tk) if (tk && games.get(tk) === g) games.delete(tk); }
function begin(g, t) { if (Math.random() < .5) g.tk.reverse(); const b = R.fresh(); Object.assign(g, { phase: 'play', b, turn: 0, n: 0, last: 0, im: 0, chk: false, miss: [0, 0], ready: t + 700, until: t + C.TURN, his: [{ k: '0' + R.chep(b), c: false }] }); }
const start = (p, g) => { const old = games.get(p.token); if (old && old.phase === 'wait') drop(old); games.set(p.token, g); return g; };

function bot(p, m) {
  if (!playing() || !Number.isInteger(m.lv) || !C.BOTS[m.lv]) return; if (!free(p)) return toast(p, 'Bạn đang có ván cờ tướng chưa xong');
  begin(start(p, { i: seq++, tk: [p.token, null], lv: m.lv }), now());
}
function open(p) {
  if (!playing()) return; if (!free(p)) return toast(p, 'Bạn đang có ván cờ tướng chưa xong');
  start(p, { i: seq++, tk: [p.token, null], lv: -1, phase: 'wait', until: now() + C.WAIT });
  if (now() - (p.lastCot || 0) > 60000) { p.lastCot = now(); toastAll(`♟️ ${p.name} bày bàn cờ tướng, vào 🎪 Vui hội đánh một ván nào!`); }
}
function join(p, m) {
  const g = [...all()].find((x) => x.i === m.i && x.phase === 'wait'); if (!playing()) return; if (!g) return toast(p, 'Bàn này vừa có người vào rồi');
  if (g.tk[0] === p.token) return; const mine = games.get(p.token); if (mine && mine.phase === 'play') return toast(p, 'Bạn đang có ván cờ tướng chưa xong');
  const chu = seat(g, 0); start(p, g); g.tk[1] = p.token; begin(g, now()); if (chu) toast(chu, `♟️ ${p.name} vào bàn cờ tướng, đánh thôi!`, 'secret');
}
function go(p, m) {
  const g = games.get(p.token), t = now(); if (!g || g.phase !== 'play' || t < g.ready || !Number.isInteger(m.m)) return;
  const s = g.tk.indexOf(p.token); if (g.turn !== s) return; if (!R.legal(g.b, ben(s)).includes(m.m)) return; g.miss[s] = 0; put(g, m.m, t);
}
// lặp lại một thế cờ ba lần: bên nào nước nào cũng chiếu thì thua, còn lại xử hoà
function lap(g) {
  const h = g.his, k = h[h.length - 1].k, at = []; h.forEach((x, i) => { if (x.k === k) at.push(i); }); if (at.length < 3) return null;
  const vong = h.slice(at[at.length - 3] + 1), dai = [0, 1].map((s) => { const x = vong.filter((q) => q.k[0] !== String(s)); return x.length > 0 && x.every((q) => q.c); }); // q.k[0] là bên sắp đi, nên bên vừa đi là bên kia
  return dai[0] !== dai[1] ? (dai[0] ? 1 : 0) : -1;
}
function put(g, m, t) {
  const s = g.turn, an = g.b[m % 100]; g.b = R.after(g.b, m); g.last = m; g.n++; g.im = an ? 0 : g.im + 1; g.an = an; g.turn = 1 - s; g.chk = R.chieu(g.b, ben(g.turn)); if (an) g.his = []; g.his.push({ k: g.turn + R.chep(g.b), c: g.chk });
  if (!R.legal(g.b, ben(g.turn)).length) return end(g, t, s); const l = lap(g); if (l !== null) { g.lap = 1; return end(g, t, l); } if (g.im >= C.IM) return end(g, t, -1);
  g.ready = t + (g.tk[g.turn] ? 0 : 700 + Math.random() * 900); g.until = t + C.TURN;
}
function end(g, t, win, quit = -1) {
  g.phase = 'end'; g.win = win; g.quit = quit; g.until = t + C.END; const w = win >= 0 && g.tk[win] && seat(g, win);
  if (!w || g.lv === 0 || g.n < 12) return; // máy mức dễ, hay bỏ cuộc sớm quá, thì không tính
  if (g.lv > 0 || quit < 0) P.track(w, 'cot_win'); const day = S.vnDay(core.time());
  if (g.lv > 0 && w.username && w.daily.cot !== day) { w.daily.cot = day; w.money += C.reward; toast(w, `♟️ Thắng ${C.BOTS[g.lv].name}: thưởng ${fmt(C.reward)} (mỗi ngày một lần)`, 'win'); }
  if (g.lv < 0) toastAll(`♟️ ${w.name} thắng ${nameOf(g, 1 - win)} một ván cờ tướng sau ${g.n} nước!`); else if (g.lv === 2) toastAll(`♟️ ${w.name} vừa hạ ${C.BOTS[2].name} ở bàn cờ tướng!`);
}
function quit(p) {
  const g = games.get(p.token); if (!g) return;
  if (g.phase === 'play') { const s = g.tk.indexOf(p.token), o = g.tk[1 - s] && seat(g, 1 - s); end(g, now(), 1 - s, s); if (o) toast(o, `♟️ ${p.name} xin thua, bạn thắng!`, 'win'); }
  else if (g.phase === 'wait') return drop(g);
  games.delete(p.token);
}
const may = (g, s, lv) => { const dem = new Map(); for (const h of g.his) dem.set(h.k, (dem.get(h.k) || 0) + 1); const cam = R.legal(g.b, ben(s)).filter((m) => (dem.get((1 - s) + R.chep(R.after(g.b, m))) || 0) >= 2); return R.best(g.b, ben(s), lv, cam); }; // máy tránh đi lại thế cờ đã gặp hai lần
function tick(t) {
  let nghi = false; // mỗi nhịp chỉ cho một bàn máy nghĩ nước khó, khỏi khựng chợ
  for (const g of all()) {
    if (g.phase === 'wait') { const p = seat(g, 0); if (t >= g.until || !p || !p.ws) { drop(g); if (p) toast(p, 'Chưa ai vào bàn cờ tướng, lát nữa bày lại nhé'); } continue; }
    if (g.phase === 'end') { if (t >= g.until) drop(g); continue; }
    if (t < g.ready) continue;
    if (!g.tk[g.turn]) { if (!nghi) { nghi = true; put(g, may(g, g.turn, g.lv), t); } continue; }
    if (t < g.until) continue; // hết giờ: đi thay một nước, hai lần liền thì xử thua
    const s = g.turn, p = seat(g, s); if (!p || !p.ws || ++g.miss[s] >= 2) { const o = g.tk[1 - s] && seat(g, 1 - s); if (o) toast(o, `♟️ ${nameOf(g, s)} bỏ ván, bạn thắng!`, 'win'); end(g, t, 1 - s, s); continue; }
    toast(p, '♟️ Hết giờ nghĩ, đi thay bạn một nước'); put(g, may(g, s, 1), t);
  }
}
module.exports = {
  games, tick, put, end, begin, lap, open() { games.clear(); },
  handlers: { cot_bot: bot, cot_mo: open, cot_vao: join, cot_go: go, cot_thoi: quit }, pending() { return 0; },
  pub() { return [...all()].filter((g) => g.phase === 'wait').map((g) => ({ i: g.i, n: nameOf(g, 0) })); },
  me(p) {
    const g = games.get(p.token); if (!g) return { cot: null }; const s = g.tk.indexOf(p.token), left = Math.max(0, Math.ceil((g.until - now()) / 1000));
    if (g.phase === 'wait') return { cot: { ph: 'wait', i: g.i, left } };
    return { cot: { ph: g.phase, i: g.i, s, foe: nameOf(g, 1 - s), lv: g.lv, turn: g.turn, left: g.phase === 'play' ? left : 0, b: R.chep(g.b), n: g.n, last: g.last, an: g.an || 0, chk: g.chk ? 1 : 0, lap: g.lap ? 1 : 0, win: g.phase !== 'end' ? null : g.win < 0 ? 0 : g.win === s ? 1 : -1, quit: g.quit } };
  },
};
