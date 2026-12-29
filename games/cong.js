'use strict';
// CỒNG CHIÊNG ở sân nhà rông: ai đứng gần cũng đánh được, người đứng quanh đều nghe. "Nhớ nhịp cồng": già làng đánh một nhịp, đánh lại cho đúng.
// Máy chủ giữ nhịp và kiểm từng tiếng; qua mỗi nhịp có thưởng, nhịp sau dài thêm một tiếng.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, now } = core;
const C = S.CONG, T = S.TILE, hoc = new Map(), last = new Map(); // mã người chơi → { nhip, vt, at }; → lúc đánh tiếng cuối

const gan = (p, d) => Math.hypot(p.x / T - C.X, p.y / T - C.Y) < d;
const dung = (p) => P.ensureDay(p).cong || 0, con = (p) => C.LUOT - dung(p), tieng = () => Math.floor(Math.random() * 5);
function danh(p, m) {
  if (!playing() || !Number.isInteger(m.i) || m.i < 0 || m.i > 4 || !gan(p, C.R + 2)) return; const t = now(); if (t - (last.get(p.token) || 0) < C.NHANH) return; last.set(p.token, t);
  for (const q of core.players.values()) if (q !== p && q.ws && gan(q, C.NGHE)) send(q, { t: 'cg', i: m.i });
  const o = hoc.get(p.token); if (!o) return; if (t - o.at > C.CHO) { hoc.delete(p.token); return send(p, { t: 'cg', het: 1, qua: o.nhip.length - C.DAU, con: con(p) }); }
  if (o.nhip[o.vt] !== m.i) { hoc.delete(p.token); return send(p, { t: 'cg', het: 1, sai: o.nhip[o.vt], qua: o.nhip.length - C.DAU, con: con(p) }); }
  if (++o.vt < o.nhip.length) return;
  p.money += C.THUONG; P.track(p, 'cong'); const qua = o.nhip.length - C.DAU + 1;
  if (qua >= C.TOP) { hoc.delete(p.token); toastAll(`🔔 ${p.name} nhớ trọn bài cồng ${C.TOP} nhịp của già làng!`); return send(p, { t: 'cg', het: 1, qua, con: con(p) }); }
  o.nhip.push(tieng()); o.vt = 0; o.at = t; send(p, { t: 'cg', nhip: o.nhip, qua, con: con(p) });
}
function vao(p) {
  if (!playing() || !p.username) return; if (!gan(p, C.R + 2)) return toast(p, 'Ra dàn cồng chiêng ở sân nhà rông mới học được'); const o = hoc.get(p.token), t = now(); if (o && t - o.at < 1500) return;
  if (con(p) < 1) return toast(p, `Hôm nay bạn học đủ ${C.LUOT} lượt rồi, giờ cứ đánh chơi cho vui nghen`);
  P.ensureDay(p).cong = dung(p) + 1; const n = { nhip: Array.from({ length: C.DAU }, tieng), vt: 0, at: t }; hoc.set(p.token, n); send(p, { t: 'cg', nhip: n.nhip, qua: 0, con: con(p) });
}
module.exports = { hoc, last, open() { hoc.clear(); last.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { cg: con(p) }; }, handlers: { cg_go: danh, cg_hoc: vao } };
