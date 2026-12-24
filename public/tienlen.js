'use strict';
/* Luật TIẾN LÊN MIỀN NAM và cách tính nước đi. Dùng chung: server (kiểm tra luật, NPC đánh) và trình duyệt (nút Gợi ý).
   Lá bài c = 0..51: c % 13 là số (0 = A, 1 = 2, 2 = 3 … 12 = K), Math.floor(c / 13) là chất (bích < chuồn < rô < cơ). */
(function (root) {
  const TL = {};
  TL.val = (c) => (c % 13 + 11) % 13; // 3 → 0 … K → 10, A → 11, 2 (heo) → 12
  TL.key = (c) => TL.val(c) * 4 + Math.floor(c / 13);
  TL.sort = (h) => [...h].sort((a, b) => TL.key(a) - TL.key(b));
  TL.FIRST = 2; // 3 bích: ai giữ thì đánh trước
  // Bộ bài hợp lệ: { t, n: số lá, k: lá cao nhất }. Không hợp lệ thì null
  TL.type = (cards) => {
    const s = TL.sort(cards), n = s.length, v = s.map(TL.val); if (!n) return null;
    const r = (t) => ({ t, n, k: TL.key(s[n - 1]) });
    if (v.every((x) => x === v[0])) return r([null, 'rac', 'doi', 'sam', 'tuquy'][n]);
    if (v[n - 1] === 12 || n < 3) return null; // heo không nằm trong sảnh
    if (v.every((x, i) => x === v[0] + i)) return r('sanh');
    if (n >= 6 && n % 2 === 0 && v.every((x, i) => x === v[0] + (i >> 1))) return r('thong');
    return null;
  };
  const heo = (x) => x.k >= 48;
  TL.beats = (a, b) => { // bộ a đè được bộ b không
    if (a.t === b.t && a.n === b.n) return a.k > b.k;
    if (a.t === 'thong') return (b.t === 'rac' && heo(b)) || (a.n >= 8 && ((b.t === 'doi' && heo(b)) || b.t === 'tuquy')) || (b.t === 'thong' && a.n > b.n);
    if (a.t === 'tuquy') return (heo(b) && (b.t === 'rac' || b.t === 'doi')) || (b.t === 'thong' && b.n === 6);
    return false;
  };
  TL.NAME = { rac: 'Rác', doi: 'Đôi', sam: 'Sám cô', tuquy: 'Tứ quý', sanh: 'Sảnh', thong: 'Đôi thông' };

  const byVal = (h) => { const m = Array.from({ length: 13 }, () => []); for (const c of TL.sort(h)) m[TL.val(c)].push(c); return m; };
  // Chia bài thành các bộ, càng ít bộ càng mau hết bài
  TL.groups = (hand) => {
    const m = byVal(hand), out = [];
    for (let v = 0; v < 13; v++) if (m[v].length === 4) out.push(m[v].splice(0));
    for (let v = 0; v < 12; v++) { let e = v; while (e < 12 && m[e].length >= 2) e++; if (e - v >= 3) { const g = []; for (let k = v; k < e; k++) g.push(...m[k].splice(0, 2)); out.push(g); } }
    for (let v = 0; v < 12; v++) {
      let e = v; while (e < 12 && m[e].length) e++; let a = v; const next = e; if (e - a < 3) { v = Math.max(v, next - 1); continue; }
      while (e - a > 3 && m[a].length > 1) a++; while (e - a > 3 && m[e - 1].length > 1) e--;
      let one = 0; for (let k = a; k < e; k++) if (m[k].length === 1) one++;
      if (one * 2 >= e - a) { const g = []; for (let k = a; k < e; k++) g.push(m[k].shift()); out.push(g); }
      v = next - 1;
    }
    for (const x of m) if (x.length) out.push(x);
    return out;
  };
  const pick = (arr, n) => (n === 0 ? [[]] : arr.flatMap((x, i) => pick(arr.slice(i + 1), n - 1).map((r) => [x, ...r])));
  // Mọi cách đè được bộ đang nằm trên chiếu
  TL.answers = (hand, last) => {
    const b = TL.type(last), m = byVal(hand), out = [];
    if (b.t === 'sanh') for (let v = 0; v + b.n <= 12; v++) { const run = m.slice(v, v + b.n); if (run.every((x) => x.length)) for (const top of run[b.n - 1]) out.push([...run.slice(0, -1).map((x) => x[0]), top]); }
    if (b.t === 'rac' || b.t === 'doi' || b.t === 'sam') for (const x of m) out.push(...pick(x, b.n));
    for (const x of m) if (x.length === 4) out.push([...x]);
    for (let v = 0; v < 12; v++) for (let n = 3; v + n <= 12 && m[v + n - 1].length >= 2; n++) if (m.slice(v, v + n).every((x) => x.length >= 2)) out.push(m.slice(v, v + n).flatMap((x) => x.slice(-2)));
    return out.filter((c) => TL.beats(TL.type(c), b));
  };
  // Nước đi của NPC (và nút Gợi ý). min = số lá ít nhất của một đối thủ. Trả về các lá đánh ra, null là bỏ lượt
  TL.think = (hand, last, min, first) => {
    const gs = TL.groups(hand), top = (g) => TL.key(TL.sort(g)[g.length - 1]), bomb = (g) => g.length === 4 && TL.type(g).t === 'tuquy' || TL.type(g).t === 'thong';
    if (!last) {
      if (first) return gs.find((g) => g.includes(TL.FIRST)) || [TL.FIRST];
      if (TL.type(hand)) return hand;
      if (gs.length === 2) return top(gs[0]) > top(gs[1]) ? gs[0] : gs[1]; // còn hai bộ: đánh bộ lớn trước, hết đường đỡ thì tới bộ kia là xong
      const ok = gs.filter((g) => !bomb(g) && top(g) < 48), many = ok.filter((g) => g.length > min), l = min <= 2 && many.length ? many : ok.length ? ok : gs;
      if (min === 1 && !many.length) return l.reduce((a, g) => (top(g) > top(a) ? g : a)); // có người còn một lá: chặn bằng lá lớn
      return l.reduce((a, g) => (top(g) - g.length * 2 < top(a) - a.length * 2 ? g : a));
    }
    const b = TL.type(last); let best = null, bs = Infinity;
    for (const c of TL.answers(hand, last)) {
      const set = new Set(c), rest = hand.filter((x) => !set.has(x)); if (!rest.length) return c;
      const t = TL.type(c), chop = t.t !== b.t; // chặt heo thì luôn đáng
      const s = (TL.groups(rest).length - gs.length + 1) * 10 + (min <= 2 && b.t === 'rac' ? (51 - t.k) / 8 : t.k / 8) + (t.k >= 48 && !chop ? c.length * (rest.length > 6 ? 6 : 1) : 0) - (chop ? 30 : 0);
      if (s < bs) { bs = s; best = c; }
    }
    return best && bs <= (min <= 3 ? 24 : 13) ? best : null;
  };
  root.TL = TL; if (typeof module !== 'undefined' && module.exports) module.exports = TL;
})(typeof window !== 'undefined' ? window : globalThis);
