'use strict';
// LUẬT Ô ĂN QUAN, dùng chung cho server và trình duyệt.
// 12 ô: 0 và 6 là ô quan, 1–5 là ô dân của bên 0, 7–11 của bên 1. Quan tính 10 điểm, dân 1 điểm.
(function (root) {
  const QUAN = 10, isQ = (i) => i % 6 === 0, sideOf = (i) => (isQ(i) ? -1 : i < 6 ? 0 : 1), at = (i) => (i + 12) % 12;
  const OAQ = {
    QUAN, isQ, sideOf,
    fresh: () => ({ c: Array.from({ length: 12 }, (_, i) => (isQ(i) ? 0 : 5)), q: [1, 1], cap: [0, 0] }),
    clone: (b) => ({ c: b.c.slice(), q: b.q.slice(), cap: b.cap.slice() }),
    worth: (b, i) => b.c[i] + (isQ(i) && b.q[i / 6] ? QUAN : 0),
    over: (b) => !OAQ.worth(b, 0) && !OAQ.worth(b, 6),
    // Tới lượt mà 5 ô nhà mình trống trơn thì lấy 5 dân đã ăn (thiếu thì vay) rải lại mỗi ô một dân
    refill(b, side) {
      const s = side * 6 + 1; for (let i = s; i < s + 5; i++) if (b.c[i]) return false;
      for (let i = s; i < s + 5; i++) b.c[i] = 1; b.cap[side] -= 5; return true;
    },
    moves(b, side) { const o = []; for (let i = side * 6 + 1; i < side * 6 + 6; i++) if (b.c[i]) o.push([i, 1], [i, -1]); return o; },
    // Rải quân từ ô i. Trả về số điểm ăn được và từng bước để vẽ: ['u', ô] bốc lên, ['d', ô] thả một dân, ['x', ô, điểm] ăn ô đó
    sow(b, side, i, dir) {
      const steps = [['u', i]]; let h = b.c[i], p = i, got = 0; b.c[i] = 0;
      for (let n = 0; n < 600; n++) {
        while (h) { p = at(p + dir); b.c[p]++; h--; steps.push(['d', p]); }
        let nx = at(p + dir);
        if (!isQ(nx) && b.c[nx]) { h = b.c[nx]; b.c[nx] = 0; p = nx; steps.push(['u', nx]); continue; } // ô kế còn dân: bốc lên rải tiếp
        while (!OAQ.worth(b, nx)) { // ô kế trống, ô sau nữa có quân: ăn; rồi lại trống với có quân thì ăn tiếp
          const af = at(nx + dir), v = OAQ.worth(b, af); if (!v) break;
          got += v; b.c[af] = 0; if (isQ(af)) b.q[af / 6] = 0; steps.push(['x', af, v]); nx = at(af + dir);
        }
        break;
      }
      b.cap[side] += got; return { got, steps };
    },
    settle(b) { for (let i = 1; i < 12; i++) if (!isQ(i)) { b.cap[sideOf(i)] += b.c[i]; b.c[i] = 0; } return b; }, // hết quan: dân bên nào về bên đó
    // Máy tính nước: nhìn trước depth nước, lấy phần hơn điểm lớn nhất
    best(b, side, depth) {
      let top = -1e9, pick = null;
      for (const [i, d] of OAQ.moves(b, side)) { const v = OAQ.value(b, side, i, d, depth); if (v > top) { top = v; pick = [i, d]; } }
      return { move: pick, v: top };
    },
    value(b, side, i, d, depth) {
      const k = OAQ.clone(b), foe = 1 - side; OAQ.sow(k, side, i, d);
      if (OAQ.over(k)) { OAQ.settle(k); return k.cap[side] - k.cap[foe]; }
      if (depth <= 1) return k.cap[side] - k.cap[foe];
      OAQ.refill(k, foe); return -OAQ.best(k, foe, depth - 1).v;
    },
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = OAQ; else root.OAQ = OAQ;
})(this);
