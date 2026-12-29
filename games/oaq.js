'use strict';
// Ô ĂN QUAN: đánh với máy (3 mức) hoặc thách người đứng gần. Chỉ đấu trí cho vui, không cược tiền.
// Thắng máy từ mức vừa trở lên thì ván đầu trong ngày được thưởng nhỏ (S.OAQ.reward).
const core = require('../lib/core');
const P = require('../lib/progress');
const R = require('../public/oaq-rules.js');
const { S, players, now, toast, toastAll, near, fmt, playing } = core;

const INVITE = 20000, TURN = 45000, STEP = 170, END = 60000, MAX_PLY = 100;
const games = new Map(); // mã người chơi -> ván (hai người trỏ cùng một ván)
const free = (p) => { const g = games.get(p.token); return !g || g.phase === 'end'; };
const sideOf = (g, p) => (g.b === p.token ? 1 : 0);
const seat = (g, s) => players.get(s ? g.b : g.a);
const nameOf = (g, s) => { const p = (s ? g.b : g.a) && seat(g, s); return p ? p.name : S.OAQ.BOTS[g.lv].name; };
function drop(g) { for (const tk of [g.a, g.b]) if (tk && games.get(tk) === g) games.delete(tk); }
function begin(g, t) { Object.assign(g, { phase: 'play', st: R.fresh(), turn: Math.random() < 0.5 ? 0 : 1, n: 0, last: null, miss: [0, 0], ready: t + 600, until: t + 600 + TURN }); }

