'use strict';
// LUẬT CỜ CÁ NGỰA, dùng chung cho server và trình duyệt.
// Vòng ngoài 56 ô, mỗi nhà xuất phát cách nhau 14 ô. Vị trí một con ngựa tính theo nhà nó: -1 trong chuồng, 0..55 trên vòng, 56..61 là sáu bậc lên chuồng.
(function (root) {
  const RING = 56, TOP = 61, cell = (s, p) => (p >= 0 && p < RING ? (s * 14 + p) % RING : -1);
  const N = {
    RING, TOP, cell,
    fresh: (n) => [0, 1, 2, 3].map(() => Array(n).fill(-1)),
    // con ngựa đang đứng ở ô vòng ngoài này: [nhà, con] hoặc null
    at(h, c) { for (let s = 0; s < 4; s++) for (let k = 0; k < h[s].length; k++) if (h[s][k] >= 0 && cell(s, h[s][k]) === c) return [s, k]; return null; },
    // con k của nhà s đi d bước được không; trả { to, kick } hoặc null
    can(h, s, k, d) {
      const p = h[s][k], own = (q) => h[s].some((x, j) => j !== k && x === q);
      if (p < 0) { if (d !== 1 && d !== 6) return null; if (own(0)) return null; const o = N.at(h, cell(s, 0)); return { to: 0, kick: o }; }
      const to = p + d; if (to > TOP) return null;
      for (let q = p + 1; q <= to; q++) { // không nhảy qua đầu con khác, đi vừa khít tới ô có ngựa địch thì đá
        if (own(q)) return null; if (q >= RING) continue;
        const o = N.at(h, cell(s, q)); if (o && q < to) return null; if (o) return { to, kick: o };
      }
      return { to, kick: null };
    },
    moves: (h, s, d) => h[s].map((_, k) => N.can(h, s, k, d) && k).filter((k) => k !== null && k !== false),
    go(h, s, k, d) { const m = N.can(h, s, k, d); if (!m) return null; if (m.kick) h[m.kick[0]][m.kick[1]] = -1; h[s][k] = m.to; return m; },
    // thắng: các con đứng ở những bậc trên cùng (6, 5, …)
    won: (h, s) => { const a = [...h[s]].sort((x, y) => y - x); return a.every((p, i) => p === TOP - i); },
    score: (h, s) => h[s].reduce((a, p) => a + p + 1, 0),
    // máy chọn: đá được thì đá con đi xa nhất, né chỗ dễ bị đá, ưu tiên lên chuồng
    best(h, s, d) {
      let top = null, v = -1e9;
      for (const k of N.moves(h, s, d)) {
        const m = N.can(h, s, k, d), was = h[s][k], q = h.map((a) => [...a]); N.go(q, s, k, d);
        const risk = (g) => g[s].reduce((a, p) => { if (p < 0 || p >= RING) return a; let r = 0; for (let e = 0; e < 4; e++) if (e !== s) for (const x of g[e]) { const c = cell(e, x); if (c < 0) continue; const gap = (cell(s, p) - c + RING) % RING; if (gap >= 1 && gap <= 6) r += 1; } return a + r * (p + 8) * .25; }, 0);
        const w = (m.kick ? 40 + h[m.kick[0]][m.kick[1]] * 1.4 : 0) + (was < 0 ? 26 : 0) + (m.to >= RING ? 22 : 0) + was * .12 - (risk(q) - risk(h));
        if (w > v) { v = w; top = k; }
      }
      return top;
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = N; else root.NGUA = N;
})(this);
