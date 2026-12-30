'use strict';
// Đồ nghề chung cho các trò chạy nhảy: nhận chỗ đứng từ máy người chơi (có soát tốc độ), phát lại cho cả phòng 12 lần mỗi giây.
const so = (v) => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 2000;
const lam = (v) => Math.round(v * 100) / 100;
module.exports = {
  so,
  dat(n, x, y, z, ry = 0) { n.p = [x, y, z, ry]; n.st = 0; n.pAt = 0; },
  nhan(X, r, n, m, t, vmax) { // đi nhanh quá mức thì kéo về chỗ cũ
    const q = m.p; if (!Array.isArray(q) || q.length < 4 || !q.slice(0, 4).every(so)) return false; const dt = n.pAt ? Math.min(1.5, (t - n.pAt) / 1000) : .2, d = Math.hypot(q[0] - n.p[0], q[2] - n.p[2]);
    if (d > vmax * dt + 3) { if (t - (n.keoAt || 0) > 400) { n.keoAt = t; X.bao(r, { a: 'keo', p: n.p }, (x) => x === n); } return false; }
    n.p = [lam(q[0]), lam(q[1]), lam(q[2]), lam(q[3])]; n.st = Number.isInteger(m.s) ? m.s & 255 : 0; n.pAt = t; return true;
  },
  phat(X, r, t) { if (t - (r.d.phatAt || 0) < 80) return; r.d.phatAt = t; X.bao(r, { a: 'vt', d: r.ng.filter((n) => n.p).map((n) => [n.i, ...n.p.map(lam), n.st | 0]) }); },
};