function bot(p, m) {
  const lv = m.lv | 0; if (!playing() || !S.OAQ.BOTS[lv]) return;
  if (!free(p)) return toast(p, 'Bạn đang có ván ô ăn quan chưa xong');
  const g = { a: p.token, b: null, lv }; games.set(p.token, g); begin(g, now());
}
function invite(p, m) {
  const q = players.get(m.to); if (!playing() || !q || q === p || !q.ws) return;
  if (!near(p, q, S.RPS_RANGE)) return toast(p, 'Lại gần hơn mới rủ được!');
  if (!free(p)) return toast(p, 'Bạn đang có ván ô ăn quan chưa xong');
  if (!free(q)) return toast(p, `${q.name} đang bận một ván khác`);
  if (now() - (p.lastOaq || 0) < 5000) return toast(p, 'Từ từ, vài giây nữa hãy rủ tiếp');
  p.lastOaq = now(); const g = { a: p.token, b: q.token, lv: -1, phase: 'invite', until: now() + INVITE };
  games.set(g.a, g); games.set(g.b, g); toast(q, `♟️ ${p.name} rủ bạn đánh ô ăn quan!`, 'secret'); toast(p, `♟️ Đã rủ ${q.name}, chờ trả lời nhé`);
}
function answer(p, m) {
  const g = games.get(p.token); if (!g || g.phase !== 'invite') return;
  if (m.ok && p.token === g.b) return begin(g, now());
  drop(g); const o = players.get(p.token === g.a ? g.b : g.a); if (o) toast(o, p.token === g.a ? `${p.name} rút lời rủ` : `${p.name} không đánh ô ăn quan lúc này`);
}
function go(p, m) {
  const g = games.get(p.token), t = now(); if (!g || g.phase !== 'play' || t < g.ready) return;
  const s = sideOf(g, p); if (g.turn !== s || !Number.isInteger(m.i) || (m.dir !== 1 && m.dir !== -1)) return;
  if (R.sideOf(m.i) !== s || !g.st.c[m.i]) return;
  g.miss[s] = 0; move(g, m.i, m.dir, t);
}
function move(g, i, dir, t) {
  const s = g.turn, r = R.sow(g.st, s, i, dir); g.n++;
  g.last = { i, dir, s, got: r.got }; g.ready = t + r.steps.length * STEP + 700; g.turn = 1 - s;
  if (R.over(g.st) || g.n >= MAX_PLY) return end(g, t);
  g.fill = R.refill(g.st, g.turn) ? 1 : 0; g.until = g.ready + TURN;
}
function end(g, t, quit = -1) { // quit: bên bỏ cuộc
  R.settle(g.st); const [a, b] = g.st.cap;
  g.phase = 'end'; g.win = quit >= 0 ? 1 - quit : a === b ? -1 : a > b ? 0 : 1; g.quit = quit; g.until = t + END;
  const w = g.win >= 0 && (g.win ? g.b : g.a) && seat(g, g.win); if (!w) return;
  if (g.lv === 0 || g.n < 6) return; // máy mức dễ, hay bỏ cuộc sớm quá, thì không tính
  if (g.lv > 0 || quit < 0) P.track(w, 'oaq_win'); // hai người thì phải đánh tới hết ván, kẻo rủ nhau bỏ cuộc lấy thưởng nhiệm vụ
  if (g.lv > 0 && w.username && w.daily.oaq !== S.vnDay(core.time())) {
    w.daily.oaq = S.vnDay(core.time()); w.money += S.OAQ.reward; toast(w, `♟️ Thắng ${S.OAQ.BOTS[g.lv].name}: thưởng ${fmt(S.OAQ.reward)} (mỗi ngày một lần)`, 'win');
  }
  if (g.lv < 0) toastAll(`♟️ ${w.name} thắng ${nameOf(g, 1 - g.win)} ván ô ăn quan ${g.st.cap[g.win]}–${g.st.cap[1 - g.win]}!`);
}
function quit(p) {
  const g = games.get(p.token); if (!g) return;
  if (g.phase === 'invite') return answer(p, {});
  if (g.phase === 'play') { const s = sideOf(g, p), o = g.b && seat(g, 1 - s); end(g, now(), s); if (o) toast(o, `♟️ ${p.name} bỏ cuộc, bạn thắng!`, 'win'); }
  games.delete(p.token);
}
function tick(t) {
  for (const g of new Set(games.values())) {
    if (g.phase === 'invite' && t >= g.until) { drop(g); toast(players.get(g.a), 'Không ai trả lời lời rủ đánh ô ăn quan'); continue; }
    if (g.phase === 'end') { if (t >= g.until) drop(g); continue; }
    if (g.phase !== 'play' || t < g.ready) continue;
    if (!g.b && g.turn === 1) { // máy đánh
      if (t < g.ready + 500) continue; // nghĩ một lần thôi, đúng lúc sắp đi
      const ms = R.moves(g.st, 1), wild = g.lv === 0 && Math.random() < 0.6, mv = wild ? core.pick(ms) : R.best(g.st, 1, S.OAQ.BOTS[g.lv].depth).move;
      move(g, mv[0], mv[1], t);
    } else if (t >= g.until) { // hết giờ: đánh thay một nước, hai lần liền thì coi như bỏ cuộc
      const s = g.turn, p = seat(g, s); if (!p || !p.ws || ++g.miss[s] >= 2) { const o = seat(g, 1 - s); if (o && (g.b || s)) toast(o, `♟️ ${nameOf(g, s)} bỏ ván, bạn thắng!`, 'win'); end(g, t, s); continue; }
      const mv = core.pick(R.moves(g.st, s)); toast(p, '♟️ Hết giờ nghĩ, đánh thay bạn một nước'); move(g, mv[0], mv[1], t);
    }
  }
}
module.exports = {
  games, bot, invite, answer, go, quit, tick, begin, end,
  open() { games.clear(); },
  handlers: { oq_bot: bot, oq_inv: invite, oq_ans: answer, oq_go: go, oq_quit: quit },
  pending() { return 0; }, pub() { return null; },
  me(p) {
    const g = games.get(p.token); if (!g) return { oaq: null }; const s = sideOf(g, p), t = now(), left = Math.max(0, Math.ceil((g.until - t) / 1000));
    if (g.phase === 'invite') return { oaq: { ph: 'invite', foe: nameOf(g, 1 - s), out: s === 0, left } };
    return { oaq: { ph: g.phase, foe: nameOf(g, 1 - s), lv: g.lv, s, turn: g.turn, go: t >= g.ready ? 1 : 0, left: t >= g.ready ? left : 0, st: g.st, n: g.n, last: g.last, win: g.phase === 'end' ? (g.win < 0 ? 0 : g.win === s ? 1 : -1) : null, quit: g.quit } };
  },
};
