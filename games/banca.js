'use strict';
// SẠP BẮN CÁ CỦA ÔNG CƯỜNG: 6 ghế bắn chung một bể. Đạn bao nhiêu trừ bấy nhiêu, hạ được con nào thì ăn đạn × hệ số con đó.
// Máy người chơi tự vẽ đạn bay và báo trúng con nào; hạ được hay không do server quay: xác suất = RTP / hệ số.
// Con nào cũng hoàn vốn trung bình như nhau nên có báo gian "trúng" cũng không lợi hơn. Đạn chưa trúng ai thì được trả lại.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { S, now, toast, toastAll, toastZone, inZone, pay, fmt, playing, send, players } = core;
const C = S.BANCA;

const LIFE = 8000; // đạn sống lâu nhất (ms), quá thì trả tiền lại
const RATE = 8, BURST = 5, MAX_LIVE = 25; // tốc độ bắn: 8 viên/giây, tối đa 25 viên cùng lúc
const FULL = 18; // số cá trong bể
let seats = Array(C.SEATS).fill(null); // { p, live: Map(id đạn → { bet, at }), tok, tokAt, ang, bet }
let fish = new Map(), nextId = 1, spawnAt = 0, bossAt = 0;

const seatOf = (p) => seats.findIndex((s) => s && s.p === p);
const seated = () => seats.filter(Boolean);
const say = (msg, except) => { const str = JSON.stringify(Object.assign({ t: 'bn', now: now() }, msg)); for (const s of seated()) if (s.p !== except) send(s.p, str); };
const seatPub = () => seats.map((s) => (s ? { id: s.p.id, name: s.p.name } : null));

function add(k, t, o = {}) {
  const K = C.FISH[k], y0 = core.rnd(K.y ? K.y[0] : 70, K.y ? K.y[1] : C.H - 150);
  const f = { i: nextId++, k, dir: Math.random() < 0.5 ? 1 : -1, y0, y1: core.clamp(y0 + core.rnd(-90, 90), K.y ? K.y[0] : 60, K.y ? K.y[1] : C.H - 130), a: core.rnd(6, K.wave || 26), w: core.rnd(4, 9), ph: core.rnd(0, 6.28), b: t, d: Math.round(K.d * core.rnd(850, 1150)), ...o };
  for (const q of ['y0', 'y1', 'a', 'w', 'ph']) f[q] = Math.round(f[q] * 10) / 10;
  fish.set(f.i, f); return f;
}
const randomKind = () => { let r = Math.random() * C.FISH.reduce((a, f) => a + f.w, 0); for (let i = 0; i < C.FISH.length; i++) { if (r < C.FISH[i].w) return i; r -= C.FISH[i].w; } return 0; };
function spawn(t) {
  const k = randomKind(), one = add(k, t), out = [one];
  if (C.FISH[k].school) for (let n = 2 + Math.floor(Math.random() * 3), j = 1; j <= n; j++) out.push(add(k, t + j * 420, { dir: one.dir, y0: one.y0 + (j % 2 ? 22 : -22), y1: one.y1 + (j % 2 ? 22 : -22), a: one.a, w: one.w, ph: one.ph, d: one.d })); // đi cả đàn
  return out;
}
function fill(t) { // bể trống mà có người mới ngồi: thả sẵn cá đang bơi dở
  fish.clear(); bossAt = t + 25000; spawnAt = t + 800;
  while (fish.size < FULL) for (const f of spawn(t)) f.b -= Math.round(f.d * core.rnd(0.1, 0.6));
}

