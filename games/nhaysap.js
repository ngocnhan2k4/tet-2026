'use strict';
// NHẢY SẠP ở bản nhà sàn: trò nhịp điệu một mình, mỗi lượt một bài khác. Miễn phí, mỗi ngày S.SAP.LUOT lượt có thưởng.
// Máy chủ soạn bài (nốt nào chân nào), máy khách chơi rồi gửi độ lệch từng nốt; gửi sớm hơn độ dài bài hay sai số nốt thì không tính.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, now, fmt } = core;
const C = S.SAP, T = S.TILE, san = new Map(); // mã người chơi → { bai, at }
const gan = (p) => Math.hypot(p.x / T - C.X, p.y / T - C.Y) < C.R + 2;
const dung = (p) => P.ensureDay(p).sap || 0, con = (p) => C.LUOT - dung(p);
function soan() { // [nhịp (tính bằng nửa phách), chân 0 trái / 1 phải / 2 cả hai, bậc giai điệu]: nửa đầu thưa, nửa sau dày
  const bai = []; let chan = 0, bac = 4;
  for (let b = 0; b < C.PHACH * 2; b++) { const cuoi = b % 16 === 14, chan2 = b % 2 === 0, day = b / (C.PHACH * 2); if (!cuoi && !(chan2 ? Math.random() < .62 + day * .33 : Math.random() < day * .42)) continue; if (b % 16 === 15) continue; if (Math.random() < .78) chan = 1 - chan; bac = core.clamp(bac + core.pick([-2, -1, -1, 1, 1, 2]), 0, 9); bai.push([b, cuoi ? 2 : chan, bac]); }
  return bai.length < 36 ? soan() : bai; // bài quá thưa thì soạn lại
}
const dai = (bai) => bai[bai.length - 1][0] * C.NUA; // ms từ nốt đầu nhịp 0 tới nốt cuối
function vao(p) {
  if (!playing() || !p.username) return; if (!gan(p)) return toast(p, 'Tới sân sạp ở bản nhà sàn mới nhảy được'); const o = san.get(p.token), t = now(); if (o && t - o.at < 1500) return;
  const n = { bai: soan(), at: t }; san.set(p.token, n); send(p, { t: 'ns', bai: n.bai, con: con(p) });
}
function xong(p, m) {
  const o = san.get(p.token), t = now(); if (!o || !Array.isArray(m.d) || m.d.length !== o.bai.length || !m.d.every((x) => Number.isInteger(x) && x >= 0 && x <= 999)) return; san.delete(p.token); if (t - o.at < dai(o.bai) + C.DAU - 400) return;
  const dep = m.d.filter((x) => x <= C.DEP).length, duoc = m.d.filter((x) => x > C.DEP && x <= C.DUOC).length, pt = Math.round((dep + duoc * .6) / m.d.length * 100), co = con(p) > 0; let v = 0;
  if (pt >= 40) { if (co) { P.ensureDay(p).sap = dung(p) + 1; v = Math.round(C.THUONG * pt / 100 / 1000) * 1000; p.money += v; } if (pt >= 70) P.track(p, 'nhay_sap'); if (pt >= 95) toastAll(`🎋 ${p.name} nhảy sạp đều tăm tắp, ${pt} điểm!`, 'big'); }
  if (pt > (p.stats.sapTop || 0)) { p.stats.sapTop = pt; P.checkAch(p); } send(p, { t: 'ns', kq: { pt, dep, duoc, truot: m.d.length - dep - duoc, v }, con: con(p) });
}
module.exports = { san, soan, dai, open() { san.clear(); }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { ns: con(p) }; }, handlers: { ns_vao: vao, ns_xong: xong } };
