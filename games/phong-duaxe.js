'use strict';
// ĐUA XE QUANH LÀNG: ba vòng, hộp lì xì ra món (bứt tốc, vỏ chuối, khiên, pháo dí), có đường tắt xuyên vườn chuối.
// Máy người chơi tự lái và báo chỗ; server soát tốc độ, tính vòng, phát món, xét trượt chuối. Xe máy do server lái.
const Ch = require('./phong-chay'), { DUA: D } = require('../public/tro-luat');
const T = { k: 'duaxe', min: 1, max: 6, du: 5, may: true, giuGhe: true };
const X = () => T.X, MON = ['toc', 'chuoi', 'khien', 'phao'], CHO = 4500, ghe = (r, i) => r.ng.find((n) => n.i === i);
T.batDau = (r, t) => {
  r.ng = X().tron(r.ng); r.d = { dau: t + CHO, hop: D.HOP.map(() => 0), chuoi: [], cs: 1, ve: [], hetAt: 0 }; r.het = 0;
  r.ng.forEach((n, i) => { const p = D.o(-4 - Math.floor(i / 2) * 4.5 - (i % 2) * 2, i % 2 ? 2.4 : -2.4); Ch.dat(n, p[0], 0, p[1], p[2]); Object.assign(n, { s: -4 - Math.floor(i / 2) * 4.5 - (i % 2) * 2, k: 0, mon: '', khien: 0, truot: 0, toc: 0, xong: 0, may: { lan: i % 2 ? 2.4 : -2.4, dich: 0, v: 0, gioi: .76 + Math.random() * .19, dung: 0 } }); n.k = ((Math.round(n.s) % D.N) + D.N) % D.N; });
};
const hang = (r) => [...r.ng].sort((a, b) => (a.xong || 1e15) - (b.xong || 1e15) || b.s - a.s);
function truot(r, n, t, vi) { if (t < n.truot + 1500 || n.xong) return; if (n.khien > t) { n.khien = 0; X().bao(r, { a: 'do', i: n.i }); return; } n.truot = t; n.toc = 0; X().bao(r, { a: 'truot', i: n.i, vi }); }
function nhat(r, n, t) { // chạm hộp thì được một món, chạm vỏ chuối thì trượt
  const [x, , z] = n.p; if (!n.mon) for (let i = 0; i < D.HOP.length; i++) if (t >= r.d.hop[i] && Math.hypot(D.HOP[i][0] - x, D.HOP[i][1] - z) < 2.1) { r.d.hop[i] = t + D.HOP_MS; const h = hang(r).indexOf(n) / Math.max(1, r.ng.length - 1), u = Math.random(); n.mon = h < .3 ? (u < .5 ? 'chuoi' : u < .8 ? 'khien' : 'toc') : u < .45 ? 'toc' : u < .7 ? 'phao' : u < .86 ? 'chuoi' : 'khien'; X().bao(r, { a: 'hop', k: i, i: n.i, mon: n.mon }); if (!n.tk) n.may.dung = t + 900 + Math.random() * 3000; break; }
  for (const c of r.d.chuoi) if ((c.ai !== n.i || t - c.t > 900) && Math.hypot(c.x - x, c.z - z) < 1.5) { r.d.chuoi.splice(r.d.chuoi.indexOf(c), 1); X().bao(r, { a: 'hetchuoi', k: c.k }); truot(r, n, t, 'chuoi'); break; }
}
function dung(r, n, t) {
  const m = n.mon; if (!m || n.xong) return; n.mon = ''; if (m === 'toc') n.toc = t + 1700; else if (m === 'khien') n.khien = t + 7000;
  else if (m === 'chuoi') { const a = n.p[3], c = { k: r.d.cs++, x: +(n.p[0] - Math.sin(a) * 2.4).toFixed(2), z: +(n.p[2] - Math.cos(a) * 2.4).toFixed(2), ai: n.i, t }; r.d.chuoi.push(c); if (r.d.chuoi.length > 24) r.d.chuoi.shift(); X().bao(r, { a: 'chuoi', c: [c.k, c.x, c.z] }); }
  else if (m === 'phao') { const h = hang(r), q = h.slice(0, h.indexOf(n)).reverse().find((x) => !x.xong); if (q) r.d.ve.push({ at: t + 1300, i: q.i }); X().bao(r, { a: 'phao', i: n.i, to: q ? q.i : -1 }); return; } X().bao(r, { a: 'dung', i: n.i, mon: m });
}
function tien(r, n, k, t, tat) { const d = D.tienDo(n.k, k, tat); if (d === null) return; n.k = k; n.s += d; if (n.s >= D.N * D.VONG && !n.xong) { n.xong = t; const h = hang(r).indexOf(n) + 1; X().bao(r, { a: 've', i: n.i, h, ms: t - r.d.dau }); if (!r.d.hetAt && n.tk) { r.d.hetAt = t + 40000; r.het = r.d.hetAt; X().gui(r); } } }
T.lenh = (r, n, m, t) => {
  if (m.a === 'vt') { if (t < r.d.dau || n.xong) { if (n.xong) Ch.nhan(X(), r, n, m, t, D.TOC_NHANH * 1.3); return; } if (!Ch.nhan(X(), r, n, m, t, D.TOC_NHANH * 1.25)) return; const [x, , z] = n.p, g = D.gan(x, z, n.k); tien(r, n, g[0], t, D.trongLoi(x, z, 5)); nhat(r, n, t); } else if (m.a === 'dung' && t >= r.d.dau) dung(r, n, t);
};
function vuaSuc(r, n) { // xe máy bỏ xa người chơi đi đầu thì chậm lại, tụt xa thì ráng thêm: ai mới chơi cũng còn đường đuổi. Trò không cược, luật có ghi
  const s = r.ng.filter((q) => q.tk && !q.xong).map((q) => q.s); if (!s.length) return 1; const l = n.s - Math.max(...s); return l > 12 ? Math.max(.72, 1 - (l - 12) * .005) : l < -50 ? 1.07 : 1;
}
function lai(r, n, t, dt) { // xe máy: bám đường, đổi làn né chuối và nhắm hộp
  const b = n.may; if (t < n.truot + 1300) { b.v = Math.max(3, b.v - 40 * dt); } else { const cong = Math.abs(goc(D.o(n.s + 14)[2] - D.o(n.s)[2])), v = D.TOC * b.gioi * (1 - Math.min(.24, cong * .2)) * vuaSuc(r, n) * (t < n.toc ? 1.4 : 1); b.v += Math.max(-30 * dt, Math.min(13 * dt, v - b.v)); }
  if (t > (b.doi || 0)) { b.doi = t + 700 + Math.random() * 1500; b.dich = (Math.random() - .5) * 7; const h = D.HOP.findIndex((q, i) => { const g = D.gan(q[0], q[1], n.k); const d = D.tienDo(n.k, g[0]); return !n.mon && t >= r.d.hop[i] && d > 4 && d < 26; }); if (h >= 0) b.dich = D.gan(...D.HOP[h])[1]; }
  for (const c of r.d.chuoi) { const g = D.gan(c.x, c.z, n.k), d = D.tienDo(n.k, g[0]); if (d !== null && d > 0 && d < 12 && Math.abs(g[1] - b.lan) < 1.6 && !(c.lo && c.lo[n.i])) { if (Math.random() < .3) (c.lo = c.lo || {})[n.i] = 1; else b.dich = g[1] > 0 ? g[1] - 3 : g[1] + 3; } }
  b.lan += Math.max(-3.4 * dt, Math.min(3.4 * dt, b.dich - b.lan)); const s = n.s + b.v * dt, p = D.o(s, b.lan); n.p = [p[0], 0, p[1], p[2]]; n.st = (t < n.toc ? 1 : 0) | (t < n.truot + 1300 ? 2 : 0) | (n.khien > t ? 4 : 0); const k = ((Math.floor(s) % D.N) + D.N) % D.N; if (k !== n.k) tien(r, n, k, t); n.s = s; if (!n.xong) { nhat(r, n, t); if (n.mon && t > b.dung) dung(r, n, t); }
}
const goc = (a) => Math.atan2(Math.sin(a), Math.cos(a));
T.tick = (r, t, dt) => {
  const d = r.d; if (t >= d.dau) for (const n of r.ng) if (!n.tk || (t - n.pAt > 15000 && t - d.dau > 15000 && !X().coMat(n))) { if (n.tk) n.s = Math.max(n.s, n.k); if (n.xong && t - n.xong > 4000) continue; lai(r, n, t, Math.min(.1, dt)); }
  for (const v of [...d.ve]) if (t >= v.at) { d.ve.splice(d.ve.indexOf(v), 1); const q = ghe(r, v.i); if (q) truot(r, q, t, 'phao'); } Ch.phat(X(), r, t);
  if (t - (d.hAt || 0) > 500) { d.hAt = t; X().bao(r, { a: 'hang', h: hang(r).map((n) => [n.i, Math.max(0, Math.min(D.VONG, Math.floor(n.s / D.N) + 1)), n.xong ? n.xong - d.dau : 0]) }); }
  if (X().that(r).filter((n) => X().coMat(n)).every((n) => n.xong) && X().that(r).length && t > Math.max(...X().that(r).map((n) => n.xong)) + 2500 || (d.hetAt && t >= d.hetAt) || t - d.dau > 330000) {
    const h = hang(r); X().ket(r, h.map((n, i) => [n, n.tk && (n.xong || n.s > D.N) ? Math.min(2, i) : -1, n.xong ? giay(n.xong - d.dau) : `${Math.max(0, Math.floor(n.s / D.N))} vòng`]), `🏁 ${h[0].ten} về nhất!`);
  }
};
const giay = (ms) => `${Math.floor(ms / 60000)}:${String((ms / 1000 % 60).toFixed(1)).padStart(4, '0')}`;
T.roi = (r, n) => { if (n.may) { const g = D.gan(n.p[0], n.p[2]); n.may.lan = Math.max(-4, Math.min(4, g[1])); n.may.v = 10; } };
T.xem = (r, n) => ({ truoc: r.d.dau - Date.now(), vt: r.ng.map((q) => [q.i, ...q.p, 0]), hop: r.d.hop.map((q) => Math.max(0, q - Date.now())), chuoi: r.d.chuoi.map((c) => [c.k, c.x, c.z]), mon: n.mon, xong: n.xong ? 1 : 0, s: n.s });
T.hang = hang; T.MON = MON;
module.exports = T;
