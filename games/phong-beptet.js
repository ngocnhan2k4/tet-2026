'use strict';
// BẾP TẾT HỖN LOẠN: cả phòng chung một bếp, lấy đồ, thái, nấu, bày ra đĩa rồi giao cho kịp khách. Nấu quá tay thì cháy bếp.
// Server giữ hết mọi thứ trên quầy; máy người chơi chỉ gửi chỗ đứng và "làm việc với quầy trước mặt".
const Ch = require('./phong-chay'), { BEP: B } = require('../public/tro-luat');
const T = { k: 'beptet', min: 1, max: 4 };
const X = () => T.X, NOI = { O: 'noi', F: 'chao' }, ma = (x, z) => z * B.W + x;
T.batDau = (r, t) => {
  const d = r.d = { q: {}, don: [], ds: 1, diem: 0, giao: 0, hut: 0, dau: t, doi: 1, donAt: t + 1500 }; r.het = t + B.GIO + 3000;
  for (let z = 0; z < B.H; z++) for (let x = 0; x < B.W; x++) { const c = B.MAP[z][x]; if (c === '.') continue; const q = { c, do: null }; if (NOI[c]) q.do = { k: NOI[c], c: [], at: 0, chin: 0, chay: 0 }; if (c === 'E') q.do = { k: 'binh' }; d.q[ma(x, z)] = q; } r.ng.forEach((n, i) => { Ch.dat(n, 3.5 + i * 2, 0, 5.5, 0); n.tay = null; n.viec = null; });
};
const nguyen = (o) => typeof o === 'object' && o && o.k === 'mon';
const mon = (id) => ({ k: 'mon', id }), dia = () => ({ k: 'dia', c: [], mon: '' });
const truoc = (n) => B.truoc(n.p[0], n.p[2], n.p[3]);
const duocNau = (o, k) => o.c.length < 3 && !o.chin && !o.chay && !o.c.includes(k) && Object.values(B.MON).some((m) => m.o === o.k && [...o.c, k].every((x) => m.c.includes(x)));
const duocBay = (o, k) => !o.mon && !o.c.includes(k) && Object.values(B.MON).some((m) => !m.o && [...o.c, k].every((x) => m.c.includes(x)));
function vaoNoi(o, k, t) { o.c.push(k); o.at = B.monTu(o.c, o.k) ? t : 0; } // đủ món mới bắt đầu nấu
function mucRa(noi, d) { const m = B.monTu(noi.c, noi.k); if (!noi.chin || noi.chay || !m || d.c.length || d.mon) return false; d.mon = m; Object.assign(noi, { c: [], at: 0, chin: 0, chay: 0 }); return true; }
function lam(r, n, t) { // một nút cho mọi việc: cầm, đặt, bỏ vào nồi, múc ra đĩa, giao
  const i = truoc(n), d = r.d, q = d.q[i]; if (!q) { return; } const o = q.do, h = n.tay; n.viec = null;
  if (q.lua) { if (h && h.k === 'binh') return; return X().bao(r, { a: 'nhac', s: '🔥 Đang cháy! Lấy bình đỏ dập lửa' }, (x) => x === n); }
  if (q.c === 'S') { if (h && h.k === 'mon') n.tay = null; else if (h && h.k === 'dia') { h.c = []; h.mon = ''; } else if (h && (h.k === 'noi' || h.k === 'chao')) Object.assign(h, { c: [], at: 0, chin: 0, chay: 0 }); else return; return doi(r, 'rac', i); }
  if (q.c === 'G') { if (!h || h.k !== 'dia' || (!h.mon && !B.monTu(h.c, ''))) return X().bao(r, { a: 'nhac', s: 'Cần một đĩa món đã xong' }, (x) => x === n); const m = h.mon || B.monTu(h.c, ''), k = d.don.findIndex((x) => x.m === m); if (k < 0) return X().bao(r, { a: 'nhac', s: `Khách không gọi ${B.MON[m].n}` }, (x) => x === n); const D = d.don.splice(k, 1)[0], v = B.MON[m].d + Math.round(20 * Math.max(0, (D.het - t) / D.dai)); d.diem += v; d.giao++; n.diem += v; n.tay = null; X().bao(r, { a: 'giao', i: n.i, m, v, k: i }); return doi(r); }
  if (h) {
    if (h.k === 'dia' && o && NOI[q.c]) { if (mucRa(o, h)) return doi(r, 'muc', i); return X().bao(r, { a: 'nhac', s: o.chay ? 'Cháy khét rồi, cầm nồi đổ vào thùng rác' : 'Chưa chín, chờ chút' }, (x) => x === n); }
    if (h.k === 'mon' && o && (o.k === 'noi' || o.k === 'chao')) { if (!duocNau(o, h.id)) return X().bao(r, { a: 'nhac', s: B.CAT[h.id] ? 'Thái ra đã nhé' : 'Món này không bỏ vào đây được' }, (x) => x === n); vaoNoi(o, h.id, t); n.tay = null; return doi(r, 'bo', i); }
    if (h.k === 'mon' && o && o.k === 'dia') { if (!duocBay(o, h.id)) return; o.c.push(h.id); n.tay = null; return doi(r, 'dat', i); } if (h.k === 'dia' && o && o.k === 'mon') { if (!duocBay(h, o.id)) return; h.c.push(o.id); q.do = null; return doi(r, 'dat', i); }
    if ((h.k === 'noi' || h.k === 'chao') && o && o.k === 'dia') { if (mucRa(h, o)) return doi(r, 'muc', i); return; } if (o || (B.KHO[q.c] || q.c === 'D')) return; if ((h.k === 'noi' || h.k === 'chao') && NOI[q.c] && NOI[q.c] !== h.k) return; if (NOI[q.c] && h.k !== NOI[q.c]) return; q.do = h; n.tay = null; if (h.at) h.at = t - (h.da || 0); return doi(r, 'dat', i);
  }
  if (B.KHO[q.c] && !o) { n.tay = mon(B.KHO[q.c]); return doi(r, 'cam', i); } if (q.c === 'D' && !o) { n.tay = dia(); return doi(r, 'cam', i); } if (!o) return; if (o.k === 'noi' || o.k === 'chao') o.da = o.at ? (NOI[q.c] ? t - o.at : o.da || 0) : 0; if (q.th) q.th = 0; n.tay = o; q.do = null; doi(r, 'cam', i);
}
function doi(r, a, k) { r.d.doi = 1; if (a) X().bao(r, { a: 'tieng', s: a, k }); }
const goi = (r) => { const d = r.d, t = Date.now(); return { q: Object.entries(d.q).filter(([, q]) => q.do || q.lua || q.th).map(([k, q]) => [+k, q.do && q.do.at ? { ...q.do, u: NOI[q.c] ? t - q.do.at : q.do.da || 0, di: NOI[q.c] ? 1 : 0 } : q.do, q.lua ? 1 : 0, +(q.th || 0).toFixed(2)]), tay: r.ng.map((n) => [n.i, n.tay, n.viec ? n.viec.k : -1]), don: d.don.map((x) => [x.id, x.m, Math.max(0, x.het - t), x.dai]), diem: d.diem, giao: d.giao, hut: d.hut }; };
function gui(r) { r.d.doi = 0; X().bao(r, { a: 'bep', ...goi(r) }); }
T.lenh = (r, n, m, t) => {
  if (m.a === 'vt') { Ch.nhan(X(), r, n, m, t, B.V * 1.9); if (n.viec && truoc(n) !== n.viec.k) { n.viec = null; r.d.doi = 1; } } else if (m.a === 'lam') { if (t - (n.lamAt || 0) < 140) return; n.lamAt = t; lam(r, n, t); }
  else if (m.a === 'thai') { const i = truoc(n), q = r.d.q[i]; if (!q) return; if (n.tay && n.tay.k === 'binh') { if (q.lua) { q.lua -= 1; X().bao(r, { a: 'xit', i: n.i, k: i }); if (q.lua <= 0) { q.lua = 0; if (q.do) Object.assign(q.do, { c: [], at: 0, chin: 0, chay: 0 }); X().bao(r, { a: 'tat', k: i }); } r.d.doi = 1; } else X().bao(r, { a: 'xit', i: n.i, k: i }); return; } if (n.tay) return; if (q.c === 'X' && nguyen(q.do) && B.CAT[q.do.id]) { n.viec = { k: i }; r.d.doi = 1; } }
};
T.tick = (r, t, dt) => {
  const d = r.d; for (const n of r.ng) if (n.viec) { const q = d.q[n.viec.k]; if (!q || !nguyen(q.do) || !B.CAT[q.do.id]) { n.viec = null; d.doi = 1; continue; } q.th = (q.th || 0) + dt * 1000 / B.THAI; if (q.th >= 1) { q.do = mon(B.CAT[q.do.id]); q.th = 0; n.viec = null; X().bao(r, { a: 'tieng', s: 'xong', k: ma(0, 0) }); } if (t - (d.thAt || 0) > 200 || !n.viec) { d.thAt = t; d.doi = 1; } }
  for (const [k, q] of Object.entries(d.q)) { const o = q.do; if (NOI[q.c] && o && o.at) { const u = t - o.at; if (!o.chin && u >= B.NAU) { o.chin = 1; X().bao(r, { a: 'tieng', s: 'chin', k: +k }); d.doi = 1; } else if (o.chin && !o.chay && u >= B.NAU + B.CHAY) { o.chay = 1; q.lua = 6; q.lanAt = t + 7000; X().bao(r, { a: 'chay', k: +k }); d.doi = 1; } } if (q.lua && t >= q.lanAt) { q.lanAt = t + 7000; const ke = [1, -1, B.W, -B.W].map((x) => d.q[+k + x]).filter((x) => x && !x.lua && x.c !== 'E' && x.c !== 'G'); if (ke.length && Object.values(d.q).filter((x) => x.lua).length < 5) { const x = X().ngau(ke); x.lua = 6; x.lanAt = t + 7000; d.doi = 1; } } }
  const con = r.het - t; if (con > 12000 && t >= d.donAt && d.don.length < 5) { const dai = Math.round((62000 - Math.min(16000, (t - d.dau) / 12)) * (r.ng.length === 1 ? 1.4 : 1)), kho = Object.keys(B.MON), dau = t - d.dau < 40000 ? ['goi', 'canh', 'cha', 'kho'] : kho; d.don.push({ id: d.ds++, m: X().ngau(dau), het: t + dai, dai }); d.donAt = t + Math.max(9000, (27000 - (t - d.dau) / 14) / Math.max(1, Math.sqrt(r.ng.length))); d.doi = 1; X().bao(r, { a: 'don' }); }
  for (const x of [...d.don]) if (t >= x.het) { d.don.splice(d.don.indexOf(x), 1); d.hut++; d.diem = Math.max(0, d.diem - 10); d.doi = 1; X().bao(r, { a: 'hut', m: x.m }); }
  if (d.doi) gui(r); Ch.phat(X(), r, t); if (t >= r.het) { const sao = sao3(d.diem, r.ng.length); X().ket(r, [...r.ng].sort((a, b) => b.diem - a.diem).map((n) => [n, d.giao ? 3 - Math.max(1, sao) : -1, `giao ${n.diem} điểm`]), `${'⭐'.repeat(sao) || '🍲'} Cả bếp được ${d.diem} điểm, giao ${d.giao} món`); }
};
const sao3 = (v, n) => B.SAO(n).filter((x) => v >= x).length;
T.vao = (r) => { r.d.doi = 1; }; T.roi = (r) => { r.d.doi = 1; };
T.xem = (r) => ({ vt: r.ng.map((q) => [q.i, ...q.p, 0]), bep: goi(r) }); T.sao3 = sao3; T.truoc = truoc; T.ma = ma;
module.exports = T;
