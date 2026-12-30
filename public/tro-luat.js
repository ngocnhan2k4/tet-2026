'use strict';
/* LUẬT VÀ BẢN ĐỒ dùng chung cho máy chủ và máy khách của các trò chạy nhảy: đường đua, sân trốn tìm, đường vượt chướng ngại vật. */
(function (root, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else root.TroLuat = f(); })(typeof self !== 'undefined' ? self : this, () => {
  const L = {}, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* ---- đua xe: đường khép kín đi qua các mốc, chia đều thành N chặng nhỏ ---- */
  const D = L.DUA = { VONG: 3, RONG: 5.2, TOC: 23, CO: 10.5, TAT: 13, TOC_NHANH: 33, HOP_MS: 5000, MOC: [[0, 0], [45, 0], [84, 6], [105, 30], [94, 56], [62, 62], [46, 80], [58, 104], [30, 122], [-6, 110], [-22, 82], [-52, 74], [-84, 90], [-110, 66], [-100, 34], [-72, 26], [-60, 5], [-30, 0]] };
  { const M = D.MOC, n = M.length, q = []; for (let i = 0; i < n; i++) { const [a, b, c, d] = [M[(i + n - 1) % n], M[i], M[(i + 1) % n], M[(i + 2) % n]]; for (let j = 0; j < 60; j++) { const t = j / 60, h = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); q.push([h(0), h(1)]); } }
    const s = [0]; for (let i = 1; i <= q.length; i++) { const a = q[i - 1], b = q[i % q.length]; s.push(s[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } D.DAI = s[q.length]; const N = D.N = Math.round(D.DAI); D.P = []; let j = 0; for (let i = 0; i < N; i++) { const g = i * D.DAI / N; while (s[j + 1] < g) j++; const u = (g - s[j]) / (s[j + 1] - s[j]), a = q[j], b = q[(j + 1) % q.length]; D.P.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
    D.H = D.P.map((_, i) => { const a = D.P[(i + N - 2) % N], b = D.P[(i + 2) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }); }
  D.o = (s, ngang = 0) => { const N = D.N, g = ((s % N) + N) % N, i = Math.floor(g), u = g - i, a = D.P[i], b = D.P[(i + 1) % N], h = D.H[i]; return [a[0] + (b[0] - a[0]) * u - h[1] * ngang, a[1] + (b[1] - a[1]) * u + h[0] * ngang, Math.atan2(h[0], h[1])]; }; // chỗ cách vạch s mét, lệch ngang; góc mặt
  D.gan = (x, z, goi) => { let b = 1e9, k = 0; const N = D.N, thu = (i) => { const p = D.P[i], d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < b) { b = d; k = i; } }; if (goi === undefined) for (let i = 0; i < N; i++) thu(i); else { for (let i = -25; i <= 45; i++) thu(((goi + i) % N + N) % N); if (b > 200) return D.gan(x, z); } const h = D.H[k], p = D.P[k]; return [k, (z - p[1]) * h[0] - (x - p[0]) * h[1], Math.sqrt(b)]; }; // chặng gần nhất, lệch ngang, khoảng cách
  D.LOI = [[55, 65], [38, 66], [18, 74], [-2, 82], [-19, 83]]; // đường tắt xuyên vườn chuối
  D.trongLoi = (x, z, r = 2.8) => { for (let i = 0; i + 1 < D.LOI.length; i++) { const [a, b] = [D.LOI[i], D.LOI[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) <= r) return true; } return false; };
  D.tienDo = (cu, moi, tat) => { const N = D.N; let d = moi - cu; d = ((d % N) + N * 1.5) % N - N / 2; return d > (tat ? 190 : 45) || d < -60 ? null : d; }; // đi được thêm mấy chặng; nhảy cóc thì không tính
  D.HOP = [.09, .27, .46, .66, .86].flatMap((u) => [-3, 0, 3].map((n) => { const p = D.o(u * D.N, n); return [p[0], p[1]]; }));
  D.PAD = [.04, .2, .55, .78].map((u) => D.o(u * D.N, u === .55 ? 1.5 : 0));
  /* ---- trốn tìm: sân đình 44 x 32 đầy đồ vật ---- */
  const H = L.TRON = { W: 44, H: 32, TRON: 25000, TIM: 110000, V: 4.6, VT: 5.6, TAM: 2.3, MAU: 8, HIEN: 5000,
    DO: { mai: ['Chậu mai', .62], lu: ['Cái lu', .6], dua: ['Dưa hấu', .42], qua: ['Hộp quà', .5], ghe: ['Ghế đẩu', .42], trong: ['Cái trống', .6], thung: ['Thúng gạo', .52], rom: ['Cây rơm', .95], den: ['Đèn đá', .45], heo: ['Heo đất', .46] } };
  H.NHA = [[0, -13.2, 13, 4.2], [-17.5, 2, 4.4, 9], [16.8, 6.5, 6, 5.4], [3, 5, 3.4, 3.4]]; // [x, z, rộng, sâu]: đình, dãy sạp, nhà bếp, giếng
  H.rai = (hat) => { // rải đồ thật theo hạt giống của ván, máy nào cũng ra như nhau
    let s = hat || 1; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, k = Object.keys(H.DO), ds = []; let th = 0;
    while (ds.length < 74 && th++ < 4000) { const cum = ds.length && R() < .5 ? ds[Math.floor(R() * ds.length)] : null, x = cum ? cum[1] + (R() - .5) * 5 : (R() - .5) * (H.W - 3), z = cum ? cum[2] + (R() - .5) * 5 : (R() - .5) * (H.H - 3), l = cum && R() < .5 ? cum[0] : k[Math.floor(R() * k.length)], r = H.DO[l][1]; if (Math.abs(x) > H.W / 2 - 1.2 || Math.abs(z) > H.H / 2 - 1.2 || H.nha(x, z, r + .15) || Math.hypot(x, z + 4) < 3 || ds.some((q) => Math.hypot(q[1] - x, q[2] - z) < r + H.DO[q[0]][1] + .2)) continue; ds.push([l, +x.toFixed(2), +z.toFixed(2), +(R() * TAU).toFixed(2)]); }
    return ds;
  };
  H.nha = (x, z, r) => H.NHA.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + r && Math.abs(z - b) < d / 2 + r);
  H.day = (x, z, r, ds) => { // đẩy ra khỏi tường và đồ vật
    x = clamp(x, -H.W / 2 + r, H.W / 2 - r); z = clamp(z, -H.H / 2 + r, H.H / 2 - r); for (const [a, b, w, d] of H.NHA) { const px = w / 2 + r - Math.abs(x - a), pz = d / 2 + r - Math.abs(z - b); if (px > 0 && pz > 0) { if (px < pz) x += (x < a ? -px : px); else z += (z < b ? -pz : pz); } }
    for (const q of ds) { const R = r + q.r, dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz); if (l < R) { const k = l < 1e-4 ? 0 : (R - l) / l; x += dx * k || R; z += dz * k; } } return [x, z];
  };
  return L;
});