function sit(p) {
  if (!playing()) return;
  if (!inZone(p, 'banca')) return toast(p, 'Tới sạp bắn cá của ông Cường mới bắn được!');
  const t = now(); let i = seatOf(p);
  if (i < 0) {
    i = seats.findIndex((s) => !s); if (i < 0) return toast(p, `Bể đang đủ ${C.SEATS} người, chờ xíu nhé!`);
    if (!seated().length) fill(t);
    seats[i] = { p, live: new Map(), tok: BURST, tokAt: t };
    say({ seats: seatPub() }, p);
  }
  send(p, { t: 'bn', now: t, open: i, seats: seatPub(), fish: [...fish.values()] });
}
const refund = (s) => { for (const b of s.live.values()) s.p.money += b.bet; s.live.clear(); };
function leave(p) {
  const i = seatOf(p); if (i < 0) return;
  refund(seats[i]); seats[i] = null;
  say({ seats: seatPub() }); send(p, { t: 'bn', now: now(), close: 1 });
}
function shot(p, m, t = now()) {
  const i = seatOf(p), s = seats[i]; if (!s || !playing()) return;
  const no = (txt) => { send(p, { t: 'bn', now: t, no: m.b }); if (txt) toast(p, txt); };
  if (!Number.isInteger(m.b) || s.live.has(m.b) || !core.isNum(m.a) || !C.BETS.includes(m.bet)) return no();
  s.tok = Math.min(BURST, s.tok + (t - s.tokAt) / 1000 * RATE); s.tokAt = t;
  if (s.tok < 1 || s.live.size >= MAX_LIVE) return no();
  if (!pay(p, m.bet)) return no('Hết tiền mua đạn rồi! Giảm mức đạn hoặc ghé Ông Địa nhé.');
  s.tok--; s.live.set(m.b, { bet: m.bet, at: t });
  if (!s.counted) { s.counted = true; p.stats.games++; }
  say({ shot: [i, Math.round(core.clamp(m.a, -1.5, 1.5) * 1000) / 1000, C.BETS.indexOf(m.bet)] }, p);
}
function hit(p, m, t = now()) {
  const i = seatOf(p), s = seats[i], b = s && s.live.get(m.b); if (!b) return;
  s.live.delete(m.b);
  const f = fish.get(m.f);
  if (!f || t < f.b || t > f.b + f.d + 500) { p.money += b.bet; return; } // cá vừa bị người khác hạ: trả lại đạn
  const K = C.FISH[f.k];
  if (Math.random() >= C.RTP / K.x) { board.add('banca', b.bet, 0); return P.seasonNet(p, -b.bet); }
  const x = K.xs ? core.pick(K.xs) : K.x, win = b.bet * x, net = win - b.bet;
  board.add('banca', b.bet, win); fish.delete(f.i); p.money += win; P.seasonNet(p, net);
  say({ die: f.i, by: i, win, x }); if (x >= 8) board.result('banca', `${K.name} ×${x}`);
  if (net > p.stats.bestWin) p.stats.bestWin = net;
  P.track(p, 'ban_ca'); if (net >= 300000) P.track(p, 'big_win');
  if (net >= S.BIG_WIN) toastAll(`🐟 ${p.name} hạ ${K.name} ở sạp ông Cường, ăn ${fmt(win)}!`, 'big');
  else if (x >= 50) toastZone('banca', `🐟 ${p.name} hạ được ${K.name} ×${x}!`);
}
function tick(t) {
  seats.forEach((s) => {
    if (!s) return;
    if (!s.p.ws || players.get(s.p.id) !== s.p || !inZone(s.p, 'banca')) return leave(s.p); // rời sạp hoặc rớt mạng
    for (const [id, b] of s.live) if (t - b.at > LIFE) { s.live.delete(id); s.p.money += b.bet; }
  });
  if (!seated().length) { if (fish.size) fish.clear(); return; }
  for (const f of fish.values()) if (t > f.b + f.d) fish.delete(f.i);
  const born = [];
  if (t >= bossAt) { bossAt = t + 50000 + Math.random() * 20000; const k = C.FISH.length - 1; born.push(add(k, t)); say({ boss: k }); }
  if (t >= spawnAt && fish.size < FULL) { spawnAt = t + 450; born.push(...spawn(t)); }
  if (born.length) say({ add: born });
}
const pending = (tk) => seats.reduce((a, s) => a + (s && s.p.token === tk ? [...s.live.values()].reduce((x, b) => x + b.bet, 0) : 0), 0);
module.exports = {
  zone: 'banca', sit, leave, shot, hit, tick, pending, fish, seatOf, add, spawn, seats: () => seats, LIFE,
  open() { seats.forEach((s) => s && refund(s)); seats = Array(C.SEATS).fill(null); fish.clear(); },
  handlers: { bn_sit: sit, bn_leave: leave, bn_shot: (p, m) => shot(p, m), bn_hit: (p, m) => hit(p, m) },
  pub() { return { who: seated().map((s) => s.p.name) }; },
  me() { return null; },
};
