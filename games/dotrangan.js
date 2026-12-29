'use strict';
// CHÈO ĐÒ TRÀNG AN: đò trôi theo dòng, người chơi lách đá và vớt sen, giữa đường chui qua hang. Miễn phí, mỗi ngày S.DOTA.LUOT chuyến có thưởng.
// Máy chủ soạn khúc sông; máy khách chèo rồi báo từng vật có chạm không. Gửi sớm hơn độ dài khúc sông, hay chạm hai vật cùng hàng ngang thì không tính.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, now } = core;
const C = S.DOTA, T = S.TILE, san = new Map(); // mã người chơi → { vat, at }
const gan = (p) => Math.hypot(p.x / T - C.X, p.y / T - C.Y) < C.R + 2;
const dung = (p) => P.ensureDay(p).dota || 0, con = (p) => C.LUOT - dung(p);
function soan() { // [cột, luồng nước, 0 sen / 1 đá]: luôn chừa một lối đi, mỗi cột lối đó lệch nhiều nhất một luồng
  const vat = []; let di = 2;
  for (let c = 0; c < C.COT; c++) {
    const truoc = di; if (c % 2 === 0 || Math.random() < .3) di = core.clamp(di + core.pick([-1, -1, 0, 1, 1]), 0, C.LUONG - 1); if (c > 1 && Math.random() < .5) vat.push([c, di, 0]);
    const da = c < 3 ? 0 : Math.random() < .3 + c / C.COT * .55 ? 1 + (Math.random() < c / C.COT * .7 ? 1 : 0) + (Math.random() < c / C.COT * .35 ? 1 : 0) : 0; const trong = [0, 1, 2, 3, 4].filter((l) => l !== di && l !== truoc);
    for (let i = 0; i < da && trong.length; i++) vat.push([c, trong.splice(Math.floor(Math.random() * trong.length), 1)[0], 1]);
  }
  return vat;
}
function vao(p) {
  if (!playing() || !p.username) return; if (!gan(p)) return toast(p, 'Ra bến đò Tràng An mới chèo được'); const o = san.get(p.token), t = now(); if (o && t - o.at < 1500) return;
  const n = { vat: soan(), at: t }; san.set(p.token, n); send(p, { t: 'da', vat: n.vat, con: con(p) });
}
function xong(p, m) {
  const o = san.get(p.token), t = now(); if (!o) return send(p, { t: 'da', mat: 1, con: con(p) }); if (!Array.isArray(m.d) || m.d.length !== o.vat.length || !m.d.every((x) => x === 0 || x === 1)) return; san.delete(p.token); if (t - o.at < C.DAU + C.COT * C.NHIP - 400) return;
  const cot = new Set(); for (let i = 0; i < m.d.length; i++) if (m.d[i]) { if (cot.has(o.vat[i][0])) return; cot.add(o.vat[i][0]); }
  const sen = o.vat.filter((v) => !v[2]).length, hai = o.vat.filter((v, i) => !v[2] && m.d[i]).length, va = o.vat.filter((v, i) => v[2] && m.d[i]).length, pt = Math.max(0, Math.round(hai / Math.max(1, sen) * 100 - va * C.TRU)), co = con(p) > 0; let v = 0;
  if (pt >= 30) { if (co) { P.ensureDay(p).dota = dung(p) + 1; v = Math.round(C.THUONG * pt / 100 / 1000) * 1000; p.money += v; } if (pt >= 60) P.track(p, 'lai_do'); if (pt >= 95) toastAll(`🛶 ${p.name} chèo đò Tràng An khéo như người lái đò, ${pt} điểm!`, 'big'); }
  if (pt > (p.stats.doTop || 0)) { p.stats.doTop = pt; P.checkAch(p); } send(p, { t: 'da', kq: { pt, hai, sen, va, v }, con: con(p) });
}
module.exports = { san, soan, open() { san.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { da: con(p) }; }, handlers: { da_vao: vao, da_xong: xong } };
