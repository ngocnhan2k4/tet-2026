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
  /* ---- vượt chướng ngại vật: đường thẳng theo trục z, các sàn và vật cản chạy theo giờ của ván ---- */
  const V = L.VUOT = { CHAY: 7, NHAY: 8.2, NANG: 21, DAI: 168, MOC: [0, 24, 50, 76, 102, 125.3, 152], GIO: 180000 };
  V.SAN = [ // [x, z, rộng, dài, cao, kiểu]: kiểu 0 đứng yên, 1 trượt ngang, 2 lún xuống khi tới giờ
    [0, 4, 14, 24, 0, 0], [0, 28, 10, 8, 0, 0], [-2.4, 19, 1.1, 10, 0, 0], [2.6, 19, 1.1, 10, 0, 0], [0, 40, 12, 16, 0, 0], [0, 53, 10, 10, 0, 0],
    [0, 60.5, 3, 3, .3, 1], [0, 65.5, 3, 3, .6, 1], [0, 70.5, 3, 3, .3, 1], [0, 79, 12, 13, 0, 0], [0, 93, 8, 15, 0, 0], [0, 105, 12, 9, 0, 0],
    ...[0, 1, 2, 3].flatMap((i) => [-3.4, 0, 3.4].map((x) => [x, 111.6 + i * 3.9, 2.8, 2.8, 0, 2])), [0, 131, 11, 12, 0, 0], [0, 145, 7, 16, 0, 0], [0, 160, 13, 16, 0, 0]];
  V.san = (i, t) => { const s = V.SAN[i]; if (s[5] === 1) return [s[0] + Math.sin(t / 1000 * 1.15 + s[1]) * 3.2, s[1], s[2], s[3], s[4]]; if (s[5] === 2) { const u = ((t / 1000 + i * 1.7) % 6) / 6, y = u < .62 ? 0 : u < .7 ? -(u - .62) * 2 : u < .92 ? -9 : -9 * (1 - (u - .92) / .08); return [s[0], s[1], s[2], s[3], s[4] + y]; } return s; };
  // vật cản: quay (cối xay quét ngang), lan (pháo lăn), bua (búa lắc), gio (quạt thổi)
  V.CAN = [{ k: 'quay', x: 0, z: 36.5, r: 5.4, v: 1.15 }, { k: 'quay', x: 0, z: 44, r: 5.4, v: -1.4 }, { k: 'bua', z: 80, x: 0, v: 1.5, b: 5, p: 0 }, { k: 'bua', z: 83.5, x: 0, v: 1.5, b: 5, p: 1.6 }, { k: 'lan', z0: 100, z1: 86.5, x: -2.4, v: 6.5, p: 0 }, { k: 'lan', z0: 100, z1: 86.5, x: 0, v: 6.5, p: .33 }, { k: 'lan', z0: 100, z1: 86.5, x: 2.4, v: 6.5, p: .66 }, { k: 'quay', x: 0, z: 132.2, r: 5, v: 1.7 }, { k: 'bua', z: 140, x: 0, v: 1.9, b: 3.4, p: 0 }, { k: 'bua', z: 144, x: 0, v: 1.9, b: 3.4, p: 2.1 }, { k: 'bua', z: 148, x: 0, v: 1.9, b: 3.4, p: 4.2 }];
  V.can = (c, t) => { const s = t / 1000; if (c.k === 'quay') return { a: s * c.v }; if (c.k === 'bua') { const g = Math.sin(s * c.v + c.p) * 1.15; return { g, x: c.x + Math.sin(g) * 5.2, y: 6.2 - Math.cos(g) * 5.2 }; } const d = c.z0 - c.z1, u = ((s * c.v / d + c.p) % 1 + 1) % 1; return { x: c.x, z: c.z0 - d * u, u }; };
  V.va = (x, y, z, t) => { // bị vật cản nào hất: trả về hướng văng [vx, vy, vz]
    for (const c of V.CAN) { if (Math.abs(z - (c.z || (c.z0 + c.z1) / 2)) > 9) continue; const q = V.can(c, t); if (c.k === 'quay') { const dx = x - c.x, dz = z - c.z, l = Math.hypot(dx, dz); if (l > c.r + .4 || y > .95 || y < -.8) continue; for (const h of [0, Math.PI]) { const a = q.a + h, doc = dx * Math.cos(a) + dz * Math.sin(a), ng = -dx * Math.sin(a) + dz * Math.cos(a); if (doc > .5 && Math.abs(ng) < .55) { const s = Math.sign(c.v); return [-Math.sin(a) * s * 8, 5, Math.cos(a) * s * 8]; } } } else if (c.k === 'bua') { if (Math.abs(z - c.z) < 1.15 && Math.hypot(x - q.x, y + .8 - q.y) < 1.45) return [Math.cos(t / 1000 * c.v + c.p) > 0 ? 10 : -10, 5, -2]; } else if (Math.abs(x - c.x) < 1.35 && Math.abs(z - q.z) < .95 && y < .95 && y > -1) return [(x - c.x) * 3, 5.5, -8]; } return null;
  };
  V.nenO = (x, z, y, t) => { let h = -99, k = -1; for (let i = 0; i < V.SAN.length; i++) { const s = V.san(i, t); if (Math.abs(x - s[0]) <= s[2] / 2 + .2 && Math.abs(z - s[1]) <= s[3] / 2 + .2 && s[4] <= y + .45 && s[4] > h) { h = s[4]; k = i; } } return [h, k]; }; // mặt sàn ngay dưới chân
  V.moc = (z) => { let m = 0; V.MOC.forEach((q, i) => { if (z >= q) m = i; }); return m; };
  /* ---- bếp Tết: sàn bếp chia ô, mỗi quầy một việc ---- */
  const B = L.BEP = { W: 13, H: 8, V: 5.2, GIO: 180000, THAI: 2200, NAU: 9000, CHAY: 9000,
    // N nếp, T thịt, R rau, C cá, L lá dong, X thớt, O nồi, F chảo, D chồng đĩa, G quầy giao, S thùng rác, E bình chữa cháy, Q quầy trống
    MAP: ['QNLTQQQRCQDQQ', 'Q...........Q', 'O...........G', 'O..QXXQQSQ..G', 'F...........G', 'F...........E', 'Q...........Q', 'QQXXQQQQQQQQQ'],
    KHO: { N: 'nep', T: 'thit', R: 'rau', C: 'ca', L: 'la' }, TEN: { nep: 'Gạo nếp', thit: 'Thịt', rau: 'Rau', ca: 'Cá', la: 'Lá dong', thit2: 'Thịt thái', rau2: 'Rau thái', ca2: 'Cá thái' },
    MON: { chung: { n: 'Bánh chưng', i: '🟩', o: 'noi', c: ['la', 'nep', 'thit2'], d: 40 }, canh: { n: 'Canh chua cá', i: '🍲', o: 'noi', c: ['ca2', 'rau2'], d: 30 }, cha: { n: 'Chả giò', i: '🥟', o: 'chao', c: ['rau2', 'thit2'], d: 30 }, kho: { n: 'Cá kho', i: '🥘', o: 'chao', c: ['ca2'], d: 20 }, goi: { n: 'Gỏi rau thịt', i: '🥗', o: '', c: ['rau2', 'thit2'], d: 24 } } };
  B.o = (x, z) => (x < 0 || z < 0 || x >= B.W || z >= B.H ? '#' : B.MAP[Math.floor(z)][Math.floor(x)]); B.dac = (x, z) => B.o(x, z) !== '.'; B.CAT = { thit: 'thit2', rau: 'rau2', ca: 'ca2' };
  B.truoc = (x, z, a) => { const tx = Math.floor(x + Math.sin(a) * .85), tz = Math.floor(z + Math.cos(a) * .85); if (B.o(tx, tz) !== '#' && B.dac(tx, tz)) return tz * B.W + tx; let b = -1, m = 1.25; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const u = Math.floor(x) + i, v = Math.floor(z) + j; if (B.o(u, v) === '#' || !B.dac(u, v)) continue; const l = Math.hypot(u + .5 - x, v + .5 - z); if (l < m) { m = l; b = v * B.W + u; } } return b; }; // ô quầy trước mặt, không có thì ô gần nhất trong tầm tay
  B.monTu = (c, o) => { const k = [...c].sort().join(); return Object.keys(B.MON).find((m) => B.MON[m].o === o && [...B.MON[m].c].sort().join() === k) || ''; };
  B.SAO = (n) => [70, 150, 260].map((x) => Math.round(x * (.55 + n * .45)));
  B.day = (x, z) => { const r = .34; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (B.dac(x + dx * r, z + dz * r)) { if (dx) x = dx > 0 ? Math.floor(x + r) - r - .001 : Math.floor(x - r) + 1 + r + .001; else z = dz > 0 ? Math.floor(z + r) - r - .001 : Math.floor(z - r) + 1 + r + .001; } return [x, z]; };
  return L;
});
