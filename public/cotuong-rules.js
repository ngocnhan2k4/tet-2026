'use strict';
/* LUẬT CỜ TƯỚNG dùng chung cho máy chủ và trình duyệt. Bàn 90 ô (9 cột × 10 hàng, hàng 0 ở trên). Số dương là bên Đỏ (ngồi dưới, đi trước), số âm là bên Đen:
   1 Tướng, 2 Sĩ, 3 Tượng, 4 Mã, 5 Xe, 6 Pháo, 7 Tốt. Ăn được Tướng, hoặc đối phương hết nước đi, là thắng. */
const COTUONG = (() => {
  const NAMES = ['', 'Tướng', 'Sĩ', 'Tượng', 'Mã', 'Xe', 'Pháo', 'Tốt'], CHU = { 1: '帥', 2: '仕', 3: '相', 4: '傌', 5: '俥', 6: '炮', 7: '兵', '-1': '將', '-2': '士', '-3': '象', '-4': '馬', '-5': '車', '-6': '砲', '-7': '卒' };
  const BACK = [5, 4, 3, 2, 1, 2, 3, 4, 5], VAL = [0, 10000, 20, 20, 42, 92, 46, 10];
  const fresh = () => { const b = Array(90).fill(0); BACK.forEach((k, x) => { b[x] = -k; b[81 + x] = k; }); for (const x of [1, 7]) { b[18 + x] = -6; b[63 + x] = 6; } for (let x = 0; x < 9; x += 2) { b[27 + x] = -7; b[54 + x] = 7; } return b; };
  const on = (x, y) => x >= 0 && x < 9 && y >= 0 && y < 10, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  // mọi nước đi của bên s (1 hoặc -1), chưa xét tướng mình có bị chiếu không; mỗi nước là từ × 100 + tới
  function moves(b, s, eat) {
    const out = [], push = (f, t) => { const q = b[t]; if (q * s > 0 || (eat && !q)) return; out.push(f * 100 + t); };
    for (let f = 0; f < 90; f++) {
      const v = b[f] * s; if (v <= 0) continue; const x = f % 9, y = (f / 9) | 0;
      if (v === 1) { for (const [a, c] of D4) { const X = x + a, Y = y + c; if (X > 2 && X < 6 && (s > 0 ? Y > 6 && Y < 10 : Y >= 0 && Y < 3)) push(f, Y * 9 + X); } for (let Y = y - s; Y >= 0 && Y < 10; Y -= s) { const q = b[Y * 9 + x]; if (q) { if (q === -s) push(f, Y * 9 + x); break; } } } // hai tướng nhìn mặt nhau thì ăn được
      else if (v === 2) { for (const [a, c] of D8) { const X = x + a, Y = y + c; if (X > 2 && X < 6 && (s > 0 ? Y > 6 && Y < 10 : Y >= 0 && Y < 3)) push(f, Y * 9 + X); } }
      else if (v === 3) { for (const [a, c] of D8) { const X = x + a * 2, Y = y + c * 2; if (on(X, Y) && (s > 0 ? Y > 4 : Y < 5) && !b[(y + c) * 9 + x + a]) push(f, Y * 9 + X); } }
      else if (v === 4) { for (const [a, c] of D4) { if (!on(x + a, y + c) || b[(y + c) * 9 + x + a]) continue; for (const m of [1, -1]) { const X = x + a * 2 + (a ? 0 : m), Y = y + c * 2 + (c ? 0 : m); if (on(X, Y)) push(f, Y * 9 + X); } } }
      else if (v === 5 || v === 6) { for (const [a, c] of D4) { let X = x + a, Y = y + c, ngoi = false; for (; on(X, Y); X += a, Y += c) { const t = Y * 9 + X; if (!b[t]) { if (!ngoi) push(f, t); continue; } if (v === 5) { push(f, t); break; } if (ngoi) { push(f, t); break; } ngoi = true; } } }
      else { if (on(x, y - s)) push(f, (y - s) * 9 + x); if (s > 0 ? y < 5 : y > 4) { if (x) push(f, f - 1); if (x < 8) push(f, f + 1); } }
    }
    return out;
  }
  const chieu = (b, s) => { const k = b.indexOf(s); if (k < 0) return true; return moves(b, -s, true).some((m) => m % 100 === k); }; // bên s đang bị chiếu
  const after = (b, m) => { const c = b.slice(), f = (m / 100) | 0; c[m % 100] = c[f]; c[f] = 0; return c; };
  const legal = (b, s) => moves(b, s).filter((m) => !chieu(after(b, m), s));

  /* ---- máy đánh: tìm nhiều lớp, cắt nhánh alpha-beta ---- */
  const PST = (() => { const t = {}; for (let k = 1; k <= 7; k++) { const a = Array(90); for (let i = 0; i < 90; i++) { const x = i % 9, y = (i / 9) | 0, giua = 4 - Math.abs(4 - x); let v = VAL[k]; if (k === 7) v += y < 5 ? 9 + giua * 1.5 + (y > 0 ? (5 - y) * 1.6 : -6) : giua * .4; else if (k === 4) v += giua * 1.1 + (y < 7 && y > 0 ? 3 : 0) - (y === 9 ? 3 : 0); else if (k === 5) v += (y < 5 ? 3 : 0) + (y === 9 && (x === 0 || x === 8) ? -4 : 0) + giua * .4; else if (k === 6) v += giua * .9 + (y === 9 ? -2 : 0); else if (k === 3) v += x === 4 ? 2 : 0; else if (k === 2) v += x === 4 ? 1 : 0; else if (k === 1) v += y === 9 ? 3 : 0; a[i] = v; } t[k] = a; } return t; })();
  const val = (v, i) => (v > 0 ? PST[v][i] : PST[-v][89 - i]);
  const score = (b, s) => { let r = 0; for (let i = 0; i < 90; i++) if (b[i]) r += b[i] * s > 0 ? val(b[i], i) : -val(b[i], i); return r; };
  let nodes = 0, cap = 0, het = 0; // het: giờ phải nghĩ xong, máy chủ yếu cũng không đứng hình
  function tim(b, s, d, al, be, sc) { // sc: điểm hiện tại nhìn từ bên s
    if (++nodes > cap) return sc; if (!(nodes & 255) && Date.now() > het) { nodes = cap; return sc; } if (d <= 0) { if (sc >= be || d <= -4) return sc; if (sc > al) al = sc; }
    const ms = moves(b, s, d <= 0); if (!ms.length) return d <= 0 ? sc : -9000 - d; const w = ms.map((m) => { const q = b[m % 100]; return q ? VAL[Math.abs(q)] * 10 - VAL[Math.abs(b[(m / 100) | 0])] : 0; }), idx = ms.map((_, i) => i).sort((p, q) => w[q] - w[p]); let best = d <= 0 ? sc : -1e9;
    for (const i of idx) { const m = ms[i], f = (m / 100) | 0, t = m % 100, p = b[f], q = b[t]; if (q === -s) return 9000 + d; b[t] = p; b[f] = 0; const n = sc + val(p, t) - val(p, f) + (q ? val(q, t) : 0), r = -tim(b, -s, d - 1, -be, -al, -n); b[f] = p; b[t] = q; if (r > best) best = r; if (r > al) al = r; if (al >= be) break; }
    return best;
  }
  // chọn nước cho bên s; lv 0 dễ (chỉ thấy một nước, hay lơ đễnh), 1 vừa, 2 khó. cam: các nước không được đi (tránh lặp chiếu)
  function best(b, s, lv, cam = []) {
    let ms = legal(b, s).filter((m) => !cam.includes(m)); if (!ms.length) ms = legal(b, s); if (!ms.length) return -1; if (lv === 0 && Math.random() < .25) return ms[Math.floor(Math.random() * ms.length)];
    const B = b.slice(), sc = score(B, s); let list = ms.map((m) => ({ m, v: 0, r: Math.random() * (lv === 0 ? 14 : 1.5) })); nodes = 0; cap = [1500, 8000, 26000][lv]; let ra = list[0];
    for (let d = 1; d <= [1, 2, 5][lv]; d++) { het = d < 3 ? Infinity : d === 3 ? Date.now() + 30 : het; let al = -1e9, xong = true; for (const o of list) { const f = (o.m / 100) | 0, t = o.m % 100, p = B[f], q = B[t]; B[t] = p; B[f] = 0; o.v = -tim(B, -s, d - 1, -1e9, -al + 20, -(sc + val(p, t) - val(p, f) + (q ? val(q, t) : 0))) + o.r; B[f] = p; B[t] = q; if (nodes > cap) { xong = false; break; } if (o.v > al) al = o.v; } if (!xong) break; list.sort((x, y) => y.v - x.v); ra = list[0]; if (ra.v > 8000) break; }
    return ra.m;
  }
  const chep = (b) => b.map((v) => 'ABCDEFG.abcdefg'[v + 7]).join(''), doc = (t) => [...t].map((c) => 'ABCDEFG.abcdefg'.indexOf(c) - 7); // bàn cờ gửi qua mạng thành 90 chữ
  return { NAMES, CHU, fresh, moves, legal, chieu, after, best, score, chep, doc };
})();
if (typeof module !== 'undefined') module.exports = COTUONG;
