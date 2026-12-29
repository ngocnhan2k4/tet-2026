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
  function worth(b, c, s) { // đặt quân s vào ô c thì lợi bao nhiêu
    let v = 0, big = 0; for (const i of AT[c]) { let n = 0, bad = false; for (const q of LINES[i]) { if (b[q] === s) n++; else if (b[q]) { bad = true; break; } } if (bad) continue; v += W[n]; if (n >= 3) big++; else if (n === 2) big += .34; }
    return big >= 2 && v < 5e5 ? v + 9000 : v; // hai mối cùng lúc thì đối thủ không đỡ xuể
  }
  const score = (b, c, s) => worth(b, c, s) * 1.15 + worth(b, c, 3 - s);
  function near(b) { // các ô trống cách quân gần nhất không quá 2 ô
    const out = new Set(); for (let c = 0; c < b.length; c++) if (b[c]) { const x = c % N, y = (c / N) | 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = x + dx, r = y + dy; if (q >= 0 && q < N && r >= 0 && r < N && !b[r * N + q]) out.add(r * N + q); } }
    return out.size ? [...out] : [112];
  }
  const rank = (b, s, n) => near(b).map((c) => [c, score(b, c, s)]).sort((p, q) => q[1] - p[1]).slice(0, n);
  // lv 0: hay lơ đãng; 1: nhìn một nước; 2: tính trước nhiều nước
  function best(b, s, lv, rnd = Math.random) {
    const top = rank(b, s, 12); if (!lv) { const win = top.find(([c]) => worth(b, c, s) >= 1e6); return win ? win[0] : top[Math.floor(rnd() * Math.min(5, top.length))][0]; }
    if (lv === 1 || top[0][1] >= 9e5) { const same = top.filter((q) => q[1] >= top[0][1] * .97); return same[Math.floor(rnd() * same.length)][0]; }
    const a = b.slice(); const look = (me, depth) => { // điểm thế cờ cho bên sắp đi
      const t = rank(a, me, 5); if (worth(a, t[0][0], me) >= 1e6) return 1e6 + depth; if (!depth) return worth(a, t[0][0], me) - .7 * Math.max(...t.map(([c]) => worth(a, c, 3 - me)));
      let v = -Infinity; for (const [c] of t) { a[c] = me; v = Math.max(v, -.98 * look(3 - me, depth - 1)); a[c] = 0; } return v;
    };
    let pick = top[0][0], v = -Infinity; for (const [c, q] of top.slice(0, 7)) { a[c] = s; const z = -look(3 - s, 3) + q * .002 + rnd() * .01; a[c] = 0; if (z > v) { v = z; pick = c; } }
    return pick;
  }
  return { N, fresh, five, full, best, worth };
})();
if (typeof module !== 'undefined') module.exports = CARO;
