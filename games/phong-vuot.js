'use strict';
// VƯỢT CHƯỚNG NGẠI VẬT: chạy, nhảy qua cầu khỉ, cối xay, pháo lăn, sàn sụt. Rơi xuống ao thì về mốc gần nhất. Ai tới đích trước thắng.
// Vật cản chạy theo giờ của ván nên máy nào cũng thấy như nhau. Máy người chơi tự tính nhảy và va; server soát tốc độ và thứ tự mốc.
const Ch = require('./phong-chay'), { VUOT: V } = require('../public/tro-luat');
const T = { k: 'vuot', min: 1, max: 8, du: 6, may: true, giuGhe: true };
const X = () => T.X, CHO = 4500;
T.batDau = (r, t) => { r.d = { dau: t + CHO, hetAt: 0 }; r.ng = X().tron(r.ng); r.ng.forEach((n, i) => { Ch.dat(n, (i % 4 - 1.5) * 2.6, 0, -4 + Math.floor(i / 4) * 2, 0); Object.assign(n, { moc: 0, xa: 0, xong: 0, roi: 0, m: { z: n.p[2], x: n.p[0], gioi: .74 + Math.random() * .16, nghi: 0, y: 0 } }); }); };
const hang = (r) => [...r.ng].sort((a, b) => (a.xong || 1e15) - (b.xong || 1e15) || b.xa - a.xa);
function toi(r, n, t) { const z = n.p[2]; if (n.xong) return; const m = V.moc(z); if (m > n.moc + 1) return; n.moc = Math.max(n.moc, m); n.xa = Math.max(n.xa, z); if (z >= V.DAI - 8 && n.moc === V.MOC.length - 1) { n.xong = t; const h = hang(r).indexOf(n) + 1; X().bao(r, { a: 've', i: n.i, h, ms: t - r.d.dau }); if (!r.d.hetAt && n.tk) { r.d.hetAt = t + 45000; r.het = r.d.hetAt; X().gui(r); } } }
T.lenh = (r, n, m, t) => {
  if (m.a !== 'vt' || t < r.d.dau) return; const cu = n.p; if (m.v === 1 && Array.isArray(m.p)) { const z = V.MOC[n.moc]; n.p = [0, 0, z + 1, 0]; n.pAt = t; n.roi++; return X().bao(r, { a: 'roi', i: n.i }); } // rơi xuống ao: về mốc
  if (!Ch.nhan(X(), r, n, m, t, 13)) return; if (V.moc(n.p[2]) > n.moc + 1) { n.p = cu; return; } toi(r, n, t);
};
const NGUY = [[14, 24], [33, 47.5], [58.5, 72], [78.5, 85], [86, 100], [109.5, 125], [127, 135], [138, 150]]; // khúc khó: máy canh giờ rồi mới chạy, thỉnh thoảng hụt chân
function vuaSuc(r, n) { // bạn máy bỏ xa người chơi đi đầu thì chậm lại; trò không cược, luật có ghi
  const s = r.ng.filter((q) => q.tk && !q.xong).map((q) => q.xa); return s.length ? Math.max(.35, Math.min(1, 1 - (n.m.z - Math.max(...s) - 10) * .02)) : 1;
}
function chay(r, n, t, dt) {
  const m = n.m; if (n.xong) { if (n.p[2] < V.DAI - 3) n.p = [n.p[0], 0, n.p[2] + 4 * dt, 0]; n.st = n.p[2] < V.DAI - 3 ? 1 : 4; return; } if (t < m.nghi) { n.st = 0; return; }
  const k = NGUY.findIndex(([a, b]) => m.z >= a && m.z < b); if (k >= 0 && m.k !== k) { m.k = k; m.nghi = t + 300 + Math.random() * 1500; m.hut = Math.random() < .3 - m.gioi * .16 ? NGUY[k][0] + Math.random() * (NGUY[k][1] - NGUY[k][0]) : 0; return; }
  if (m.hut && m.z > m.hut) { m.hut = 0; m.k = -1; m.z = V.MOC[V.moc(m.z)] + 1; m.x = (Math.random() - .5) * 3; m.nghi = t + 1200; n.p = [m.x, 0, m.z, 0]; n.roi++; return X().bao(r, { a: 'roi', i: n.i }); }
  m.z += V.CHAY * m.gioi * (k >= 0 ? .86 : 1) * vuaSuc(r, n) * dt; let dx = m.x, y = 0; if (k === 0) dx = m.x < 0 ? -2.4 : 2.6; else if (k === 2) { const i = [6, 7, 8].reduce((a, b) => (Math.abs(V.SAN[b][1] - m.z) < Math.abs(V.SAN[a][1] - m.z) ? b : a)); dx = V.san(i, t - r.d.dau)[0]; } else if (k === 5) dx = [-3.4, 0, 3.4][n.i % 3]; else if (k < 0 && Math.random() < dt) dx = (Math.random() - .5) * 6; m.x += Math.max(-6 * dt, Math.min(6 * dt, dx - m.x));
  if (k === 2 || k === 5 || k === 4 || k === 1) { const u = (m.z * .26) % 1; y = Math.sin(u * Math.PI) * 1.2; } n.p = [m.x, y, m.z, 0]; n.st = y > .15 ? 3 : 1; toi(r, n, t);
}
T.tick = (r, t, dt) => {
  const d = r.d; if (t >= d.dau) for (const n of r.ng) if (!n.tk) chay(r, n, t, dt); Ch.phat(X(), r, t); if (t - (d.hAt || 0) > 500) { d.hAt = t; X().bao(r, { a: 'hang', h: hang(r).map((n) => [n.i, Math.round(Math.min(1, Math.max(0, n.xa) / (V.DAI - 8)) * 100), n.xong ? n.xong - d.dau : 0]) }); }
  const that = X().that(r).filter((n) => X().coMat(n)); if ((that.length && that.every((n) => n.xong && t - n.xong > 2500)) || (d.hetAt && t >= d.hetAt) || t - d.dau > V.GIO) { const h = hang(r); X().ket(r, h.map((n, i) => [n, n.tk && (n.xong || n.xa > 60) ? Math.min(2, n.xong ? i : 2) : -1, n.xong ? `${((n.xong - d.dau) / 1000).toFixed(1)} giây` : `${Math.round(Math.min(1, n.xa / (V.DAI - 8)) * 100)}% đường`]), h[0].xong ? `🏃 ${h[0].ten} về đích đầu tiên!` : 'Hết giờ, chưa ai tới đích'); }
};
T.roi = (r, n) => { if (n.m) { n.m.z = n.p[2]; n.m.x = n.p[0]; } };
T.xem = (r, n) => ({ truoc: r.d.dau - Date.now(), vt: r.ng.map((q) => [q.i, ...q.p, 0]), moc: n.moc, xong: n.xong ? 1 : 0 });
module.exports = T;
