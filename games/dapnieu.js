'use strict';
// ĐẬP NIÊU ĐẤT: nhìn sân vài giây rồi bịt mắt, đi theo tiếng bà con hô mà đập trúng niêu. Chơi miễn phí, mỗi ngày S.NIEU.LUOT lượt.
// Máy chủ đặt niêu và chọn đồ trong niêu lúc đập, chỉ nhận một cú đập một lượt và kiểm quãng đường có đi kịp không.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, fmt, now, isNum } = core;
const C = S.NIEU, luot = new Map(); // mã người chơi → { at, ds: [[x, y]] }

function dat() { // năm niêu treo trên hai sợi dây, không con nào sát nhau
  const n = C.SO, w = (C.W - 120) / n; return Array.from({ length: n }, (_, i) => [Math.round(60 + w * (i + .5) + core.rnd(-w * .22, w * .22)), Math.round(i % 2 ? core.rnd(150, 185) : core.rnd(62, 95))]);
}
const dung = (p) => P.ensureDay(p).nieu || 0;
function vao(p) {
  if (!playing() || !p.username) return; const t = now(), o = luot.get(p.token); if (o && t - o.at < 1500) return;
  if (dung(p) >= C.LUOT) return toast(p, `Hôm nay bạn chơi đủ ${C.LUOT} lượt rồi, mai đập tiếp nghen`);
  P.ensureDay(p).nieu = dung(p) + 1; const ds = dat(); luot.set(p.token, { at: t, ds }); send(p, { t: 'dn', ds, con: C.LUOT - dung(p) });
}
function dap(p, m) {
  const o = luot.get(p.token); if (!o || !playing()) return; luot.delete(p.token); if (!isNum(m.x) || !isNum(m.y)) return; const t = now() - o.at, xa = Math.hypot(m.x - C.X0, m.y - C.Y0);
  if (t > C.NHIN + C.GIAY * 1000 + 6000 || xa / C.DI * 1000 > t - C.NHIN + 900) return send(p, { t: 'dn', kq: { i: -1, v: 0 }, con: C.LUOT - dung(p) }); // quá giờ, hoặc đi nhanh hơn chân người
  let i = -1, gan = C.R; o.ds.forEach(([x, y], k) => { const d = Math.hypot(m.x - x, m.y - y); if (d <= gan) { gan = d; i = k; } });
  let v = 0, k = ''; if (i >= 0) {
    let r = Math.random(); const q = C.DO.find(([, , w]) => (r -= w) < 0) || C.DO[0]; k = q[0]; v = q[1]; p.money += v; P.track(p, 'nieu');
    if (v >= 200000) toastAll(`🏺 ${p.name} bịt mắt đập trúng niêu có ${fmt(v)}!`);
  }
  send(p, { t: 'dn', kq: { i, k, v }, con: C.LUOT - dung(p) });
}
module.exports = { dat, luot, open() { luot.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { dn: C.LUOT - dung(p) }; }, handlers: { dn_vao: vao, dn_dap: dap } };
