'use strict';
/* LUẬT CỜ CARO dùng chung cho máy chủ và trình duyệt: bàn 15 × 15, ai xếp được từ năm quân liền (ngang, dọc, chéo) trước là thắng.
   Bàn là mảng 225 ô: 0 trống, 1 quân X, 2 quân O. */
const CARO = (() => {
  const N = 15, DIR = [[1, 0], [0, 1], [1, 1], [1, -1]], W = [2, 14, 160, 2000, 1e6]; // điểm một khung 5 ô đang có sẵn 0..4 quân mình
  const LINES = [], AT = Array.from({ length: N * N }, () => []); // mọi khung 5 ô, và các khung đi qua từng ô
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of DIR) {
    const ex = x + dx * 4, ey = y + dy * 4; if (ex >= N || ey < 0 || ey >= N) continue;
    const l = Array.from({ length: 5 }, (_, i) => (y + dy * i) * N + x + dx * i); for (const c of l) AT[c].push(LINES.length); LINES.push(l);
  }
  const fresh = () => new Array(N * N).fill(0);
  function five(b, c) { // các ô của hàng thắng đi qua ô c, chưa có thì null
    const s = b[c], x0 = c % N, y0 = (c / N) | 0; if (!s) return null;
    for (const [dx, dy] of DIR) { const run = [c]; for (const k of [1, -1]) for (let x = x0 + dx * k, y = y0 + dy * k; x >= 0 && x < N && y >= 0 && y < N && b[y * N + x] === s; x += dx * k, y += dy * k) run.push(y * N + x); if (run.length >= 5) return run.sort((p, q) => p - q); }
    return null;
  }
  const full = (b) => b.every(Boolean);
  // Bàn có đếm sẵn: mỗi khung 5 ô có bao nhiêu quân từng bên, mỗi ô có bao nhiêu quân ở gần. Đặt hay nhấc một quân chỉ sửa vài số nên máy nghĩ rất nhanh.
  const NEAR = AT.map((_, c) => { const x = c % N, y = (c / N) | 0, l = []; for (let q = Math.max(0, y - 2); q <= Math.min(N - 1, y + 2); q++) for (let r = Math.max(0, x - 2); r <= Math.min(N - 1, x + 2); r++) if (q !== y || r !== x) l.push(q * N + r); return l; });
  function board(b) {
    const a = new Uint8Array(N * N), cnt = [null, new Uint8Array(LINES.length), new Uint8Array(LINES.length)], nb = new Uint8Array(N * N);
    const put = (c, s) => { a[c] = s; for (const i of AT[c]) cnt[s][i]++; for (const q of NEAR[c]) nb[q]++; }, lift = (c) => { const s = a[c]; a[c] = 0; for (const i of AT[c]) cnt[s][i]--; for (const q of NEAR[c]) nb[q]--; };
    const gain = (c, s) => { const m = cnt[s], o = cnt[3 - s]; let v = 0, big = 0; for (const i of AT[c]) if (!o[i]) { const n = m[i]; v += W[n]; if (n >= 3) big++; else if (n === 2) big += .34; } return big >= 2 && v < 5e5 ? v + 9000 : v; };
    const rank = (s, n) => { // n nước đáng đi nhất, tốt trước
      const out = []; for (let c = 0; c < a.length; c++) if (!a[c] && nb[c]) { const v = gain(c, s) * 1.15 + gain(c, 3 - s); if (out.length === n && v <= out[n - 1][1]) continue; let i = out.length < n ? out.length : n - 1; for (; i && out[i - 1][1] < v; i--) out[i] = out[i - 1]; out[i] = [c, v]; }
      if (!out.length) { const c = a[112] ? a.indexOf(0) : 112; if (c >= 0) out.push([c, 1]); } return out;
    };
    b.forEach((s, c) => { if (s) put(c, s); }); return { put, lift, gain, rank };
  }
  // lv 0: hay lơ đãng; 1: nhìn một nước; 2: tính trước nhiều nước
  function best(b, s, lv, rnd = Math.random) {
    const B = board(b), top = B.rank(s, 12); if (!lv) { const win = top.find(([c]) => B.gain(c, s) >= 1e6); return win ? win[0] : top[Math.floor(rnd() * Math.min(5, top.length))][0]; }
    if (lv === 1 || top[0][1] >= 9e5) { const same = top.filter((q) => q[1] >= top[0][1] * .97); return same[Math.floor(rnd() * same.length)][0]; }
    const look = (me, depth) => { // điểm thế cờ cho bên sắp đi
      const t = B.rank(me, 5); if (!t.length) return 0; let mine = 0, his = 0; for (const [c] of t) { mine = Math.max(mine, B.gain(c, me)); his = Math.max(his, B.gain(c, 3 - me)); } if (mine >= 1e6) return 1e6 + depth; if (!depth) return mine - .7 * his;
      let v = -Infinity; for (const [c] of t) { B.put(c, me); v = Math.max(v, -.98 * look(3 - me, depth - 1)); B.lift(c); } return v;
    };
    let pick = top[0][0], v = -Infinity; for (const [c, q] of top.slice(0, 7)) { B.put(c, s); const z = -look(3 - s, 3) + q * .002 + rnd() * .01; B.lift(c); if (z > v) { v = z; pick = c; } }
    return pick;
  }
  return { N, fresh, five, full, best };
})();
if (typeof module !== 'undefined') module.exports = CARO;
