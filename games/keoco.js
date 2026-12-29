'use strict';
// KÉO CO ở bãi biển: hai đội giật dây theo nhịp "dô ta". Chờ người S.DAY.CHO ms (người mở có thể bắt đầu luôn), thiếu người thì bạn máy 🤖 vào thế cho đủ.
// Mỗi nhịp máy chủ gom lực của từng người (gõ càng đúng nhịp càng mạnh, một nhịp chỉ tính một lần) rồi dời nút đỏ trên dây.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, send, toast, toastAll, playing, players, now } = core;
const C = S.DAY, T = S.TILE;
let tr = null; // { cho: bắt đầu lúc, at: nhịp đầu, nhip, x: -1..1, xong, doi: [[{ p | may, ten, luc, suc }], []] }
const gan = (p) => Math.hypot(p.x / T - C.X, p.y / T - C.Y) < C.R + 3;
const con = (p) => C.LUOT - (P.ensureDay(p).keo || 0);
const ban = () => (tr ? tr.doi.flat().filter((q) => q.p) : []);
const cua = (p) => ban().find((q) => q.p === p);
const doiPub = () => tr.doi.map((d) => d.map((q) => ({ i: q.p ? q.p.id : 0, n: q.ten })));
const say = (m) => { for (const q of ban()) send(q.p, Object.assign({ t: 'kc' }, m)); };
const cho = () => say({ cho: Math.max(0, tr.cho - now()), doi: doiPub(), con: undefined });
const may = (ten) => ({ p: null, ten: '🤖 ' + ten, luc: 0, suc: core.rnd(.56, .7) });
function vao(p, m) {
  if (!playing() || !p.username) return; if (!gan(p)) return toast(p, 'Ra chỗ sợi dây ở bãi biển mới kéo co được'); if (tr && tr.at) return toast(p, '🪢 Đang có trận kéo co, chờ xong trận này nghen');
  const t = now(); if (!tr) { tr = { cho: t + C.CHO, at: 0, nhip: 0, x: 0, xong: 0, doi: [[], []] }; if (t - (p.lastKeo || 0) > 60000 && [...players.values()].filter((q) => q.ws).length > 1) { p.lastKeo = t; toastAll(`🪢 ${p.name} rủ kéo co ở bãi biển, còn ${C.CHO / 1000} giây để vào đội!`); } }
  const co = cua(p), b = m.b === 0 || m.b === 1 ? m.b : tr.doi[0].length <= tr.doi[1].length ? 0 : 1; if (co && tr.doi[b].includes(co)) return cho(); if (tr.doi[b].length >= C.DOI) { if (!co) toast(p, 'Đội này đủ người rồi, qua đội kia nghen'); return; }
  if (co) tr.doi = tr.doi.map((d) => d.filter((q) => q !== co)); tr.doi[b].push(co || { p, ten: p.name, luc: 0, suc: 0 }); cho();
}
function dau(p) { if (tr && !tr.at && cua(p)) batDau(now()); }
function batDau(t) {
  const n = Math.max(C.IT, tr.doi[0].length, tr.doi[1].length), ten = [...C.MAY].sort(() => Math.random() - .5); for (const d of tr.doi) while (d.length < n) d.push(may(ten.pop()));
  tr.at = t + C.DAU; tr.nhip = 0; say({ dau: C.DAU, doi: doiPub() });
}
function keo(p, m) { // d là độ lệch với nhịp gần nhất, tính bằng ms
  const q = cua(p); if (!q || !tr.at || tr.xong || !Number.isInteger(m.d) || m.d < 0 || m.d > C.NHIP) return; const n = Math.round((now() - tr.at) / C.NHIP); if (n < 0 || q.nhip === n) return; q.nhip = n; q.luc = m.d <= C.DEP ? 1 : m.d <= C.DUOC ? .65 : .2;
}
function ra(p) {
  const q = cua(p); if (!q) return; if (tr.xong) return; if (!tr.at) { tr.doi = tr.doi.map((d) => d.filter((z) => z !== q)); if (!ban().length) tr = null; else cho(); return; }
  Object.assign(q, may(C.MAY[Math.floor(Math.random() * C.MAY.length)])); if (!ban().length) tr = null; else say({ doi: doiPub() }); // bỏ giữa trận thì bạn máy vào thế
}
function ket(t) {
  const thang = tr.x < 0 ? 0 : 1; tr.xong = t; tr.doi.forEach((d, b) => { for (const q of d) { if (!q.p) continue; const w = b === thang, co = con(q.p) > 0, v = co ? (w ? C.THANG : C.THUA) : 0; if (co) P.ensureDay(q.p).keo = (P.ensureDay(q.p).keo || 0) + 1; q.p.money += v; if (w) P.track(q.p, 'keo_co'); send(q.p, { t: 'kc', x: tr.x, kq: { w: w ? 1 : 0, v }, con: con(q.p) }); } });
  if (ban().length > 1) toastAll(`🪢 Kéo co ở bãi biển: đội ${thang ? 'Mai Vàng' : 'Đào Đỏ'} thắng (${tr.doi[thang].filter((q) => q.p).map((q) => q.ten).join(', ') || 'toàn bạn máy'})!`); tr = null;
}
function tick(t) {
  if (!tr) return; for (const q of ban()) if (!q.p.ws || players.get(q.p.id) !== q.p || !gan(q.p)) { const p = q.p; ra(p); send(p, { t: 'kc', roi: 1 }); if (!tr) return; }
  if (!tr.at) { if (t >= tr.cho) batDau(t); return; }
  while (tr && t >= tr.at + (tr.nhip + .5) * C.NHIP) { // chốt lực của nhịp vừa qua
    const f = tr.doi.map((d) => d.reduce((a, q) => { const l = q.p ? q.luc : core.clamp(q.suc + core.rnd(-.18, .18), 0, 1); q.luc = 0; return a + l; }, 0) / d.length); tr.nhip++; tr.x = core.clamp(tr.x + (f[1] - f[0]) * C.K, -1, 1); if (Math.abs(tr.x) >= 1 || (tr.nhip >= C.SO && tr.x !== 0) || tr.nhip > C.SO + 5) return ket(t); say({ x: Math.round(tr.x * 1000) / 1000, f: f.map((v) => Math.round(v * 100)) });
  }
}
module.exports = { tran: () => tr, open() { tr = null; }, tick, pending() { return 0; }, pub() { return tr ? { n: ban().length, dang: tr.at ? 1 : 0 } : null; }, me(p) { return { kc: con(p) }; }, handlers: { kc_vao: (p, m) => vao(p, m), kc_dau: dau, kc_keo: (p, m) => keo(p, m), kc_ra: ra } };
