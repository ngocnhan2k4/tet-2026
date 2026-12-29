'use strict';
// MÁY GẮP THÚ BÔNG: chơi bằng phiếu quà của sạp bắn cá, mỗi ngày một lượt miễn phí. Kẹp càng gần giữa con thú càng chắc, tỉ lệ công bố ngay trên máy.
// Thú bông để sưu tầm hoặc đổi lại lấy phiếu; đổi lại luôn rẻ hơn tiền lượt nên không ai cày phiếu được.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, send, toast, toastAll, playing, isNum, clamp } = core;
const C = S.GAP, LO = [0, 1, 2].map((c) => C.THU.map((q, i) => (q.c === c ? i : -1)).filter((i) => i >= 0));
const may = new Map(); // mỗi người một thùng: token → { ds: [[loài, x]], ranh: lúc càng rảnh }
const chon = () => core.pick(LO[Math.random() < .5 ? 0 : Math.random() < .64 ? 1 : 2]);
const xep = () => Array.from({ length: C.N }, (_, i) => [chon(), Math.round((C.X0 + (C.X1 - C.X0) * i / (C.N - 1) + core.rnd(-.012, .012)) * 1000) / 1000]);
const clean = (d) => { const a = Array.isArray(d) ? d : []; return C.THU.map((_, i) => (Number.isInteger(a[i]) && a[i] > 0 ? Math.min(a[i], 9999) : 0)); };
const tu = (p) => p.thu || (p.thu = clean());
const con = (p) => Math.max(0, C.FREE - (P.ensureDay(p).gap || 0));
const ok = (p) => playing() && p.username;
const gui = (p, o = {}) => send(p, { t: 'gt', ds: may.get(p.token).ds, thu: tu(p), con: con(p), ve: p.stats.caVe, ...o });
const thung = (p) => { if (!may.has(p.token)) may.set(p.token, { ds: xep(), ranh: 0 }); return may.get(p.token); };
function vao(p, m) { if (!ok(p)) return; const g = thung(p); gui(p, m && isNum(m.l) && g.l === m.l ? { kq: g.kq, l: g.l } : {}); } // m.l: số của lượt chưa nghe kết quả (rớt mạng giữa chừng), có thì kể lại đúng lượt đó
const tyLe = (k, d) => (d >= C.R ? 0 : C.CHAC[C.THU[k].c] * (1 - (d / C.R) ** 2));
function tha(p, m, t = Date.now()) {
  if (!ok(p) || !isNum(m.x)) return; const moiMo = !may.has(p.token), g = thung(p); if (!moiMo && isNum(m.l) && g.l === m.l) return gui(p, { kq: g.kq, l: g.l }); if (moiMo || t < g.ranh) return gui(p, { het: 1, l: m.l }); // máy vừa bày lại thú hoặc càng chưa về chỗ: trả lời luôn, không tính lượt
  const x = clamp(m.x, 0, 1), free = con(p) > 0;
  if (!free && p.stats.caVe < C.GIA) { toast(p, `Một lượt gắp cần ${C.GIA} phiếu quà, bắn cá kiếm thêm nhé`); return gui(p, { het: 1, l: m.l }); }
  if (free) P.ensureDay(p).gap++; else p.stats.caVe -= C.GIA; g.ranh = t + C.NGHI; P.track(p, 'gap');
  let i = -1, d = 9; g.ds.forEach((q, j) => { const z = Math.abs(q[1] - x); if (z < d) { d = z; i = j; } });
  const k = g.ds[i][0], trung = Math.random() < tyLe(k, d), kq = { i, k, x, dinh: d < C.R ? 1 : 0, ok: trung ? 1 : 0, roi: trung ? 1 : Math.round(core.rnd(.25, .9) * 100) / 100 };
  if (trung) { g.ds.splice(i, 1); const T = tu(p), moi = !T[k]; T[k]++; p.stats.thuBong = T.filter(Boolean).length; kq.moi = moi ? 1 : 0; if (moi && C.THU[k].c === 2) toastAll(`🧸 ${p.name} gắp được ${C.THU[k].n} bông to đùng ở máy gắp thú!`); P.checkAch(p); if (g.ds.length < C.IT) g.ds = xep(); }
  else if (kq.dinh) { const q = g.ds[i], a = g.ds[i - 1], b = g.ds[i + 1]; q[1] = Math.round(clamp(q[1] + core.rnd(-.02, .02), a ? a[1] + .05 : C.X0 - .01, b ? b[1] - .05 : C.X1 + .01) * 1000) / 1000; } // rớt lại thì lăn lệch một chút
  g.l = isNum(m.l) ? m.l : null; g.kq = kq; gui(p, { kq, l: g.l });
}
function ban(p, m) { const T = tu(p); if (!ok(p) || !Number.isInteger(m.k) || !C.THU[m.k] || T[m.k] < 2) return; T[m.k]--; p.stats.caVe += C.BAN[C.THU[m.k].c]; thung(p); gui(p); } // chỉ đổi con trùng, con cuối cùng giữ lại trên kệ
module.exports = { clean, tyLe, may, open() { may.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { gt: con(p) }; }, handlers: { gt_vao: vao, gt_tha: tha, gt_ban: ban } };
