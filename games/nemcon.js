'use strict';
// NÉM CÒN ở bản nhà sàn: ném quả còn qua vòng trên cây nêu, mỗi lần một chỗ và một ngọn gió khác. Miễn phí, mỗi ngày S.CON.LUOT quả.
// Máy chủ đặt vòng, đặt gió và tính đường bay bằng đúng công thức chung (S.conBay), máy khách chỉ gửi lực ném.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, isNum, now, fmt } = core;
const C = S.CON, T = S.TILE, san = new Map(); // mã người chơi → { x, y, gio, lien: số quả trúng liền, at }
const gan = (p) => Math.hypot(p.x / T - C.X, p.y / T - C.Y) < C.R + 2;
const dung = (p) => P.ensureDay(p).con || 0, con = (p) => C.LUOT - dung(p);
const dat = (lien, t) => ({ x: Math.round(core.rnd(400, 545)), y: Math.round(core.rnd(85, 165)), gio: Math.round(core.rnd(-C.GIO, C.GIO)), lien, at: t, day: S.vnDay(core.time()) }); // chuỗi trúng chỉ tính trong ngày
const pub = (o) => ({ x: o.x, y: o.y, gio: o.gio, lien: o.lien });
function vao(p) {
  if (!playing() || !p.username) return; if (!gan(p)) return toast(p, 'Tới sân bản nhà sàn mới ném còn được');
  if (con(p) < 1) return toast(p, `Hôm nay bạn ném đủ ${C.LUOT} quả rồi, mai lại tới chơi nghen`);
  let o = san.get(p.token); if (!o || o.day !== S.vnDay(core.time())) san.set(p.token, o = dat(0, now())); send(p, { t: 'nc', san: pub(o), con: con(p) });
}
function nem(p, m) {
  const o = san.get(p.token), t = now(); if (o && o.day !== S.vnDay(core.time())) return vao(p); if (!o || !playing() || !isNum(m.vx) || !isNum(m.vy) || con(p) < 1 || t - o.at < 700 || Math.hypot(m.vx, m.vy) > C.LUC * 1.01) return;
  P.ensureDay(p).con = dung(p) + 1; const r = S.conBay(m.vx, m.vy, o), lien = r.ok ? o.lien + 1 : 0, v = r.ok ? C.THUONG + C.THEM * (lien - 1) : 0; if (v) { p.money += v; P.track(p, 'nem_con'); if (lien === C.LUOT) toastAll(`🎯 ${p.name} ném ${lien} quả còn đều qua vòng ở bản nhà sàn!`, 'big'); else if (lien === 3) toastAll(`🎯 ${p.name} ném còn trúng ba quả liền!`); }
  let k = null; if (con(p) > 0) san.set(p.token, k = dat(lien, t)); else san.delete(p.token); send(p, { t: 'nc', kq: { ok: r.ok ? 1 : 0, v, lien }, san: k && pub(k), con: con(p) });
}
module.exports = { san, open() { san.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { nc: con(p) }; }, handlers: { nc_vao: vao, nc_nem: nem } };
