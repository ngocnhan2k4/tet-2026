'use strict';
// ĐUA THUYỀN ở Bến sông (quindayne góp ý): thi chèo, không cược tiền, thắng có thưởng nhỏ.
// Máy chủ giữ thuyền: nhịp chèo tối đa một cái mỗi CHEO ms, bấm nhanh hơn không tính, nên máy bấm cũng không hơn tay bao nhiêu.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, toast, toastAll, inZone, playing, fmt } = core;

const C = { WAIT: 20000, MAX: 30000, SHOW: 8000, REST: 30000, CHEO: 240, GOAL: 40, SEATS: 6, MIN_BOATS: 3, WIN: 100000, JOIN: 20000, MIN_ROW: 20, PER_DAY: 3 };
const BOTS = ['Chú Tư', 'Cô Ba', 'Anh Hai'];
let d = { ph: 'idle', until: 0, boats: [], win: '' };

const seat = (p) => d.boats.find((b) => b.id === p.id);
const reset = () => { d = { ph: 'idle', until: 0, boats: [], win: '' }; };
const add = (p) => { d.boats.push({ id: p.id, n: p.name, x: 0, rows: 0, last: 0, p }); toast(p, '🚣 Bạn đã lên thuyền, chờ trống đánh!'); };

function openRace(p) {
  if (!playing() || !inZone(p, 'ben')) return toast(p, 'Ra Bến sông mới mở đua thuyền được');
  if (d.ph !== 'idle') return d.ph === 'cho' ? join(p) : toast(p, 'Đang có cuộc đua, chờ chút nghen');
  d = { ph: 'cho', until: core.now() + C.WAIT, boats: [], win: '' }; add(p);
  toastAll(`🚣 ${p.name} mở đua thuyền ở Bến sông, ${C.WAIT / 1000} giây nữa xuất phát!`);
}
function join(p) {
  if (d.ph !== 'cho' || !playing() || seat(p)) return;
  if (!inZone(p, 'ben')) return toast(p, 'Ra Bến sông mới lên thuyền được');
  if (d.boats.length >= C.SEATS) return toast(p, 'Hết thuyền rồi');
  add(p);
}
function row(p) {
  const b = d.ph === 'dua' && seat(p), t = core.now(); if (!b || t - b.last < C.CHEO) return;
  b.last = t; b.rows++; b.x = Math.min(C.GOAL, b.x + 1);
  if (b.x >= C.GOAL) finish();
}
function start(t) {
  for (let i = 0; d.boats.length < C.MIN_BOATS; i++) d.boats.push({ id: -1 - i, n: BOTS[i], x: 0, pace: 2.3 + Math.random() * 1, bot: true }); // nhịp máy: 2,3–3,3 cái mỗi giây, tay nhanh thì thắng được
  d.ph = 'dua'; d.until = t + C.MAX;
}
function finish() {
  const best = d.boats.reduce((a, b) => (b.x > a.x ? b : a));
  d.win = best.x > 0 ? best.n : ''; d.ph = 'xong'; d.until = core.now() + C.SHOW;
  for (const b of d.boats) {
    const p = b.p; if (!p || b.rows < C.MIN_ROW) continue; // ngồi không thì không có thưởng
    const day = P.ensureDay(p), won = b === best;
    if ((day.thuyen || 0) >= C.PER_DAY) { toast(p, won ? '🏆 Về nhất! Hôm nay bạn đã nhận đủ thưởng đua thuyền rồi' : '🚣 Đua vui! Hôm nay đã nhận đủ thưởng'); continue; }
    day.thuyen = (day.thuyen || 0) + 1; const v = won ? C.WIN : C.JOIN; p.money += v;
    toast(p, won ? `🏆 Thuyền bạn về nhất! +${fmt(v)}` : `🚣 Cám ơn đã chèo! +${fmt(v)}`, 'win');
  }
  if (best.p) toastAll(`🏆 ${best.n} thắng đua thuyền!`);
}
function tick(t, dt) {
  if (d.ph === 'idle') return;
  if (d.ph === 'cho' && t >= d.until) return start(t);
  if (d.ph === 'dua') {
    const sec = Math.min(.5, dt); // giây
    for (const b of d.boats) if (b.bot) b.x = Math.min(C.GOAL, b.x + b.pace * sec * (.7 + Math.random() * .6));
    if (t >= d.until || d.boats.some((b) => b.x >= C.GOAL)) finish();
    return;
  }
  if (d.ph === 'xong' && t >= d.until) { d.ph = 'nghi'; d.until = t + C.REST; d.boats = []; return; }
  if (d.ph === 'nghi' && t >= d.until) reset();
}
const pub = (t) => (d.ph === 'idle' ? null : { ph: d.ph, left: Math.max(0, Math.ceil((d.until - t) / 1000)), goal: C.GOAL, win: d.win, boats: d.boats.map((b) => ({ i: b.id, n: b.n, x: Math.round(b.x) })) });

module.exports = {
  C, pub, tick,
  get state() { return d; },
  open() { reset(); },
  handlers: { th_mo: openRace, th_vao: join, th_cheo: row },
  pending() { return 0; }, me() { return {}; },
};
