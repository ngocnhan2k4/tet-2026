'use strict';
// CHỌI TRÂU ở Đồng lúa (quindayne góp ý): chọn một trâu rồi hò cổ vũ, không cược tiền, phe thắng có thưởng nhỏ.
// Tiếng hò tính trung bình theo đầu người của mỗi phe, nên dồn đông một phía không chắc ăn; phong độ trâu ngẫu nhiên mỗi trận.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, toast, toastAll, playing, fmt } = core;

const C = { WAIT: 20000, MAX: 25000, SHOW: 8000, REST: 30000, HO: 240, NEAR: 10, WIN: 30000, JOIN: 10000, MIN_HO: 20, PER_DAY: 3, PUSH: 3, CROWD: 7, LULL: 4000 };
const NAMES = ['Trâu Đỏ', 'Trâu Xanh'];
const idle = () => ({ ph: 'idle', until: 0, fans: [], pos: 0, win: -1, form: [0, 0] });
let d = idle();

const near = (p) => { const s = S.V.SPOT_GO.dong; return Math.hypot(p.x / S.TILE - s.x, p.y / S.TILE - s.y) < C.NEAR; };
// còn hò thật: có mặt, đang nối mạng và vừa hò trong vài giây; người rớt mạng hay đứng im không kéo phe mình xuống
const live = (f, t) => !!f.p.ws && near(f.p) && t - Math.max(f.last, d.from || 0) < C.LULL;
const fan = (p) => d.fans.find((f) => f.id === p.id);
const sideOf = (m) => (m && m.side === 1 ? 1 : 0);
function join(p, side) {
  const f = fan(p); if (f) { f.side = side; return; }
  d.fans.push({ id: p.id, side, ho: 0, last: 0, p }); toast(p, `📣 Bạn cổ vũ ${NAMES[side]}, chờ trống đánh!`);
}
function openMatch(p, m) {
  if (!playing() || !near(p)) return toast(p, 'Ra Đồng lúa mới mở hội chọi trâu được');
  if (d.ph === 'cho') return join(p, sideOf(m));
  if (d.ph !== 'idle') return toast(p, 'Đang có trận, chờ chút nghen');
  d = { ...idle(), ph: 'cho', until: core.now() + C.WAIT }; join(p, sideOf(m));
  toastAll(`🐃 ${p.name} mở hội chọi trâu ở Đồng lúa, ${C.WAIT / 1000} giây nữa vào trận!`);
}
function choose(p, m) { // vào phe hoặc đổi phe trước giờ đánh
  if (d.ph !== 'cho' || !playing()) return;
  if (!near(p)) return toast(p, 'Ra Đồng lúa mới cổ vũ được');
  join(p, sideOf(m));
}
function cheer(p) {
  const f = d.ph === 'dau' && fan(p), t = core.now(); if (!f || t - f.last < C.HO) return;
  f.last = t; f.ho++;
  const n = d.fans.filter((x) => x === f || (x.side === f.side && live(x, t))).length;
  d.pos += (f.side ? -1 : 1) * (C.PUSH / n); // pos dương: Trâu Đỏ đang lấn
  if (Math.abs(d.pos) >= 100) finish();
}
function finish() {
  d.pos = Math.max(-100, Math.min(100, d.pos)); d.win = d.pos > 0 ? 0 : d.pos < 0 ? 1 : (Math.random() < .5 ? 0 : 1);
  d.ph = 'xong'; d.until = core.now() + C.SHOW;
  for (const f of d.fans) {
    const p = f.p; if (f.ho < C.MIN_HO) continue; // đứng xem không hò thì không có thưởng
    const day = P.ensureDay(p), won = f.side === d.win;
    if ((day.trau || 0) >= C.PER_DAY) { toast(p, 'Hội vui quá! Hôm nay bạn đã nhận đủ thưởng chọi trâu'); continue; }
    day.trau = (day.trau || 0) + 1; const v = won ? C.WIN : C.JOIN; p.money += v;
    toast(p, won ? `🏆 ${NAMES[d.win]} thắng! +${fmt(v)}` : `📣 Cám ơn đã hò! +${fmt(v)}`, 'win');
  }
  toastAll(`🐃 ${NAMES[d.win]} thắng hội chọi trâu!`);
}
function tick(t, dt) {
  if (d.ph === 'idle') return;
  if (d.ph === 'cho' && t >= d.until) { d.ph = 'dau'; d.from = t; d.until = t + C.MAX; d.form = [Math.random() * 5, Math.random() * 5]; return; }
  if (d.ph === 'dau') {
    const sec = Math.min(.5, dt), has = (s) => d.fans.some((f) => f.side === s && live(f, t));
    // phe không người thì có dân làng hò giúp; thêm phong độ trâu và cú húc bất ngờ
    d.pos += ((has(0) ? 0 : C.CROWD) - (has(1) ? 0 : C.CROWD) + d.form[0] - d.form[1] + (Math.random() - .5) * 30) * sec;
    if (t >= d.until || Math.abs(d.pos) >= 100) finish();
    return;
  }
  if (d.ph === 'xong' && t >= d.until) { d = { ...idle(), ph: 'nghi', until: t + C.REST }; return; }
  if (d.ph === 'nghi' && t >= d.until) d = idle();
}
const pub = (t) => (d.ph === 'idle' ? null : { ph: d.ph, left: Math.max(0, Math.ceil((d.until - t) / 1000)), pos: Math.round(d.pos), win: d.win, fans: d.fans.map((f) => ({ i: f.id, s: f.side, n: f.p.name })) });

module.exports = {
  C, pub, tick,
  get state() { return d; },
  open() { d = idle(); },
  handlers: { ct_mo: openMatch, ct_phe: choose, ct_ho: cheer },
  pending() { return 0; }, me() { return {}; },
};
