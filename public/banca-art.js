'use strict';
/* HÌNH VẼ SẠP BẮN CÁ: sinh vật biển, trùm, súng, thợ săn và nền biển, tất cả vẽ bằng canvas 2D (tự vẽ, không dùng ảnh ngoài).
   Cách làm: mỗi loài được "tạc" một lần ra canvas phụ (gấp 2 độ nét) theo hệ đơn vị r = 100, mỗi khung hình chỉ ghép và
   uốn các mảnh đó (thân cắt lát uốn sóng, đuôi/thân rồng quấn theo xương sống, vây càng vẫy riêng). */
const BancaArt = (() => {
  const TAU = Math.PI * 2, PI = Math.PI; let SS = 2; // SS: số điểm ảnh thật cho một điểm logic, lấy theo cỡ màn đang chơi để con nào cũng nét

  /* ---------- đồ nghề ---------- */
  const P = (d) => new Path2D(d);
  const E = (x, y, rx, ry = rx, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, TAU); return p; };
  function sprite(x0, y0, x1, y1, k, paint) { // k = số điểm ảnh logic cho một đơn vị vẽ
    const w = x1 - x0, h = y1 - y0, c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w * k * SS)); c.height = Math.max(1, Math.ceil(h * k * SS));
    const x = c.getContext('2d'); x.scale(c.width / w, c.height / h); x.translate(-x0, -y0); x.lineJoin = x.lineCap = 'round'; paint(x);
    return { c, x: x0, y: y0, w, h };
  }
  const put = (g, s) => g.drawImage(s.c, s.x, s.y, s.w, s.h);
  const at = (g, s, x, y, a = 0, sx = 1, sy = sx) => { g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); put(g, s); g.restore(); };
  const stops = (q, cs) => { cs.forEach((c, i) => Array.isArray(c) ? q.addColorStop(c[0], c[1]) : q.addColorStop(cs.length > 1 ? i / (cs.length - 1) : 0, c)); return q; };
  const lin = (x, x0, y0, x1, y1, ...cs) => stops(x.createLinearGradient(x0, y0, x1, y1), cs);
  const rad = (x, cx, cy, r0, r1, ...cs) => stops(x.createRadialGradient(cx, cy, r0, cx, cy, r1), cs);
  const fill = (x, p, f) => { x.fillStyle = f; x.fill(p); };
  const stroke = (x, p, c, w) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(p); };
  const shape = (x, p, f, edge, w) => { fill(x, p, f); if (edge) stroke(x, p, edge, w); };
  /* bóng đổ mềm phía trong hình: lộ ra ở phía ngược với (dx,dy). Chỉ dùng khi tạc hình, không dùng mỗi khung. */
  function inner(x, p, dx, dy, color, blur) {
    x.save(); x.clip(p);
    const m = x.getTransform(), far = 9000, c = x.canvas, v = m.inverse(), q = [[0, 0], [c.width, 0], [0, c.height], [c.width, c.height]].map(([a, b]) => [v.a * a + v.c * b + v.e, v.b * a + v.d * b + v.f]), X = q.map((i) => i[0]), Y = q.map((i) => i[1]), L = Math.min(...X) - 60, T = Math.min(...Y) - 60; // khung vừa đủ trùm tấm vẽ: khung rộng quá thì máy yếu tạc hình rất lâu
    const o = new Path2D(); o.rect(L, T, Math.max(...X) + 60 - L, Math.max(...Y) + 60 - T); o.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
    x.translate(-far, 0); x.shadowOffsetX = far * m.a; x.shadowOffsetY = far * m.b; x.shadowColor = color; x.shadowBlur = blur * Math.hypot(m.a, m.b);
    x.fillStyle = '#000'; x.fill(o, 'evenodd'); x.restore();
  }
  function gloss(x, clip, cx, cy, rx, ry, a = .8, rot = 0) { // đốm bóng loáng
    x.save(); if (clip) x.clip(clip); x.translate(cx, cy); x.rotate(rot); x.scale(rx, ry);
    fill(x, E(0, 0, 1), rad(x, 0, 0, 0, 1, `rgba(255,255,255,${a})`, [.5, `rgba(255,255,255,${a * .55})`], [1, 'rgba(255,255,255,0)'])); x.restore();
  }
  function vol(x, p, paint, o = {}) { // khối nổi: màu nền + hoạ tiết + bóng bụng + viền sáng lưng + nét
    fill(x, p, paint); const d = o.d || 22;
    if (o.deco) { x.save(); x.clip(p); o.deco(x); x.restore(); }
    inner(x, p, 0, -d, o.shade || 'rgba(8,16,60,.55)', d * .9);
    inner(x, p, 0, d * .42, o.rim || 'rgba(255,255,255,.7)', d * .3);
    if (o.edge) stroke(x, p, o.edge, o.ew || 2.5);
  }
  function fin(x, p, from, to, c0, c1, rays, edge, ew, ray = 'rgba(255,255,255,.45)') { // vây có gân
    fill(x, p, lin(x, from[0], from[1], to[0], to[1], c0, c1));
    x.save(); x.clip(p); x.strokeStyle = ray; x.lineWidth = ew * .9; x.beginPath();
    for (const [ex, ey] of rays) { x.moveTo(from[0], from[1]); x.quadraticCurveTo((from[0] + ex) / 2 + 4, (from[1] + ey) / 2 - 4, ex, ey); }
    x.stroke(); x.restore(); inner(x, p, 0, -5, 'rgba(60,10,30,.3)', 8); stroke(x, p, edge, ew);
  }
  function scales(x, clip, x0, x1, y0, y1, s, dark, light) {
    x.save(); if (clip) x.clip(clip); x.lineWidth = s * .11;
    for (let cx = x0, n = 0; cx <= x1; cx += s * .7, n++) for (let cy = y0 + (n % 2) * s * .46; cy <= y1; cy += s * .92) {
      x.strokeStyle = dark; x.beginPath(); x.arc(cx, cy, s * .55, PI * .56, PI * 1.44); x.stroke();
      x.strokeStyle = light; x.beginPath(); x.arc(cx + s * .12, cy, s * .55, PI * .7, PI * 1.3); x.stroke();
    }
    x.restore();
  }
  function eye(x, cx, cy, r, iris = '#ff9a16', light = '#ffe680') { // mắt to, long lanh
    x.save(); x.translate(cx, cy);
    fill(x, E(0, 0, r * 1.18), 'rgba(20,6,10,.45)');
    fill(x, E(0, 0, r), rad(x, -r * .2, -r * .3, 0, r * 1.35, '#ffffff', '#ffffff', '#a9bfd6'));
    fill(x, E(r * .17, r * .02, r * .72), rad(x, r * .17, r * .34, 0, r * .9, light, iris, '#2a0d04'));
    fill(x, E(r * .22, 0, r * .4, r * .45), '#0b0508');
    fill(x, E(r * .42, -r * .3, r * .23), '#fff'); fill(x, E(-r * .04, r * .36, r * .1), 'rgba(255,255,255,.85)');
    stroke(x, E(0, 0, r), 'rgba(25,8,10,.85)', r * .13); x.restore();
  }
  function blink(g, t, x, y, r, lid) {
    if ((t * .9 + x * .017) % 3.4 > .13) return;
    g.fillStyle = lid; g.beginPath(); g.arc(x, y, r * 1.08, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(30,10,12,.85)'; g.lineWidth = r * .2; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + r * .7, x + r, y); g.stroke();
  }
  function wave(g, s, t, amp, sp, head, len = 3.4, n = 11) { // uốn thân: lát dọc, càng về đuôi lắc càng mạnh
    const cw = s.c.width, ch = s.c.height, span = head - s.x;
    const off = (x) => { const u = x < head ? (head - x) / span : 0; return Math.sin(t * sp - u * len) * amp * u * u; };
    let p0 = 0, xa = s.x, da = off(xa);
    for (let i = 1; i <= n; i++) {
      const p1 = Math.round(cw * i / n), xb = s.x + s.w * p1 / cw, db = off(xb), sw = Math.min(cw - p0, p1 - p0 + 1);
      g.save(); g.transform(1, (db - da) / (xb - xa), 0, 1, xa, da); g.drawImage(s.c, p0, 0, sw, ch, 0, s.y, sw * s.w / cw, s.h); g.restore();
      p0 = p1; xa = xb; da = db;
    }
  }
  function bend(g, s, spine, n, lap = 1.6) { // quấn một dải thẳng (x = 0..dài) theo đường xương sống spine(u)
    const cw = s.c.width, ch = s.c.height, step = cw / n; let p = spine(0);
    for (let i = 0; i < n; i++) {
      const q = spine((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], p0 = Math.floor(step * i), sw = Math.min(cw - p0, Math.ceil(step * lap));
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(dy, dx)); g.drawImage(s.c, p0, 0, sw, ch, 0, s.y, Math.hypot(dx, dy) * sw / step, s.h); g.restore(); p = q;
    }
  }
  const bez = (a, b, c, d) => (u) => { const v = 1 - u, k0 = v * v * v, k1 = 3 * v * v * u, k2 = 3 * v * u * u, k3 = u * u * u; return [a[0] * k0 + b[0] * k1 + c[0] * k2 + d[0] * k3, a[1] * k0 + b[1] * k1 + c[1] * k2 + d[1] * k3]; };
  function taper(fn, width, n = 14) { // hình ống thon dần dọc theo đường cong
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, c = fn(u), a = fn(Math.max(0, u - .02)), b = fn(Math.min(1, u + .02)), dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, w = width(u);
      L.push([c[0] - dy / m * w, c[1] + dx / m * w]); R.push([c[0] + dy / m * w, c[1] - dx / m * w]);
    }
    const p = new Path2D(); p.moveTo(L[0][0], L[0][1]); for (let i = 1; i <= n; i++) p.lineTo(L[i][0], L[i][1]); for (let i = n; i >= 0; i--) p.lineTo(R[i][0], R[i][1]); p.closePath(); return p;
  }
  const glows = {};
  function glow(g, rgb, x, y, r, a = 1) {
    const s = glows[rgb] || (glows[rgb] = sprite(-100, -100, 100, 100, .6, (c) => fill(c, E(0, 0, 100), rad(c, 0, 0, 0, 100, `rgba(${rgb},.8)`, [.45, `rgba(${rgb},.36)`], [1, `rgba(${rgb},0)`]))));
    const A = g.globalAlpha, op = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; g.globalAlpha = A * a; g.drawImage(s.c, x - r, y - r, r * 2, r * 2); g.globalAlpha = A; g.globalCompositeOperation = op;
  }
  function sparkle(g, t, n, rx, ry, size, color = '#fff7c0', ox = 0, oy = 0) {
    g.fillStyle = color; g.beginPath();
    for (let i = 0; i < n; i++) {
      const c = t * .8 + i / n, p = c % 1, s = Math.floor(c) * 1.71 + i * 2.39, x = ox + Math.cos(s * 2.3) * rx, y = oy + Math.sin(s * 1.37 + i) * ry, q = Math.abs(Math.sin(p * PI)) * size;
      g.moveTo(x, y - q); g.quadraticCurveTo(x, y, x + q, y); g.quadraticCurveTo(x, y, x, y + q); g.quadraticCurveTo(x, y, x - q, y); g.quadraticCurveTo(x, y, x, y - q);
    }
    g.fill();
  }
  const mirrored = (g) => { const m = g.getTransform(); return m.a * m.d - m.b * m.c < 0; }; // chữ/đồng hồ không bị lật ngược
  const paddle = (k, len, wid, c0, c1, edge) => sprite(-len - 6, -wid - 6, 10, wid + 6, k, (x) => // vây ngực/chèo: gốc ở (0,0), chĩa về -X
    fin(x, P(`M0 ${-wid * .3} C${-len * .35} ${-wid} ${-len * .85} ${-wid * .5} ${-len} ${wid * .45} C${-len * .7} ${wid * .9} ${-len * .25} ${wid * .6} 0 ${wid * .3} Z`), [0, 0], [-len, wid * .4], c0, c1, [[-len, 0], [-len, wid * .5], [-len * .8, wid], [-len * .8, -wid * .5]], edge, 1.4 / k));

  /* ---------- cá thường ---------- */
  const MAKE = {
    long(k) { // cá bạc nhỏ
      const e = 1.2 / k, B = P('M126 4 C106 -34 38 -54 -28 -34 C-54 -24 -68 -13 -86 -9 L-86 11 C-68 16 -54 30 -28 40 C38 58 106 40 126 4 Z');
      const s = sprite(-172, -92, 134, 92, k, (x) => {
        fin(x, P('M-76 -7 C-104 -20 -126 -56 -166 -64 C-150 -32 -136 -10 -126 1 C-136 14 -150 34 -166 68 C-126 58 -104 22 -76 10 Z'), [-76, 0], [-166, 0], '#2f86c8', '#9ff0ff', [[-166, -60], [-150, -34], [-150, 36], [-166, 62]], '#12507f', e);
        fin(x, P('M36 -40 C14 -82 -26 -86 -56 -68 C-36 -58 -32 -44 -30 -30 Z'), [10, -38], [-40, -82], '#1d6fb0', '#8fe6ff', [[-40, -76], [-16, -80], [-52, -68]], '#12507f', e);
        fin(x, P('M-6 40 C-22 72 -46 76 -62 68 C-46 56 -42 42 -40 30 Z'), [-10, 36], [-50, 72], '#3b97d0', '#c8f6ff', [[-48, 70], [-60, 66]], '#12507f', e);
        vol(x, B, lin(x, 0, -48, 0, 48, '#0d4a86', [.3, '#2f97d6'], [.55, '#c9f0ff'], '#ffffff'), {
          d: 20, edge: '#10446e', ew: e, deco: () => {
            fill(x, P('M110 -4 C60 -16 0 -12 -86 -2 L-86 4 C0 8 60 6 110 -4 Z'), lin(x, -80, 0, 100, 0, '#ffd23f', '#ff5a7a'));
            scales(x, null, -70, 40, -30, 30, 22, 'rgba(20,80,140,.28)', 'rgba(255,255,255,.45)');
          },
        });
        stroke(x, P('M58 -30 C44 -10 44 16 56 34'), 'rgba(16,68,110,.6)', e);
        gloss(x, B, 30, -24, 62, 11, .9, -.04);
        eye(x, 84, -7, 23, '#1d7fe0', '#9ff6ff'); stroke(x, P('M124 8 Q112 14 101 13'), '#10446e', e);
      });
      const fl = paddle(k, 46, 17, '#2f86c8', '#d8fbff', '#12507f');
      return (g, t) => { wave(g, s, t, 26, 13, 45); at(g, fl, 36, 14, -.35 + Math.sin(t * 12) * .4); blink(g, t, 84, -7, 23, '#3f9fd6'); };
    },

    he(k) { // cá hề
      const e = 1.3 / k, B = P('M110 6 C108 -40 58 -70 2 -67 C-40 -62 -60 -30 -84 -19 L-84 21 C-60 34 -40 64 2 68 C60 70 106 46 110 6 Z');
      const edge = '#1c1018';
      const s = sprite(-166, -108, 118, 106, k, (x) => {
        const f = (d, a, b, rays) => { const p = P(d); fin(x, p, a, b, '#ff7a0a', '#ffd04a', rays, edge, e * 2.4); stroke(x, p, '#fff', e * .5); };
        f('M-76 -17 C-100 -54 -142 -58 -153 -36 C-163 -10 -163 14 -153 40 C-140 62 -100 56 -76 19 Z', [-76, 0], [-156, 0], [[-150, -40], [-160, -14], [-160, 16], [-150, 42]]);
        f('M54 -54 C42 -94 14 -100 -2 -80 C-16 -102 -54 -92 -62 -36 C-30 -62 14 -68 54 -54 Z', [0, -54], [-10, -98], [[20, -94], [42, -84], [-20, -94], [-50, -76]]);
        f('M14 60 C2 98 -40 98 -58 36 C-32 58 -10 64 14 60 Z', [-10, 55], [-35, 94], [[-6, 88], [-30, 90], [-48, 70]]);
        vol(x, B, lin(x, 0, -68, 0, 68, '#d23a02', [.35, '#ff7408'], [.7, '#ff9c1c'], '#ffd35e'), {
          d: 26, edge, ew: e * 1.3, deco: () => {
            for (const d of ['M54 -80 C34 -30 34 30 56 80 L28 80 C8 30 8 -30 26 -80 Z', 'M-4 -80 C-20 -44 -18 -10 10 0 C-18 14 -20 46 -6 80 L-34 80 C-46 30 -46 -30 -30 -80 Z', 'M-64 -60 C-74 -20 -74 20 -64 60 L-82 60 C-90 20 -90 -20 -82 -60 Z']) shape(x, P(d), lin(x, 0, -70, 0, 70, '#c9d8ea', '#ffffff', '#d5e2f2'), edge, e * 2.2);
          },
        });
        gloss(x, B, 24, -38, 58, 16, .75, -.06);
        stroke(x, P('M54 -34 C44 -8 44 20 56 40'), 'rgba(28,16,24,.4)', e);
        eye(x, 76, -15, 23, '#ff8a00'); stroke(x, P('M109 16 Q96 30 80 24'), edge, e * 1.2);
      });
      const fl = paddle(k, 52, 26, '#ff7a0a', '#ffe27a', edge);
      return (g, t) => { wave(g, s, t, 20, 9, 45); at(g, fl, 30, 22, -.35 + Math.sin(t * 9) * .45); blink(g, t, 76, -15, 23, '#ff7a10'); };
    },

    ro(k) { // cá rô đồng
      const e = 1.3 / k, edge = '#1f3a10', B = P('M124 9 C112 -26 62 -68 2 -67 C-40 -63 -60 -34 -88 -17 L-88 19 C-62 34 -30 60 12 60 C62 62 106 42 124 9 Z');
      const s = sprite(-168, -116, 132, 108, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#4f7a1c', '#ffa42a', rays, edge, e);
        f('M-80 -14 C-105 -40 -132 -66 -156 -56 C-140 -26 -142 24 -158 62 C-130 66 -105 40 -80 17 Z', [-80, 0], [-156, 0], [[-150, -54], [-142, -20], [-144, 22], [-152, 58]]);
        f('M64 -52 L58 -100 L38 -70 L24 -112 L8 -74 L-10 -108 L-18 -70 L-42 -96 L-44 -64 C-58 -74 -72 -56 -68 -30 L0 -50 Z', [0, -50], [-8, -108], [[58, -100], [24, -112], [-10, -108], [-42, -96]]);
        f('M32 52 C22 88 -6 98 -24 90 C-6 76 -4 66 -2 52 Z', [12, 52], [-18, 92], [[-20, 88], [0, 86]]);
        f('M-28 52 C-36 80 -58 86 -72 72 C-58 60 -56 46 -56 32 Z', [-40, 48], [-68, 76], [[-60, 80], [-70, 70]]);
        vol(x, B, lin(x, 0, -68, 0, 62, '#173c14', [.3, '#4c8426'], [.65, '#b4d24a'], '#fbf3ba'), {
          d: 24, edge, ew: e * 1.2, deco: () => {
            scales(x, null, -84, 46, -54, 52, 24, 'rgba(20,50,8,.35)', 'rgba(245,255,170,.4)');
            for (let i = 0; i < 5; i++) fill(x, P(`M${36 - i * 28} -72 q14 30 ${-4} 92 q-14 -50 -12 -92 Z`), 'rgba(14,44,10,.55)');
          },
        });
        gloss(x, B, 30, -38, 56, 14, .65, -.08);
        stroke(x, P('M56 -42 C38 -14 40 22 58 44'), edge, e); stroke(x, P('M48 -36 C32 -12 34 18 50 36'), 'rgba(31,58,16,.4)', e);
        eye(x, 80, -20, 21, '#e8a200'); stroke(x, P('M122 12 Q106 26 86 22'), edge, e * 1.4); stroke(x, P('M122 9 Q108 12 96 9'), 'rgba(255,240,170,.8)', e);
      });
      const fl = paddle(k, 52, 22, '#6b8a20', '#ffc04a', edge);
      return (g, t) => { wave(g, s, t, 20, 8, 45); at(g, fl, 34, 20, -.35 + Math.sin(t * 8) * .42); blink(g, t, 80, -20, 21, '#5d9030'); };
    },

    buom(k) { // cá bướm
      const e = 1.3 / k, edge = '#5a2c00', B = P('M140 15 C120 9 106 -6 94 -24 C72 -64 32 -92 -14 -88 C-52 -82 -72 -44 -82 -16 L-82 18 C-72 46 -48 82 -8 88 C40 90 76 58 94 38 C106 25 120 23 140 21 Z');
      const s = sprite(-146, -136, 146, 136, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#ffb000', '#ff5a1f', rays, edge, e);
        f('M-76 -14 C-96 -32 -118 -52 -138 -42 C-128 -10 -128 12 -138 44 C-118 54 -96 34 -76 18 Z', [-76, 0], [-136, 0], [[-132, -40], [-128, -12], [-128, 14], [-132, 42]]);
        f('M54 -72 C22 -120 -30 -132 -90 -112 C-76 -82 -80 -52 -74 -30 C-50 -80 0 -94 54 -72 Z', [-10, -70], [-70, -122], [[-84, -110], [-50, -124], [-14, -122], [20, -106], [-76, -70]]);
        f('M44 68 C12 120 -40 126 -88 98 C-74 76 -78 48 -74 28 C-48 78 0 90 44 68 Z', [-10, 68], [-70, 116], [[-82, 98], [-50, 116], [-14, 114], [18, 100]]);
        vol(x, B, lin(x, 0, -90, 0, 90, '#f08a00', [.3, '#ffc400'], [.62, '#ffe23c'], '#fffbd0'), {
          d: 28, shade: 'rgba(120,50,0,.45)', edge, ew: e * 1.2, deco: () => {
            x.strokeStyle = 'rgba(30,70,160,.5)'; x.lineWidth = 5; for (let i = -5; i < 6; i++) { x.beginPath(); x.moveTo(-90, i * 26 + 30); x.quadraticCurveTo(-20, i * 26, 40, i * 26 - 50); x.stroke(); }
            shape(x, P('M88 -92 C62 -36 62 36 88 92 L58 96 C32 36 32 -36 58 -96 Z'), lin(x, 0, -80, 0, 80, '#05060f', '#2b2f52', '#05060f'), '#fff', 7);
            fill(x, E(-46, -40, 25), '#fff'); fill(x, E(-46, -40, 19), rad(x, -52, -46, 0, 24, '#4a6ad0', '#070a20'));
          },
        });
        gloss(x, B, 12, -56, 52, 18, .75, -.12);
        eye(x, 68, -18, 19, '#d97700'); stroke(x, P('M138 19 Q128 22 119 19'), edge, e * 1.3);
      });
      const fl = paddle(k, 48, 22, '#ff9d00', '#fff2a0', edge);
      return (g, t) => { wave(g, s, t, 18, 8, 40, 3); at(g, fl, 20, 24, -.3 + Math.sin(t * 9) * .45); blink(g, t, 68, -18, 19, '#2b2f52'); };
    },

    chep(k) { // cá chép đỏ
      const e = 1.3 / k, edge = '#7c1204', B = P('M130 10 C124 -30 82 -70 20 -73 C-30 -73 -56 -34 -86 -19 L-86 19 C-56 33 -30 63 20 68 C80 70 124 45 130 10 Z');
      const s = sprite(-188, -122, 138, 116, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#e8260e', '#ffd257', rays, edge, e, 'rgba(255,245,190,.65)');
        f('M-76 -17 C-100 -30 -126 -84 -182 -90 C-172 -64 -154 -46 -148 -30 C-154 -18 -150 -8 -136 0 C-150 10 -154 20 -148 32 C-154 48 -172 66 -182 92 C-126 86 -100 34 -76 19 Z', [-76, 0], [-182, 0], [[-178, -86], [-160, -60], [-150, -34], [-140, -4], [-150, 36], [-162, 64], [-178, 88]]);
        f('M60 -63 C38 -110 -6 -120 -36 -104 C-30 -90 -46 -86 -62 -80 C-50 -68 -48 -50 -48 -40 C-10 -66 20 -70 60 -63 Z', [0, -60], [-44, -108], [[30, -100], [2, -114], [-30, -106], [-56, -80]]);
        f('M42 58 C32 98 6 112 -20 108 C-4 90 -4 72 4 56 Z', [24, 58], [-14, 108], [[-16, 104], [0, 100], [14, 90]]);
        f('M-30 54 C-38 86 -60 96 -82 86 C-64 68 -64 52 -60 36 Z', [-42, 50], [-76, 88], [[-78, 84], [-60, 90], [-46, 76]]);
        vol(x, B, lin(x, 0, -73, 0, 68, '#9c060e', [.28, '#e6251a'], [.55, '#ff6a1c'], [.8, '#ffc04a'], '#fff0b8'), {
          d: 26, shade: 'rgba(110,0,20,.45)', rim: 'rgba(255,230,160,.85)', edge, ew: e * 1.2, deco: () => {
            scales(x, null, -84, 52, -68, 64, 28, 'rgba(120,8,0,.5)', 'rgba(255,224,110,.75)');
            fill(x, P('M58 -90 C34 -30 36 30 60 90 L150 90 L150 -90 Z'), lin(x, 0, -60, 0, 60, '#c81410', '#ff5a1c', '#ffd070'));
          },
        });
        stroke(x, P('M58 -58 C36 -26 36 28 60 56'), edge, e * 1.3); stroke(x, P('M66 -54 C46 -24 46 24 68 50'), 'rgba(255,220,120,.6)', e);
        gloss(x, B, 30, -42, 70, 18, .8, -.07);
        eye(x, 88, -17, 21, '#ffb300'); shape(x, P('M130 8 C138 14 136 26 124 30 C116 30 112 24 116 18 Z'), '#ff9a4a', edge, e);
        stroke(x, P('M112 -44 Q96 -52 76 -44'), 'rgba(110,10,0,.7)', e * 1.4);
      });
      const fl = paddle(k, 66, 30, '#f04010', '#ffe58a', edge);
      return (g, t) => {
        wave(g, s, t, 26, 6.5, 45, 3.6); at(g, fl, 34, 26, -.4 + Math.sin(t * 7) * .4);
        g.strokeStyle = '#d8340c'; g.lineWidth = 4.5; const w = Math.sin(t * 5) * 8; g.beginPath(); g.moveTo(118, 28); g.quadraticCurveTo(128, 56, 104, 66 + w); g.moveTo(126, 22); g.quadraticCurveTo(152, 40, 146, 62 - w); g.stroke();
        blink(g, t, 88, -17, 21, '#d8281a');
      };
    },

    tre(k) { // cá trê
      const e = 1.3 / k, edge = '#0d1018', B = P('M138 10 C138 -22 112 -42 72 -46 C30 -54 -20 -42 -90 -15 L-132 -9 L-132 11 L-90 18 C-30 40 30 54 82 48 C120 44 138 32 138 10 Z');
      const s = sprite(-190, -100, 146, 92, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#2c3446', '#7d8aa8', rays, edge, e, 'rgba(190,210,255,.35)');
        f('M-124 -7 C-142 -36 -172 -44 -182 -22 C-188 -4 -188 8 -182 26 C-170 46 -140 36 -124 9 Z', [-124, 0], [-184, 0], [[-176, -30], [-186, -8], [-184, 16], [-172, 36]]);
        f('M4 40 C-18 72 -84 62 -124 10 L-60 20 Z', [-20, 20], [-60, 70], [[-10, 58], [-34, 66], [-60, 62], [-90, 46], [-110, 28]]);
        f('M38 -46 C26 -90 4 -98 -8 -92 C2 -76 -2 -62 -2 -43 Z', [18, -46], [-6, -94], [[-4, -90], [12, -84]]);
        vol(x, B, lin(x, 0, -50, 0, 52, '#0e121e', [.35, '#303a52'], [.66, '#7b879c'], '#f0e9d8'), {
          d: 22, shade: 'rgba(0,5,25,.55)', rim: 'rgba(170,215,255,.75)', edge, ew: e * 1.2, deco: () => {
            x.fillStyle = 'rgba(5,8,18,.45)'; for (let i = 0; i < 24; i++) { x.beginPath(); x.ellipse(-110 + i * 9.5, -20 + Math.sin(i * 2.7) * 18, 5 + (i % 3) * 2, 4, 0, 0, TAU); x.fill(); }
          },
        });
        gloss(x, B, 52, -26, 68, 12, .7, .06);
        stroke(x, P('M66 -40 C50 -14 52 22 68 42'), 'rgba(0,0,0,.55)', e);
        shape(x, P('M138 14 C120 30 96 30 80 18 C100 22 122 18 138 14 Z'), '#c2606a', edge, e);
        eye(x, 106, -18, 15, '#c8a020');
      });
      const fl = paddle(k, 58, 24, '#2c3446', '#93a0bc', edge);
      return (g, t) => {
        wave(g, s, t, 30, 6, 60, 4.2); at(g, fl, 42, 24, -.4 + Math.sin(t * 6) * .35);
        const w = Math.sin(t * 4) * 12, v = Math.sin(t * 4 + 1.6) * 12; g.lineWidth = 4.2; g.strokeStyle = '#242c40'; g.beginPath();
        g.moveTo(128, 2); g.bezierCurveTo(176, -10, 170, -54 + w, 126, -74 + w * 1.4); g.moveTo(130, 16); g.bezierCurveTo(172, 30, 158, 66 + v, 104, 80 + v);
        g.moveTo(112, 30); g.quadraticCurveTo(122, 66, 78 + w, 74); g.stroke(); blink(g, t, 106, -18, 15, '#3a455e');
      };
    },

    lixi(k) { // cá lì xì
      const e = 1.3 / k, edge = '#6d0008', B = P('M120 8 C114 -52 62 -86 6 -84 C-46 -78 -62 -36 -88 -19 L-88 19 C-62 36 -46 78 6 85 C64 86 114 62 120 8 Z');
      const s = sprite(-188, -134, 128, 128, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#ff9d00', '#fff09a', rays, '#9a5200', e, 'rgba(255,255,255,.7)');
        f('M-78 -18 C-106 -40 -124 -96 -180 -92 C-164 -70 -150 -50 -154 -32 C-158 -16 -146 -8 -132 0 C-146 10 -158 18 -154 34 C-150 52 -164 70 -180 94 C-124 98 -106 40 -78 20 Z', [-78, 0], [-180, 0], [[-174, -88], [-156, -56], [-152, -26], [-140, -2], [-152, 30], [-158, 62], [-174, 90]]);
        f('M58 -70 C40 -124 -14 -132 -54 -112 C-42 -98 -54 -90 -70 -88 C-58 -74 -56 -54 -56 -42 C-14 -80 24 -84 58 -70 Z', [0, -70], [-56, -122], [[30, -112], [-4, -126], [-40, -118], [-66, -90]]);
        f('M36 76 C24 118 -14 128 -50 116 C-34 104 -40 90 -46 62 Z', [10, 74], [-40, 120], [[-40, 112], [-16, 122], [8, 112]]);
        vol(x, B, lin(x, 0, -84, 0, 85, '#8c0010', [.3, '#e00f1c'], [.68, '#ff3a2a'], '#ff8a50'), {
          d: 30, shade: 'rgba(70,0,30,.55)', rim: 'rgba(255,190,150,.85)', edge, ew: e * 1.3, deco: () => {
            scales(x, null, -86, 50, -70, 70, 30, 'rgba(100,0,0,.3)', 'rgba(255,205,80,.55)');
            stroke(x, P('M-70 -54 C-20 -20 30 -20 74 -68'), '#ffcf2e', 9); stroke(x, P('M-70 -44 C-20 -10 30 -10 80 -60'), 'rgba(255,240,160,.8)', 3);
          },
        });
        fill(x, E(-8, 8, 47), rad(x, -22, -8, 0, 66, '#fff8c0', '#ffc61a', '#b26a00')); stroke(x, E(-8, 8, 47), '#8a4a00', e * 1.3); stroke(x, E(-8, 8, 38), '#e8960a', e * 1.6);
        for (let i = 0; i < 16; i++) fill(x, E(-8 + Math.cos(i * TAU / 16) * 42.5, 8 + Math.sin(i * TAU / 16) * 42.5, 2.6), '#fffbe0');
        gloss(x, B, 30, -52, 58, 19, .85, -.1);
        eye(x, 78, -18, 22, '#e09000'); shape(x, P('M118 18 C124 30 110 40 96 32 C104 30 112 24 118 18 Z'), '#ffb08a', edge, e);
      });
      const q = sprite(-34, -34, 34, 34, k, (x) => { x.font = '900 60px "Segoe UI",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#fff6c8'; x.strokeText('?', 0, 3); x.fillStyle = '#c30d18'; x.fillText('?', 0, 3); });
      const fl = paddle(k, 60, 30, '#ffae00', '#fff6b0', '#9a5200');
      return (g, t) => {
        glow(g, '255,200,60', 0, 0, 185, .45 + Math.sin(t * 4) * .12);
        wave(g, s, t, 22, 7, 45, 3.4); at(g, fl, 36, 38, -.35 + Math.sin(t * 8) * .4);
        g.save(); g.translate(-8, 8); if (mirrored(g)) g.scale(-1, 1); g.scale(1 + Math.sin(t * 6) * .07, 1 + Math.sin(t * 6) * .07); put(g, q); g.restore();
        blink(g, t, 78, -18, 22, '#e8201a'); sparkle(g, t, 5, 140, 100, 20);
      };
    },

    kiem(k) { // cá kiếm
      const e = 1.2 / k, edge = '#06123a', B = P('M114 -2 C92 -38 42 -52 -10 -43 C-60 -33 -90 -13 -122 -8 L-122 9 C-90 13 -60 31 -10 37 C42 42 90 30 114 9 Z');
      const s = sprite(-188, -116, 204, 94, k, (x) => {
        const f = (d, a, b, rays) => fin(x, P(d), a, b, '#0f2f86', '#3fc8ff', rays, edge, e, 'rgba(200,245,255,.6)');
        f('M-114 -7 C-132 -32 -142 -64 -182 -86 C-163 -42 -158 -20 -156 0 C-158 20 -163 42 -182 88 C-142 64 -132 34 -114 9 Z', [-114, 0], [-182, 0], [[-176, -78], [-164, -44], [-164, 44], [-176, 80]]);
        f('M64 -40 C58 -96 28 -110 8 -100 C4 -87 -6 -85 -16 -88 C-20 -70 -36 -64 -50 -64 C-50 -52 -56 -42 -62 -30 C-20 -46 30 -48 64 -40 Z', [10, -40], [0, -108], [[44, -94], [24, -106], [2, -96], [-18, -86], [-48, -64], [-60, -32]]);
        f('M-20 36 C-34 66 -52 70 -66 64 C-52 50 -52 40 -54 28 Z', [-30, 34], [-58, 68], [[-56, 64], [-64, 60]]);
        shape(x, P('M102 -8 C140 -4 170 -2 200 2 C170 4 140 7 106 12 Z'), lin(x, 0, -8, 0, 12, '#0c2056', '#4f7cc0', '#cfe6ff'), edge, e);
        vol(x, B, lin(x, 0, -48, 0, 40, '#061446', [.35, '#14479c'], [.55, '#3d9fe0'], [.68, '#cfeaff'], '#ffffff'), {
          d: 18, rim: 'rgba(120,230,255,.85)', edge, ew: e * 1.2, deco: () => {
            x.fillStyle = 'rgba(150,240,255,.45)'; for (let i = 0; i < 8; i++) { x.beginPath(); x.ellipse(56 - i * 22, -14, 4, 20 - i, .25, 0, TAU); x.fill(); }
            stroke(x, P('M100 6 C40 0 -40 4 -120 0'), '#ffd84a', 4);
          },
        });
        gloss(x, B, 30, -25, 66, 9, .85);
        stroke(x, P('M52 -34 C40 -12 40 14 54 32'), 'rgba(4,16,60,.6)', e);
        eye(x, 76, -11, 17, '#d8a000'); stroke(x, P('M114 8 Q96 16 82 12'), edge, e);
      });
      const fl = paddle(k, 78, 20, '#14479c', '#9fe4ff', edge);
      return (g, t) => { wave(g, s, t, 24, 9, 40, 3.2, 13); at(g, fl, 36, 18, -.5 + Math.sin(t * 7) * .22); blink(g, t, 76, -11, 17, '#2a70c0'); sparkle(g, t, 2, 100, 30, 14, '#dff8ff'); };
    },

    noc(k) { // cá nóc ôm bom
      const e = 1.3 / k, edge = '#5a3000', B = E(0, 6, 86, 82);
      const s = sprite(-150, -120, 134, 120, k, (x) => {
        fin(x, P('M-70 -6 C-100 -34 -134 -38 -142 -18 C-132 -2 -132 16 -142 34 C-120 48 -92 38 -70 20 Z'), [-70, 8], [-140, 6], '#e08a10', '#ffe27a', [[-138, -26], [-132, 0], [-138, 30]], edge, e);
        for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + .1, c = Math.cos(a), n = Math.sin(a); shape(x, P(`M${c * 80 - n * 12} ${6 + n * 76 + c * 12} L${c * 110} ${6 + n * 106} L${c * 80 + n * 12} ${6 + n * 76 - c * 12} Z`), lin(x, c * 80, 6 + n * 76, c * 110, 6 + n * 106, '#c98a12', '#fff3c0'), edge, e); }
        vol(x, B, lin(x, 0, -76, 0, 88, '#8a5200', [.3, '#e09a10'], [.55, '#ffd23c'], [.66, '#fff3c8'], '#fffdf2'), {
          d: 34, shade: 'rgba(120,50,0,.45)', edge, ew: e * 1.3, deco: () => {
            x.fillStyle = 'rgba(110,55,0,.55)'; for (const [a, b, r] of [[-56, -34, 11], [-28, -52, 8], [-60, -2, 8], [-30, -22, 7], [2, -60, 9], [30, -56, 6], [-40, 14, 5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
            for (let i = 0; i < 9; i++) { const a = -60 + i * 16; stroke(x, P(`M${a} ${40 + Math.sin(i * 2.2) * 8} l-7 12`), '#d9a84a', 5); }
          },
        });
        gloss(x, B, 10, -40, 56, 24, .7, -.2);
        eye(x, 42, -14, 27, '#e07000'); eye(x, 80, -18, 15, '#e07000');
        stroke(x, P('M14 -48 Q40 -46 66 -30'), edge, e * 3.4); stroke(x, P('M72 -36 Q84 -42 94 -34'), edge, e * 2.6);
        shape(x, E(78, 30, 16, 14), '#ff8a70', edge, e); fill(x, E(80, 31, 8, 7), '#5a0c10');
        fill(x, E(52, 22, 13, 8), 'rgba(255,90,80,.4)');
      });
      const bomb = sprite(-52, -62, 52, 46, k, (x) => {
        fill(x, E(0, 0, 40), rad(x, -14, -16, 0, 60, '#7c86a8', '#242838', '#05060c')); stroke(x, E(0, 0, 40), '#000', e);
        stroke(x, P('M-38 4 C-14 18 14 18 38 4'), '#d01a1a', 11); stroke(x, P('M-37 1 C-14 14 14 14 37 1'), '#ff8a5a', 3);
        gloss(x, E(0, 0, 40), -14, -18, 18, 13, .95, -.6);
        shape(x, P('M-20 -46 L2 -46 L5 -32 L-23 -32 Z'), lin(x, -20, 0, 5, 0, '#7a4a08', '#ffe08a', '#a86a10'), '#3a2000', e);
        stroke(x, P('M-9 -46 C-8 -60 -22 -58 -30 -54'), '#c8a06a', 5);
      });
      const fl = paddle(k, 46, 24, '#e08a10', '#fff0a0', edge);
      return (g, t) => {
        const b = 1 + Math.sin(t * 3.2) * .035;
        g.save(); g.rotate(Math.sin(t * 2) * .06); g.scale(b, 2 - b); put(g, s); at(g, fl, 6, 26, -.2 + Math.sin(t * 11) * .5); at(g, bomb, -22, -86, -.12);
        const fx = -55, fy = -141 + Math.sin(t * 9) * 2; glow(g, '255,170,40', fx, fy, 34 + Math.sin(t * 30) * 8, .9); sparkle(g, t * 6, 5, 16, 16, 13, '#fff6a0', fx, fy); sparkle(g, t * 4.3, 3, 10, 10, 17, '#ff8a20', fx, fy);
        blink(g, t, 42, -14, 27, '#e8a818'); g.restore();
      };
    },

    ngua(k) { // cá ngựa
      const e = 1.3 / k, edge = '#7a2e00';
      const t1 = bez([0, -52], [-52, -18], [26, 18], [-6, 56]), t2 = bez([-6, 56], [-40, 92], [-14, 132], [14, 112]), t3 = bez([14, 112], [34, 96], [18, 74], [2, 88]);
      const spine = (u) => u < .48 ? t1(u / .48) : u < .82 ? t2((u - .48) / .34) : t3((u - .82) / .18);
      const width = (u) => u < .48 ? 27 + Math.sin(u / .48 * PI) * 9 - u / .48 * 9 : 18 * (1 - (u - .48) / .52) + 3;
      const s = sprite(-58, -124, 118, 130, k, (x) => {
        const body = taper(spine, width, 40);
        for (let i = 0; i < 9; i++) { const u = .04 + i * .085, c = spine(u), a = spine(u + .02), dx = a[0] - c[0], dy = a[1] - c[1], m = Math.hypot(dx, dy), nx = dy / m, ny = -dx / m, w = width(u); const sign = i < 6 ? -1 : 1; shape(x, P(`M${c[0] + nx * w * .8 * sign} ${c[1] + ny * w * .8 * sign} L${c[0] + nx * (w + 14) * sign} ${c[1] + ny * (w + 14) * sign} L${c[0] + nx * w * .7 * sign + dx / m * 14} ${c[1] + ny * w * .7 * sign + dy / m * 14} Z`), '#ffb030', edge, e); }
        vol(x, body, lin(x, -40, -60, 40, 100, '#ffd23a', '#ff8a10', '#e8501a'), {
          d: 16, shade: 'rgba(130,30,0,.5)', edge, ew: e, deco: () => { for (let i = 1; i < 22; i++) { const u = i / 22.5, c = spine(u), a = spine(u + .02), m = Math.hypot(a[0] - c[0], a[1] - c[1]), nx = (a[1] - c[1]) / m, ny = -(a[0] - c[0]) / m, w = width(u); stroke(x, P(`M${c[0] - nx * w} ${c[1] - ny * w} Q${c[0] + (a[0] - c[0]) / m * 7} ${c[1] + (a[1] - c[1]) / m * 7} ${c[0] + nx * w} ${c[1] + ny * w}`), i % 2 ? 'rgba(160,50,0,.5)' : 'rgba(255,240,150,.7)', e * 1.4); } },
        });
        const snout = P('M22 -82 C50 -72 74 -64 98 -66 C108 -68 112 -46 100 -46 C76 -48 50 -46 24 -48 Z');
        vol(x, snout, lin(x, 0, -76, 0, -44, '#ffbe2a', '#ff7a10'), { d: 9, edge, ew: e, shade: 'rgba(130,30,0,.5)' });
        for (const d of ['M-20 -86 L-26 -116 L-4 -94 Z', 'M-8 -92 L0 -122 L12 -94 Z', 'M8 -92 L28 -112 L24 -88 Z']) shape(x, P(d), lin(x, 0, -120, 0, -90, '#fff0a0', '#ff8a10'), edge, e);
        const head = E(6, -68, 31, 29, -.2);
        vol(x, head, rad(x, 14, -80, 2, 48, '#ffe066', '#ff9a14', '#e0541a'), { d: 12, edge, ew: e, shade: 'rgba(130,30,0,.45)' });
        gloss(x, head, 10, -86, 20, 9, .85, -.2); gloss(x, body, 6, -20, 9, 34, .55, .25);
        eye(x, 16, -72, 15, '#1a9a70', '#a8ffd0'); stroke(x, P('M99 -56 L108 -56'), edge, e); fill(x, E(-4, -54, 8, 5), 'rgba(255,70,60,.45)');
      });
      return (g, t) => {
        g.save(); g.translate(0, Math.sin(t * 2.4) * 5); g.rotate(Math.sin(t * 1.7) * .07);
        const fx = -24, fy = -4, f = Math.sin(t * 22); g.fillStyle = 'rgba(255,214,70,.85)'; g.strokeStyle = edge; g.lineWidth = 2.4; g.beginPath(); g.moveTo(fx, fy - 26);
        for (let i = 0; i <= 6; i++) { const v = i / 6, y = fy - 28 + v * 62, x = fx - 36 - Math.sin(v * PI) * 16 + Math.sin(t * 22 + i * 1.4) * 6; g.lineTo(x, y); }
        g.lineTo(fx + 4, fy + 28); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (let i = 1; i < 6; i++) { g.moveTo(fx, fy - 20 + i * 8); g.lineTo(fx - 40 - f * 3, fy - 28 + i * 10.4); } g.stroke();
        put(g, s); blink(g, t, 16, -72, 15, '#ff9a14'); g.restore();
      };
    },

    tom(k) { // tôm càng xanh
      const e = 1.2 / k, edge = '#082a63';
      const s = sprite(-160, -74, 164, 70, k, (x) => {
        const blue = (y0, y1) => lin(x, 0, y0, 0, y1, '#0b47a0', '#2a93e8', '#c8f2ff');
        shape(x, P('M-100 22 C-124 2 -150 6 -156 20 C-140 22 -138 30 -154 36 C-152 56 -130 64 -106 44 Z'), lin(x, -100, 0, -156, 0, '#1d78d0', '#ff8a2a'), edge, e);
        for (let i = 5; i >= 0; i--) {
          const cx = 4 - i * 21, cy = -10 + i * i * 1.5, rx = 27 - i * 1.6, ry = 31 - i * 3, seg = E(cx, cy, rx, ry, -.1 - i * .09);
          vol(x, seg, blue(cy - ry, cy + ry), { d: 11, edge, ew: e, rim: 'rgba(180,240,255,.9)' }); gloss(x, seg, cx + 3, cy - ry * .55, rx * .7, 7, .8, -.2);
          stroke(x, P(`M${cx - rx * .55} ${cy - ry * .4} Q${cx - rx} ${cy} ${cx - rx * .55} ${cy + ry * .5}`), '#ffab4a', e * 1.1);
        }
        const head = P('M104 -12 C92 -40 52 -48 14 -40 C0 -16 2 14 14 30 C52 36 96 16 104 -12 Z');
        vol(x, head, blue(-46, 34), { d: 15, edge, ew: e * 1.2, rim: 'rgba(180,240,255,.9)' });
        shape(x, P('M62 -38 C96 -46 130 -56 160 -68 L150 -56 L146 -60 L138 -50 L132 -54 L122 -44 L116 -48 C110 -36 100 -30 92 -22 Z'), lin(x, 60, 0, 160, 0, '#2a93e8', '#ff8a2a'), edge, e);
        gloss(x, head, 44, -30, 36, 10, .9, -.15); stroke(x, P('M52 -36 C36 -10 40 14 54 26'), 'rgba(8,42,99,.6)', e);
        stroke(x, P('M90 -16 L96 -30'), edge, e * 4); eye(x, 98, -33, 13, '#222', '#456');
      });
      const claw = sprite(-10, -34, 124, 34, k, (x) => {
        const g2 = lin(x, 0, -20, 0, 20, '#1565c8', '#4fc0ff', '#0d4a9a');
        shape(x, taper(bez([0, 0], [20, 14], [34, 8], [50, -2]), () => 7), g2, edge, e);
        shape(x, P('M46 -8 C62 -24 90 -24 118 -10 C100 -10 82 -6 74 0 C88 4 102 8 114 14 C92 26 62 22 46 6 Z'), g2, edge, e);
        gloss(x, null, 68, -10, 22, 6, .85); fill(x, E(50, -2, 6), '#ff9a3a');
      });
      return (g, t) => {
        const w = Math.sin(t * 9);
        g.lineCap = 'round'; g.strokeStyle = '#ff9a3a'; g.lineWidth = 2.6; g.beginPath();
        g.moveTo(96, -26); g.bezierCurveTo(130, -84, 40, -110 + w * 6, -130, -76 + Math.sin(t * 3) * 14); g.moveTo(98, -24); g.bezierCurveTo(170, -80, 90, -130, -60, -118 + Math.sin(t * 3 + 2) * 12); g.stroke();
        at(g, claw, 62, 14, .08 + Math.sin(t * 2.7) * .1, .92);
        g.lineWidth = 6; g.strokeStyle = '#1668c0'; g.beginPath();
        for (let i = 0; i < 4; i++) { const x = 46 - i * 20, q = Math.sin(t * 10 + i * 1.3) * 9; g.moveTo(x, 18); g.lineTo(x + 8 + q * .4, 42); g.lineTo(x - 2 + q, 60); }
        g.stroke(); g.lineWidth = 5; g.strokeStyle = '#4fc0ff'; g.beginPath();
        for (let i = 0; i < 4; i++) { const x = -34 - i * 20, y = 18 + i * 5, q = Math.sin(t * 12 - i) * 8; g.moveTo(x, y); g.lineTo(x - 8 + q, y + 24); }
        g.stroke(); put(g, s); at(g, claw, 56, 26, .3 + Math.sin(t * 3) * .14); blink(g, t, 98, -33, 13, '#2a93e8');
      };
    },

    cua(k) { // cua
      const e = 1.3 / k, edge = '#6e1600';
      const red = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#ff9a2e', '#f4461a', '#a81a0c');
      const s = sprite(-108, -74, 108, 70, k, (x) => {
        for (const a of [-1, 1]) for (let i = 0; i < 3; i++) shape(x, P(`M${a * 86} ${-22 + i * 13} L${a * 106} ${-24 + i * 15} L${a * 86} ${-9 + i * 13} Z`), '#f4461a', edge, e);
        const B = P('M-92 -8 C-82 -54 -40 -62 0 -60 C40 -62 82 -54 92 -8 C86 34 44 54 0 54 C-44 54 -86 34 -92 -8 Z');
        vol(x, B, red(x, -62, 54), {
          d: 24, shade: 'rgba(90,0,10,.55)', rim: 'rgba(255,225,150,.85)', edge, ew: e * 1.3, deco: () => {
            fill(x, P('M-90 14 C-40 40 40 40 90 14 L90 60 L-90 60 Z'), lin(x, 0, 20, 0, 54, '#ffd58a', '#ffb060'));
            x.fillStyle = 'rgba(255,215,130,.75)'; for (const [a, b, r] of [[-54, -28, 7], [-36, -42, 4], [54, -28, 7], [36, -42, 4], [-66, -8, 4], [66, -8, 4], [0, -44, 5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
            stroke(x, P('M-40 -14 C-20 -30 20 -30 40 -14'), 'rgba(120,20,0,.45)', e * 1.4);
          },
        });
        gloss(x, B, -8, -40, 52, 15, .75);
        shape(x, P('M-26 22 C-12 40 12 40 26 22 C10 28 -10 28 -26 22 Z'), '#6a0a0a', edge, e); fill(x, P('M-14 27 l6 0 l-3 6 Z M8 27 l6 0 l-3 6 Z'), '#fff');
        fill(x, E(-48, 14, 13, 7), 'rgba(255,80,120,.45)'); fill(x, E(48, 14, 13, 7), 'rgba(255,80,120,.45)');
      });
      const hand = sprite(-52, -50, 52, 46, k, (x) => {
        const B = P('M-30 26 C-52 0 -42 -34 -8 -46 C4 -34 -2 -22 -10 -12 C6 -6 24 -8 34 -4 C40 22 14 42 -30 26 Z');
        vol(x, B, red(x, -46, 34), { d: 15, edge, ew: e * 1.2, rim: 'rgba(255,230,160,.9)', shade: 'rgba(90,0,10,.5)' }); gloss(x, B, -20, -8, 14, 22, .7, .3);
        shape(x, P('M-30 -26 l12 4 l-10 5 l12 5 l-10 4 Z'), '#fff2d8');
      });
      const finger = sprite(-12, -52, 42, 14, k, (x) => { const B = P('M-8 -2 C-10 -26 6 -44 24 -48 C30 -30 38 -10 26 8 C14 14 0 8 -8 -2 Z'); vol(x, B, red(x, -48, 12), { d: 9, edge, ew: e * 1.2, shade: 'rgba(90,0,10,.5)' }); shape(x, P('M6 -26 l-11 2 l9 7 l-9 5 l9 5 Z'), '#fff2d8'); });
      const stalk = sprite(-24, -24, 24, 24, k, (x) => eye(x, 0, 0, 19, '#3a1a00', '#a86a20'));
      return (g, t) => {
        g.lineCap = g.lineJoin = 'round';
        for (const [w, c] of [[15, edge], [9.5, '#f4561c']]) {
          g.lineWidth = w; g.strokeStyle = c; g.beginPath();
          for (const a of [-1, 1]) for (let i = 0; i < 3; i++) { const q = Math.sin(t * 9 + i * 2.1 + (a > 0 ? 1.5 : 0)) * 7; g.moveTo(a * 66, 4 + i * 12); g.quadraticCurveTo(a * (112 + i * 4), -2 + i * 16 + q * .4, a * (112 - i * 4) + q * .5, 46 + i * 13 + q); }
          g.stroke();
        }
        for (const a of [-1, 1]) {
          g.save(); g.scale(a, 1); const up = Math.sin(t * 3 + a) * 6, o = Math.max(0, Math.sin(t * 5 + a * 2)) * .5;
          g.lineWidth = 24; g.strokeStyle = edge; g.beginPath(); g.moveTo(68, -18); g.quadraticCurveTo(112, -22, 108, -64 + up); g.stroke(); g.lineWidth = 17; g.strokeStyle = '#f4561c'; g.stroke();
          g.translate(110, -78 + up); g.rotate(.12); at(g, finger, -2, -8, -.12 + o); put(g, hand); g.restore();
        }
        put(g, s);
        for (const a of [-1, 1]) { g.lineWidth = 12; g.strokeStyle = edge; g.beginPath(); g.moveTo(a * 24, -48); g.lineTo(a * 28, -76); g.stroke(); g.lineWidth = 7; g.strokeStyle = '#ff7a24'; g.stroke(); }
        for (const a of [-1, 1]) { at(g, stalk, a * 28, -82); blink(g, t, a * 28, -82, 19, '#f4561c'); }
      };
    },

    sua(k) { // sứa điện
      const e = 1.2 / k;
      const bell = sprite(-86, -88, 86, 36, k, (x) => {
        const B = P('M-78 22 C-86 -42 -46 -82 0 -82 C46 -82 86 -42 78 22 C68 10 56 34 42 20 C32 8 18 36 0 22 C-18 36 -32 8 -42 20 C-56 34 -68 10 -78 22 Z');
        fill(x, B, rad(x, -12, -46, 4, 118, 'rgba(255,240,255,.96)', [.3, 'rgba(233,120,255,.88)'], [.65, 'rgba(124,70,235,.82)'], [1, 'rgba(70,200,255,.9)']));
        inner(x, B, 0, 16, 'rgba(220,250,255,.95)', 14); stroke(x, B, '#bff4ff', e * 1.6);
        for (const a of [-42, -14, 14, 42]) stroke(x, P(`M${a * .25} -70 Q${a} -46 ${a * 1.25} 14`), 'rgba(255,255,255,.35)', e * 2);
        fill(x, E(0, -30, 30, 20), rad(x, 0, -30, 0, 30, 'rgba(255,255,190,.95)', 'rgba(255,120,220,0)'));
        gloss(x, B, -28, -56, 30, 17, .95, -.5); gloss(x, B, 40, -38, 8, 18, .7, -.5);
        eye(x, -14, -8, 14, '#8a2ad0', '#ffd0ff'); eye(x, 28, -8, 14, '#8a2ad0', '#ffd0ff');
        stroke(x, P('M-2 14 Q8 22 18 13'), '#3a0a5a', e * 1.6); fill(x, E(-36, 8, 10, 6), 'rgba(255,90,180,.55)'); fill(x, E(52, 8, 10, 6), 'rgba(255,90,180,.55)');
      });
      return (g, t) => {
        g.save(); g.rotate(1 + Math.sin(t * 1.4) * .1); const p = Math.sin(t * 4.2);
        glow(g, '150,120,255', 0, -10, 150, .55 + p * .12);
        g.lineCap = 'round';
        for (let i = 0; i < 9; i++) {
          const x = -60 + i * 15, sw = Math.sin(t * 4.2 - i * .7) * 18; g.lineWidth = i % 2 ? 3.4 : 5.5; g.strokeStyle = i % 2 ? 'rgba(150,235,255,.85)' : 'rgba(240,140,255,.8)';
          g.beginPath(); g.moveTo(x, 14); g.bezierCurveTo(x + sw, 52, x * 1.2 - sw, 92, x * 1.25 + sw * .8, 118 + (i % 3) * 22); g.stroke();
        }
        for (let i = -1; i <= 1; i++) { const sw = Math.sin(t * 3.4 + i * 2) * 14; g.lineWidth = 11; g.strokeStyle = 'rgba(255,170,235,.75)'; g.beginPath(); g.moveTo(i * 20, 10); g.bezierCurveTo(i * 20 + sw, 36, i * 26 - sw, 60, i * 22 + sw, 88); g.stroke(); }
        g.save(); g.scale(1 + p * .07, 1 - p * .08); put(g, bell); blink(g, t, -14, -8, 14, '#a060e8'); blink(g, t, 28, -8, 14, '#a060e8'); g.restore();
        // tia điện lách tách
        const f = Math.floor(t * 12); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 4; i++) {
          const a = (f * 2.4 + i * 1.7) % TAU, c = Math.cos(a), n = Math.sin(a); g.beginPath(); let r = 72;
          g.moveTo(c * r, n * r); for (let j = 1; j < 5; j++) { r += 14; const q = Math.sin(f * 7.3 + i * 3 + j * 5) * 15; g.lineTo(c * r - n * q, n * r + c * q); }
          g.strokeStyle = 'rgba(90,190,255,.55)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#fbffff'; g.lineWidth = 2.2; g.stroke();
        }
        g.restore();
      };
    },

    duoi(k) { // cá đuối (nhìn từ trên xuống)
      const e = 1.3 / k, edge = '#050b30';
      const wing = sprite(-108, -176, 108, 6, k, (x) => {
        const W = P('M88 -20 C58 -40 36 -76 16 -116 C4 -144 -16 -166 -36 -170 C-34 -122 -54 -74 -92 -28 C-98 -18 -92 -6 -80 2 L80 2 Z');
        vol(x, W, lin(x, 20, 0, -30, -170, '#22367e', '#2f55b8', '#0c1844'), {
          d: 14, shade: 'rgba(120,200,255,.55)', rim: 'rgba(140,215,255,.9)', edge, ew: e, deco: () => {
            fill(x, P('M50 -34 C34 -56 14 -62 -10 -58 C6 -46 10 -30 8 -16 C24 -30 36 -34 50 -34 Z'), 'rgba(220,240,255,.85)');
            x.fillStyle = 'rgba(170,215,255,.55)'; for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(-70 + (i * 47) % 100, -16 - (i * 29) % 100, 2 + (i % 4), 0, TAU); x.fill(); }
          },
        });
        stroke(x, P('M70 -18 C30 -40 0 -90 -30 -156'), 'rgba(130,200,255,.45)', e * 1.6);
      });
      const body = sprite(-112, -66, 152, 66, k, (x) => {
        for (const a of [-1, 1]) shape(x, P(`M76 ${a * 30} C104 ${a * 44} 128 ${a * 42} 146 ${a * 24} C130 ${a * 26} 112 ${a * 18} 96 ${a * 8} Z`), lin(x, 70, 0, 146, 0, '#22367e', '#5c8ae0'), edge, e);
        const B = P('M106 0 C104 -28 82 -40 54 -38 C16 -46 -40 -24 -108 0 C-40 24 16 46 54 38 C82 40 104 28 106 0 Z');
        fill(x, B, rad(x, 30, -4, 4, 90, '#4f7ce0', '#25408e', 'rgba(30,52,120,0)'));
        stroke(x, P('M96 0 C40 -4 -30 2 -104 0'), 'rgba(150,215,255,.6)', e * 2);
        gloss(x, null, 40, -13, 52, 13, .65); gloss(x, null, 80, -4, 16, 9, .6);
        for (const a of [-1, 1]) eye(x, 82, a * 31, 10, '#ffd000');
        for (let i = 0; i < 4; i++) stroke(x, P(`M${52 - i * 12} -12 q-6 12 0 24`), 'rgba(5,11,48,.45)', e);
      });
      return (g, t) => {
        const f = Math.sin(t * 3.6), sc = .86 + Math.cos(t * 3.6) * .16;
        g.lineCap = 'round'; const ty = Math.sin(t * 3.6 - 1.5) * 26;
        g.strokeStyle = '#1c2f70'; g.lineWidth = 8; g.beginPath(); g.moveTo(-96, 0); g.quadraticCurveTo(-122, 0, -146, ty * .45); g.stroke();
        g.lineWidth = 4; g.beginPath(); g.moveTo(-144, ty * .42); g.quadraticCurveTo(-166, ty * .85, -188, ty * .7); g.stroke();
        for (const a of [-1, 1]) { g.save(); g.scale(1, -a); g.transform(1, 0, f * .2, 1, 0, 0); g.scale(1, sc); put(g, wing); g.restore(); }
        put(g, body);
      };
    },

    rua(k) { return turtle(k, false); },
    dongho(k) { return turtle(k, true); },

    map(k) { // cá mập
      const e = 1.3 / k, edge = '#0b1c30';
      const B = P('M140 -8 C126 -38 74 -63 10 -61 C-45 -56 -86 -23 -124 -11 L-124 9 C-86 17 -46 47 0 55 C28 60 56 56 70 50 L56 30 C84 26 118 14 140 -8 Z');
      const grey = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#0f2a48', '#4a76a0', '#8fb4d4');
      const s = sprite(-194, -130, 150, 100, k, (x) => {
        fin(x, P('M-114 -9 C-138 -32 -152 -76 -190 -96 C-176 -52 -158 -24 -152 -2 C-156 18 -168 42 -178 62 C-148 52 -132 26 -114 9 Z'), [-114, 0], [-188, -40], '#3e6890', '#16324f', [[-182, -88], [-166, -50], [-168, 46]], edge, e, 'rgba(180,215,240,.25)');
        fin(x, P('M30 -55 C18 -96 -8 -124 -38 -128 C-27 -104 -28 -80 -44 -46 Z'), [0, -56], [-32, -126], '#44709a', '#12304c', [[-34, -122], [-20, -100]], edge, e, 'rgba(180,215,240,.3)');
        fin(x, P('M-68 -32 C-76 -52 -86 -58 -98 -58 C-92 -46 -90 -36 -94 -22 Z'), [-78, -34], [-96, -58], '#44709a', '#12304c', [], edge, e);
        fin(x, P('M-52 38 C-62 56 -76 60 -88 56 C-78 46 -78 34 -80 24 Z'), [-60, 36], [-86, 58], '#6a92b8', '#2b4c6e', [], edge, e);
        // miệng há
        shape(x, P('M50 24 L134 -6 C128 26 100 52 60 52 Z'), rad(x, 76, 34, 4, 70, '#c42b38', '#4a0410'), edge, e);
        vol(x, B, grey(x, -62, 56), {
          d: 22, rim: 'rgba(190,230,255,.85)', shade: 'rgba(4,14,40,.5)', edge, ew: e * 1.3, deco: () => {
            fill(x, P('M150 -6 C110 16 60 10 10 16 C-44 22 -90 8 -130 4 L-130 90 L150 90 Z'), lin(x, 0, 10, 0, 56, '#ffffff', '#c3d3e2'));
            for (let i = 0; i < 3; i++) stroke(x, P(`M${36 - i * 15} -16 q-12 22 -2 44`), 'rgba(8,28,50,.65)', e * 1.5);
          },
        });
        gloss(x, B, 40, -40, 66, 14, .7, .03);
        // hàm răng trên
        fill(x, P('M56 30 C84 26 118 14 140 -8 L134 6 C116 22 86 34 60 36 Z'), '#e2606a');
        for (let i = 0; i < 9; i++) { const u = i / 9, x0 = 60 + u * 74, y0 = 32 - u * u * 34 - u * 4; shape(x, P(`M${x0} ${y0} L${x0 + 6} ${y0 + 17 - u * 4} L${x0 + 11} ${y0 - 3} Z`), '#ffffff', '#5b6b7c', e * .6); }
        stroke(x, P('M54 30 C84 26 118 14 140 -8'), edge, e * 1.3);
        eye(x, 86, -25, 13, '#e8c000'); stroke(x, P('M66 -46 Q86 -42 106 -30'), edge, e * 3);
        fill(x, E(126, -16, 3, 2), edge); stroke(x, P('M56 -44 l16 26 M66 -42 l14 22'), 'rgba(220,240,255,.45)', e);
      });
      const jaw = sprite(-14, -26, 86, 36, k, (x) => {
        const J = P('M-6 -2 C16 2 48 -6 76 -18 C70 10 42 32 8 30 C-6 26 -10 12 -6 -2 Z');
        vol(x, J, lin(x, 0, -16, 0, 30, '#e8f2fa', '#ffffff', '#b8c9da'), { d: 10, edge, ew: e * 1.2, shade: 'rgba(20,50,90,.4)' });
        for (let i = 0; i < 7; i++) { const u = i / 7, x0 = 14 + u * 56, y0 = -1 - u * u * 16; shape(x, P(`M${x0} ${y0 + 4} L${x0 + 4} ${y0 - 12} L${x0 + 9} ${y0 + 2} Z`), '#fff', '#5b6b7c', e * .6); }
      });
      const fl = sprite(-84, -16, 24, 78, k, (x) => fin(x, P('M16 -6 C-6 26 -38 62 -78 72 C-52 40 -46 18 -36 -8 Z'), [0, -4], [-66, 68], '#4a76a0', '#122e4a', [[-70, 68], [-50, 36]], edge, e, 'rgba(180,215,240,.3)'));
      return (g, t) => {
        const o = .06 + Math.max(0, Math.sin(t * 2.6)) * .22;
        wave(g, s, t, 28, 6, 40, 3.2, 13); at(g, jaw, 54, 36, o - .08); at(g, fl, 10, 26, Math.sin(t * 3) * .16); blink(g, t, 86, -25, 13, '#3c6890');
      };
    },

    sau(k) { // cá sấu
      const e = 1.3 / k, edge = '#10300c';
      const green = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#143e10', '#3f8a26', '#8cc43c');
      const s = sprite(-196, -74, 64, 60, k, (x) => {
        const B = P('M46 -28 C12 -46 -38 -46 -80 -30 C-112 -18 -142 -10 -192 -2 C-142 8 -112 22 -80 32 C-38 46 12 44 48 32 C62 26 62 -20 46 -28 Z');
        for (let i = 0; i < 13; i++) { const cx = 34 - i * 15, top = -40 + Math.max(0, i - 5) * 4.4 + (i < 2 ? (2 - i) * 4 : 0), h = 20 - i * .9; shape(x, P(`M${cx + 9} ${top + 8} L${cx - 4} ${top - h} L${cx - 12} ${top + 9} Z`), lin(x, 0, top - h, 0, top + 8, '#c8e048', '#245c14'), edge, e); }
        vol(x, B, green(x, -42, 44), {
          d: 20, rim: 'rgba(215,255,130,.8)', shade: 'rgba(4,30,8,.55)', edge, ew: e * 1.3, deco: () => {
            fill(x, P('M60 14 C0 26 -80 16 -190 0 L-190 60 L60 60 Z'), lin(x, 0, 6, 0, 44, '#f2eda0', '#b8b450'));
            for (let i = 0; i < 16; i++) stroke(x, P(`M${44 - i * 13} 17 q-5 14 2 28`), 'rgba(110,100,20,.55)', e);
            scales(x, null, -130, 40, -30, 10, 22, 'rgba(5,35,0,.45)', 'rgba(200,255,90,.35)');
            for (let i = 0; i < 9; i++) { const p = E(20 - i * 20, -18 + (i % 2) * 3 + Math.max(0, i - 4) * 2, 8 - i * .4, 6 - i * .3); fill(x, p, 'rgba(20,70,10,.75)'); gloss(x, null, 22 - i * 20, -21 + (i % 2) * 3 + Math.max(0, i - 4) * 2, 4, 2.5, .6); }
          },
        });
        gloss(x, B, -20, -28, 56, 9, .55);
      });
      const top = sprite(-24, -66, 158, 20, k, (x) => {
        const H = P('M-10 -20 C-2 -50 30 -60 48 -38 C72 -32 108 -30 126 -34 C146 -36 156 -16 144 -4 C120 4 80 6 40 8 L-10 10 Z');
        for (let i = 0; i < 9; i++) { const x0 = 44 + i * 11.5; shape(x, P(`M${x0} 2 L${x0 + 4.5} 17 L${x0 + 9} 2 Z`), '#fffbe8', '#8a8660', e * .6); }
        vol(x, H, green(x, -52, 10), { d: 14, rim: 'rgba(215,255,130,.85)', shade: 'rgba(4,30,8,.5)', edge, ew: e * 1.3, deco: () => { x.fillStyle = 'rgba(10,50,0,.45)'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(46 + i * 8, -14 - (i % 3) * 6, 3 + (i % 2), 0, TAU); x.fill(); } } });
        gloss(x, H, 82, -24, 44, 6, .7); shape(x, E(136, -33, 10, 7), '#3f8a26', edge, e); fill(x, E(138, -35, 3.5, 2.5), edge);
        shape(x, E(24, -40, 19, 18), lin(x, 0, -58, 0, -22, '#8cc43c', '#2c6a18'), edge, e); eye(x, 27, -43, 14, '#ffb800'); stroke(x, P('M6 -62 Q28 -64 46 -48'), edge, e * 2.4);
      });
      const bot = sprite(-20, -14, 148, 42, k, (x) => {
        const J = P('M-10 -4 C40 2 90 2 128 -2 C142 0 140 16 126 18 C90 22 60 34 20 34 C-4 32 -14 16 -10 -4 Z');
        for (let i = 0; i < 8; i++) { const x0 = 46 + i * 11; shape(x, P(`M${x0} 3 L${x0 + 4} ${-11} L${x0 + 8.5} 3 Z`), '#fffbe8', '#8a8660', e * .6); }
        vol(x, J, lin(x, 0, -2, 0, 34, '#5a9a2c', '#d8d870', '#8a8a30'), { d: 10, edge, ew: e * 1.2, shade: 'rgba(30,40,0,.5)' });
      });
      const leg = sprite(-30, -14, 30, 50, k, (x) => {
        const L = P('M-10 -8 C6 -14 18 -2 14 14 C12 24 16 30 24 34 L18 36 L22 44 L10 40 L8 46 L0 38 C-10 30 -4 20 -12 12 C-18 4 -18 -4 -10 -8 Z');
        vol(x, L, green(x, -10, 44), { d: 9, edge, ew: e, rim: 'rgba(215,255,130,.7)' });
      });
      return (g, t) => {
        const o = .12 + Math.max(0, Math.sin(t * 2.2)) * .2, q = Math.sin(t * 5);
        const A = g.globalAlpha; g.globalAlpha = A * .75; at(g, leg, 34, 22, -.2 - q * .35, .8); at(g, leg, -62, 18, .1 + q * .35, .8); g.globalAlpha = A;
        wave(g, s, t, 26, 4.5, 20, 3.6, 13);
        g.fillStyle = '#8a1620'; g.beginPath(); g.moveTo(46, -2); g.lineTo(176, -12 - o * 70); g.lineTo(178, 14 + o * 60); g.lineTo(46, 12); g.fill();
        at(g, bot, 48, 9, o * .55); at(g, top, 48, -2, -o); at(g, leg, 14, 28, q * .35); at(g, leg, -76, 22, .3 - q * .35);
        g.save(); g.translate(48, -2); g.rotate(-o); blink(g, t, 27, -43, 14, '#4f9a2c'); g.restore();
      };
    },

    voi(k) { // cá voi xanh
      const e = 1.3 / k, edge = '#08173c';
      const B = P('M142 14 C144 -42 102 -80 40 -82 C-20 -82 -70 -46 -112 -17 C-124 -10 -134 -8 -142 -8 L-142 9 C-122 13 -96 31 -60 52 C-20 76 42 86 92 72 C126 61 140 40 142 14 Z');
      const s = sprite(-200, -96, 154, 96, k, (x) => {
        fin(x, P('M-134 -4 C-152 -15 -160 -46 -195 -58 C-190 -38 -192 -20 -174 -2 C-192 18 -190 36 -195 58 C-160 46 -152 15 -134 5 Z'), [-134, 0], [-194, 0], '#2b56a8', '#122860', [[-188, -52], [-180, -20], [-180, 22], [-188, 52]], edge, e, 'rgba(150,200,255,.3)');
        fin(x, P('M-60 -54 C-72 -78 -88 -84 -100 -80 C-90 -68 -90 -52 -92 -34 Z'), [-72, -50], [-98, -80], '#2b56a8', '#122860', [], edge, e);
        vol(x, B, lin(x, 0, -82, 0, 80, '#0a1f58', [.3, '#1f4f9e'], [.62, '#4a92d4'], '#a8dcf4'), {
          d: 34, rim: 'rgba(150,220,255,.85)', shade: 'rgba(4,10,44,.5)', edge, ew: e * 1.3, deco: () => {
            fill(x, P('M150 24 C106 34 62 36 12 40 C-30 45 -72 32 -112 10 L-112 100 L150 100 Z'), lin(x, 0, 30, 0, 80, '#f0fbff', '#9cc4e4'));
            for (let i = 0; i < 6; i++) stroke(x, P(`M${144 - i * 5} ${34 + i * 8} C${90 - i * 4} ${48 + i * 9} ${20 - i * 6} ${50 + i * 8} ${-70 + i * 8} ${34 + i * 5}`), 'rgba(40,90,150,.5)', e * 1.3);
            x.fillStyle = 'rgba(190,235,255,.28)'; for (let i = 0; i < 46; i++) { x.beginPath(); x.ellipse(-110 + (i * 61) % 196, -68 + (i * 37) % 74, 3 + (i * 7) % 6, 2 + (i * 5) % 4, 0, 0, TAU); x.fill(); }
          },
        });
        gloss(x, B, 36, -58, 76, 17, .65, .02); gloss(x, B, 114, -34, 18, 24, .55, -.6);
        stroke(x, P('M141 22 C104 38 76 36 54 14'), edge, e * 1.8); stroke(x, P('M58 22 Q48 20 46 9'), edge, e * 1.4);
        eye(x, 62, -2, 13, '#2a90e0', '#c0f0ff'); stroke(x, P('M48 -20 Q62 -26 78 -18'), 'rgba(8,23,60,.8)', e * 1.6);
        fill(x, E(84, 14, 13, 8), 'rgba(255,130,170,.4)'); stroke(x, P('M44 -80 q10 -5 20 0'), edge, e * 2.4);
      });
      const fl = sprite(-90, -18, 22, 66, k, (x) => fin(x, P('M14 -8 C4 26 -40 58 -84 60 C-58 36 -44 6 -20 -12 Z'), [0, -6], [-70, 56], '#3a74c0', '#102456', [[-74, 56], [-48, 34], [-26, 40]], edge, e, 'rgba(180,220,255,.3)'));
      return (g, t) => {
        wave(g, s, t, 24, 2.8, 30, 3, 13); at(g, fl, 14, 40, Math.sin(t * 2.6) * .28);
        const p = (t * .32) % 1; if (p < .6) { // phun nước
          const h = Math.sin(p / .6 * PI); g.strokeStyle = 'rgba(215,245,255,.8)'; g.lineWidth = 8 * h + 1; g.lineCap = 'round'; g.beginPath();
          for (const a of [-1, 1]) { g.moveTo(54, -84); g.quadraticCurveTo(54 + a * 8, -84 - 66 * h, 54 + a * 44 * h, -84 - 40 * h); } g.stroke();
          g.fillStyle = 'rgba(235,250,255,.85)'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i - 4) * .26, d = 40 + ((i * 29) % 30) + p * 40; g.moveTo(54 + Math.sin(a) * d + 5 * h, -84 - Math.cos(a) * d * h); g.arc(54 + Math.sin(a) * d, -84 - Math.cos(a) * d * h, 5 * h, 0, TAU); } g.fill();
        }
        blink(g, t, 62, -2, 13, '#2f68b4');
      };
    },

    /* ---------- trùm ---------- */
    bachtuoc(k) { // bạch tuộc khổng lồ
      const e = 1.3 / k, edge = '#3a0640';
      const head = sprite(-108, -160, 110, 62, k, (x) => {
        const H = P('M-72 30 C-108 -30 -82 -114 -4 -116 C70 -116 100 -62 88 -6 C84 26 66 42 40 48 L-40 48 C-54 46 -64 40 -72 30 Z');
        vol(x, H, rad(x, 2, -72, 8, 148, '#ff9ae0', '#d83aa8', '#6a128a'), {
          d: 30, shade: 'rgba(40,0,70,.55)', rim: 'rgba(255,200,250,.85)', edge, ew: e * 1.4, deco: () => {
            for (const [a, b, r] of [[-60, -44, 14], [-36, -82, 10], [-66, -4, 9], [-8, -96, 7], [52, -82, 11], [72, -50, 7], [-44, -22, 6]]) { fill(x, E(a, b, r), 'rgba(110,8,120,.55)'); gloss(x, null, a - r * .2, b - r * .3, r * .6, r * .45, .55); }
          },
        });
        gloss(x, H, -10, -86, 44, 22, .8, -.25);
        eye(x, 14, -16, 27, '#ffc400'); eye(x, 66, -18, 21, '#ffc400');
        shape(x, P('M-20 -56 C4 -52 30 -44 46 -30 L40 -22 C20 -34 -4 -40 -22 -42 Z'), '#8a1a90', edge, e); shape(x, P('M48 -34 C60 -46 76 -50 90 -44 L86 -32 C74 -36 62 -34 52 -24 Z'), '#8a1a90', edge, e);
        shape(x, P('M22 18 C40 24 62 22 78 12 C72 38 36 44 22 18 Z'), '#4a0428', edge, e * 1.2);
        fill(x, P('M30 21 l9 2 l-6 11 Z M62 20 l9 -5 l-2 13 Z'), '#fff'); fill(x, E(50, 32, 10, 5), '#ff6a8a');
        fill(x, E(-10, 12, 15, 9), 'rgba(255,60,120,.5)');
        // vương miện
        const C = P('M-34 -108 L-44 -146 L-22 -128 L-6 -152 L10 -128 L32 -146 L22 -108 Z');
        shape(x, C, lin(x, 0, -150, 0, -108, '#fff8b0', '#ffc61a', '#b86e00'), '#6a3a00', e * 1.2); gloss(x, C, -18, -128, 8, 16, .85);
        for (const [a, b, c] of [[-6, -120, '#ff2a50'], [-24, -117, '#2ad0ff'], [13, -117, '#2ad0ff']]) { fill(x, E(a, b, 6), c); fill(x, E(a - 2, b - 2, 2), '#fff'); }
        for (const [a, b] of [[-44, -146], [-6, -152], [32, -146]]) fill(x, E(a, b, 5), '#fff0c0');
      });
      const roots = [[-60, 24, -168, -8, 1], [-42, 36, -148, 84, -1], [-20, 42, -84, 140, 1], [4, 44, -26, 158, -1], [28, 44, 44, 156, 1], [46, 40, 108, 132, -1], [62, 32, 150, 78, 1], [70, 16, 160, -2, -1]];
      return (g, t) => {
        glow(g, '220,80,220', 0, 0, 165, .4 + Math.sin(t * 2.5) * .1);
        const bob = Math.sin(t * 2.2) * 6;
        const arm = (i, back) => {
          const [rx, ry, ex, ey, c] = roots[i], ph = t * 2.6 + i * 1.3, dx = ex - rx, dy = ey - ry, m = Math.hypot(dx, dy), nx = -dy / m, ny = dx / m, w1 = Math.sin(ph) * 30, w2 = Math.sin(ph - 2) * 42;
          const tip = [ex + nx * w2, ey + ny * w2];
          const fn = bez([rx, ry + bob], [rx + dx * .34 + nx * w1, ry + dy * .34 + ny * w1], [rx + dx * .8 - nx * w1, ry + dy * .8 - ny * w1], tip);
          const tw = (u) => { const v = u < .82 ? 0 : (u - .82) / .18, p = fn(u); return [p[0] + Math.sin(v * 2.6) * 20 * c * nx, p[1] - (1 - Math.cos(v * 2.6)) * 14 + Math.sin(v * 2.6) * 20 * c * ny]; };
          const path = taper(tw, (u) => 21 * (1 - u) + 3, 18);
          g.fillStyle = back ? '#8a1c80' : '#d23aa6'; g.strokeStyle = edge; g.lineWidth = e * 2; g.stroke(path); g.fill(path);
          if (!back) {
            g.strokeStyle = 'rgba(255,190,245,.65)'; g.lineWidth = 5; g.beginPath(); for (let j = 0; j <= 7; j++) { const p = tw(j / 9 + .05); g[j ? 'lineTo' : 'moveTo'](p[0] - 4, p[1] - 6); } g.stroke();
            g.fillStyle = '#ffd6f0'; g.strokeStyle = '#a02a86'; g.lineWidth = 2; g.beginPath();
            for (let j = 1; j < 8; j++) { const u = j / 8.6, p = tw(u), r = 8 * (1 - u) + 1.5; g.moveTo(p[0] + r + 2, p[1] + 6 * (1 - u)); g.arc(p[0] + 2, p[1] + 6 * (1 - u), r, 0, TAU); }
            g.fill(); g.stroke();
          }
        };
        for (const i of [0, 7, 2, 5]) arm(i, true);
        for (const i of [1, 6, 3, 4]) arm(i, false);
        g.save(); g.translate(0, bob); const p = Math.sin(t * 2.2 + 1) * .025; g.scale(1 + p, 1 - p); put(g, head); blink(g, t, 14, -16, 27, '#c0309a'); blink(g, t, 66, -18, 21, '#c0309a'); g.restore();
      };
    },

    rong(k) { // cá chép hoá rồng
      const e = 1.3 / k, edge = '#7a2a00';
      const flame = (x, d, c0, c1, x0, y0, x1, y1) => shape(x, P(d), lin(x, x0, y0, x1, y1, c0, c1), '#8a1400', e);
      // thân: x=0 ở cổ, chạy về đuôi; phía +y của dải là lưng (quay lên trên khi bơi)
      const strip = sprite(0, -72, 224, 82, k, (x) => {
        for (let i = 0; i < 9; i++) { const a = 6 + i * 23, h = 42 - i * 3; flame(x, `M${a} ${h - 10} C${a + 6} ${h + 18} ${a + 20} ${h + 24} ${a + 40} ${h + 24} C${a + 26} ${h + 12} ${a + 30} ${h + 2} ${a + 30} ${h - 14} Z`, '#ff2a14', '#ffd23a', a, h - 8, a + 36, h + 24); }
        const B = P('M0 -42 C60 -48 130 -30 222 -9 L222 9 C130 30 60 48 0 42 Z');
        vol(x, B, lin(x, 0, -44, 0, 44, '#fff6c0', [.3, '#ffd83a'], [.65, '#ffa510'], '#d84a00'), {
          d: 16, shade: 'rgba(255,240,160,.7)', rim: 'rgba(150,30,0,.55)', edge, ew: e * 1.4, deco: () => {
            scales(x, null, 0, 226, -20, 46, 26, 'rgba(170,50,0,.75)', 'rgba(255,250,180,.9)');
            fill(x, P('M0 -44 C60 -50 130 -32 222 -11 L222 -2 C130 -12 60 -22 0 -20 Z'), lin(x, 0, -44, 0, -16, '#fffbe0', '#ffdf8a'));
            for (let i = 0; i < 17; i++) stroke(x, P(`M${6 + i * 13} -46 q9 13 1 26`), 'rgba(190,90,10,.75)', e * 1.3);
          },
        });
        gloss(x, B, 74, 24, 90, 9, .75, -.11);
      });
      const head = sprite(-96, -140, 126, 66, k, (x) => {
        for (const [d, x1, y1] of [['M-4 -40 C-40 -92 -70 -76 -90 -102 C-84 -66 -62 -52 -50 -46 C-72 -46 -84 -48 -92 -58 C-80 -22 -50 -20 -34 -18 Z', -90, -100], ['M-16 -10 C-52 -24 -72 -2 -92 -6 C-76 10 -62 12 -52 12 C-68 22 -76 34 -90 38 C-60 46 -34 30 -18 18 Z', -90, 20], ['M-6 16 C-22 40 -40 44 -52 62 C-24 62 -6 46 8 28 Z', -46, 58]]) flame(x, d, '#ffb020', '#e8140e', -10, -10, x1, y1);
        const horn = (d) => shape(x, P(d), lin(x, -40, -136, 10, -50, '#fffbe0', '#e8c060', '#9a6a10'), '#6a4200', e * 1.2);
        horn('M14 -48 C6 -72 -14 -80 -28 -92 C-30 -106 -40 -116 -56 -118 C-44 -108 -42 -102 -42 -96 C-54 -100 -64 -96 -72 -88 C-56 -90 -42 -84 -30 -76 C-16 -66 -8 -54 -8 -44 Z');
        horn('M34 -46 C32 -74 18 -90 14 -106 C14 -120 6 -130 -8 -136 C2 -124 2 -116 0 -110 C-8 -118 -18 -120 -26 -118 C-12 -112 -2 -100 2 -88 C10 -72 14 -60 14 -48 Z');
        const H = P('M-34 -28 C-14 -60 40 -62 62 -38 C78 -40 100 -34 108 -20 C122 -14 122 4 106 8 C92 8 70 4 46 8 C30 12 14 16 2 30 C-12 36 -30 30 -36 20 C-44 4 -44 -14 -34 -28 Z');
        vol(x, H, lin(x, 0, -56, 0, 34, '#ffef80', '#ffbe14', '#e85e00'), { d: 18, shade: 'rgba(150,30,0,.55)', rim: 'rgba(255,255,210,.95)', edge, ew: e * 1.4, deco: () => scales(x, null, -40, 6, -26, 30, 20, 'rgba(170,50,0,.65)', 'rgba(255,250,180,.85)') });
        gloss(x, H, 36, -44, 34, 9, .9, .1); gloss(x, H, 88, -24, 20, 7, .85, .2);
        stroke(x, P('M4 -32 C-12 -6 -6 18 8 26'), edge, e * 1.6);
        shape(x, E(102, -18, 10, 8, .3), '#ffa010', edge, e); fill(x, E(106, -19, 3.5, 3), '#5a1400');
        for (let i = 0; i < 4; i++) { const a = 50 + i * 14; shape(x, P(`M${a} 7 L${a + 4} ${i === 3 ? 27 : 19} L${a + 9} 7 Z`), '#fffef0', '#8a7040', e * .6); }
        eye(x, 36, -26, 18, '#ff3a00', '#ffe060');
        flame(x, 'M14 -40 C28 -62 52 -60 66 -36 C52 -46 44 -44 38 -44 C30 -46 22 -42 14 -40 Z', '#ff3010', '#ffc020', 14, -40, 50, -60);
      });
      const jaw = sprite(-16, -20, 100, 54, k, (x) => {
        const J = P('M-6 -6 C16 4 50 6 82 0 C98 2 92 18 76 24 C50 38 20 40 0 28 C-12 18 -12 2 -6 -6 Z');
        flame(x, 'M10 26 C6 44 -6 46 -12 50 C10 52 30 46 36 30 Z', '#ffb020', '#e8140e', 20, 30, -10, 50);
        for (let i = 0; i < 4; i++) { const a = 38 + i * 12; shape(x, P(`M${a} 6 L${a + 4} ${-9 - (i === 3 ? 5 : 0)} L${a + 8} 5 Z`), '#fffef0', '#8a7040', e * .6); }
        vol(x, J, lin(x, 0, 0, 0, 36, '#ffd030', '#fff0b0', '#e89020'), { d: 10, edge, ew: e * 1.3, shade: 'rgba(150,40,0,.5)' });
      });
      const tail = sprite(-124, -92, 14, 92, k, (x) => {
        fin(x, P('M8 -10 C-30 -20 -50 -82 -116 -86 C-96 -66 -86 -46 -94 -34 C-78 -30 -72 -22 -70 -12 C-88 -10 -104 -6 -118 0 C-104 6 -88 10 -70 12 C-72 22 -78 30 -94 34 C-86 46 -96 66 -116 86 C-50 82 -30 20 8 10 Z'), [8, 0], [-118, 0], '#ff8a10', '#e8140e', [[-110, -82], [-90, -40], [-72, -20], [-112, 0], [-72, 20], [-90, 40], [-110, 82]], '#8a1400', e, 'rgba(255,235,120,.75)');
      });
      const fan = paddle(k, 74, 36, '#ff8a10', '#ffe870', '#8a1400');
      const claw = sprite(-34, -14, 36, 52, k, (x) => {
        const L = P('M-8 -10 C10 -16 22 0 14 16 C20 20 30 22 32 34 C24 28 18 28 16 30 C20 36 20 42 18 48 C12 38 6 36 2 36 C0 42 -4 46 -10 48 C-8 38 -10 32 -8 26 C-18 14 -18 -2 -8 -10 Z');
        vol(x, L, lin(x, 0, -10, 0, 46, '#ffd030', '#ff9a10', '#c84800'), { d: 8, edge, ew: e * 1.2 });
        for (const [a, b] of [[31, 33], [18, 47], [-9, 47]]) fill(x, E(a, b, 3), '#fff8e0');
      });
      const pearl = sprite(-24, -24, 24, 24, k, (x) => { fill(x, E(0, 0, 20), rad(x, -6, -7, 0, 30, '#ffffff', '#ffd8f0', '#d850a0')); gloss(x, null, -7, -8, 8, 6, 1); stroke(x, E(0, 0, 20), '#a02a70', e); });
      return (g, t) => {
        glow(g, '255,190,40', 0, 0, 165, .6 + Math.sin(t * 3) * .14);
        const spine = (u) => [50 - u * 190, Math.sin(t * 4 - u * 5) * 32 * Math.min(1, u * 1.6) + Math.sin(u * PI) * -8];
        const a = spine(.96), b = spine(1), tailA = Math.atan2(a[1] - b[1], a[0] - b[0]);
        at(g, tail, b[0] + 4, b[1], tailA + Math.sin(t * 5) * .14);
        const c2 = spine(.64), c1 = spine(.18);
        const A = g.globalAlpha; g.globalAlpha = A * .8; at(g, claw, c2[0] - 8, c2[1] + 12, .4 + Math.sin(t * 4) * .3, .85); g.globalAlpha = A;
        bend(g, strip, spine, 28, 2.2);
        at(g, claw, c1[0] - 16, c1[1] + 30, Math.sin(t * 4 + 1) * .3); at(g, claw, c2[0] + 6, c2[1] + 18, -.2 + Math.sin(t * 4 + 3) * .35, .9);
        at(g, fan, c1[0] + 6, c1[1] + 8, -.75 + Math.sin(t * 5) * .3);
        const hy = Math.sin(t * 4 + .9) * 7, o = .12 + Math.max(0, Math.sin(t * 2.4)) * .2;
        g.save(); g.translate(62, hy); g.rotate(Math.sin(t * 4 + 1.8) * .05);
        g.fillStyle = '#8a0c10'; g.beginPath(); g.moveTo(8, 6); g.lineTo(100, 0); g.lineTo(92, 16 + o * 90); g.lineTo(8, 20); g.fill();
        at(g, jaw, 16, 10, o); put(g, head); blink(g, t, 36, -26, 18, '#ffb814');
        g.lineCap = 'round';
        for (const [w, c] of [[8, '#8a1400'], [4.5, '#ffd040']]) {
          g.strokeStyle = c; g.lineWidth = w; g.beginPath();
          g.moveTo(100, -8); g.bezierCurveTo(150, -30, 110, -96 + Math.sin(t * 5) * 16, 40, -108 + Math.sin(t * 5 - 1) * 20);
          g.moveTo(92, 6); g.bezierCurveTo(130, 40, 80, 82 + Math.sin(t * 5 + 2) * 16, 4, 80 + Math.sin(t * 5 + 1) * 20); g.stroke();
        }
        g.restore();
        const px = 184, py = -6 + Math.sin(t * 3) * 12; glow(g, '255,150,210', px, py, 46, .9); at(g, pearl, px, py);
        sparkle(g, t, 7, 165, 100, 18);
      };
    },

    tienca(k) { return mermaid(k); },
    thantai(k) { return godOfWealth(k); },
    longvuong(k) { return dragonKing(k); },
    cocvang(k) { return goldToad(k); },
    tuongtom(k) { return lobsterGeneral(k); },
    haitac(k) { return pirateCaptain(k); },
  };

  /* ---------- rùa vàng / rùa đồng hồ ---------- */
  function turtle(k, clock) {
    const e = 1.3 / k, edge = clock ? '#06343c' : '#6a3a00';
    const skin = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#e6f27a', '#7cae30', '#2f6414');
    const flip = sprite(-92, -28, 22, 56, k, (x) => {
      const F = P('M10 -14 C-14 -18 -58 -2 -88 34 C-84 48 -70 50 -60 46 C-36 36 -10 26 14 12 C22 0 20 -10 10 -14 Z');
      vol(x, F, skin(x, -16, 50), { d: 13, edge: '#1f4408', ew: e * 1.2, rim: 'rgba(250,255,180,.85)', deco: () => { for (const [a, b, r] of [[-8, -2, 9], [-28, 9, 9], [-48, 21, 8], [-66, 34, 7], [-20, 20, 5], [-44, 34, 5]]) shape(x, E(a, b, r, r * .72, -.55), 'rgba(40,90,10,.6)', 'rgba(230,255,140,.55)', e); } });
    });
    const S = sprite(-118, -100, 154, 68, k, (x) => {
      shape(x, P('M-84 20 C-100 22 -108 28 -114 38 C-98 40 -88 38 -74 32 Z'), '#7cae30', '#1f4408', e);
      const head = P('M70 4 C86 -6 92 -34 116 -36 C140 -38 152 -20 148 -4 C144 14 124 18 110 16 C98 30 80 32 70 28 Z');
      vol(x, head, skin(x, -36, 30), { d: 14, edge: '#1f4408', ew: e * 1.3, rim: 'rgba(250,255,180,.9)' }); gloss(x, head, 118, -26, 20, 8, .85);
      eye(x, 122, -16, 13, '#8a3a00', '#ffc040'); stroke(x, P('M146 2 Q134 12 116 7'), '#1f4408', e * 1.4); fill(x, E(110, 3, 9, 6), 'rgba(255,110,90,.45)');
      const dome = P('M-88 18 C-84 -52 -42 -80 4 -80 C54 -78 86 -42 90 18 C40 34 -40 34 -88 18 Z');
      const cols = clock ? ['#063e54', '#12a0b0', '#8ff4e8'] : ['#a85400', '#ffbe14', '#fff6a0'];
      vol(x, dome, rad(x, 8, -52, 6, 130, cols[2], cols[1], cols[0]), {
        d: 22, edge, ew: e * 1.5, shade: clock ? 'rgba(0,30,50,.55)' : 'rgba(120,40,0,.55)', rim: clock ? 'rgba(200,255,250,.85)' : 'rgba(255,255,200,.9)', deco: () => {
          const hex = (cx, cy, r) => { const p = new Path2D(); for (let i = 0; i < 6; i++) { const a = i * PI / 3; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r * .86); } p.closePath(); fill(x, p, rad(x, cx - r * .3, cy - r * .35, 0, r * 1.25, 'rgba(255,255,230,.55)', 'rgba(255,255,255,0)')); stroke(x, p, edge, e * 1.6); stroke(x, p, 'rgba(255,245,170,.45)', e * .6); };
          hex(2, -38, 30); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; hex(2 + Math.cos(a) * 52, -38 + Math.sin(a) * 45, 29); }
        },
      });
      const rim = P('M-94 14 C-44 30 44 30 96 14 C100 28 94 36 86 40 C40 52 -40 52 -84 40 C-94 36 -98 26 -94 14 Z');
      vol(x, rim, lin(x, 0, 16, 0, 50, clock ? '#ffe27a' : '#fff0a0', clock ? '#c88a10' : '#e89a00', '#7a4200'), { d: 9, edge, ew: e * 1.3 });
      for (let i = -3; i <= 3; i++) { const cy = 40 - i * i * .9; fill(x, E(i * 25, cy, 6, 5), rad(x, i * 25 - 2, cy - 2, 0, 8, '#ffffff', i % 2 ? '#ff3050' : '#20c8a0')); }
      gloss(x, dome, -18, -60, 46, 15, .85, -.15);
      if (!clock) { const gem = P('M2 -60 L22 -38 L2 -16 L-18 -38 Z'); shape(x, gem, rad(x, -4, -46, 2, 30, '#ffc0d0', '#ff1a4a', '#8a0020'), '#5a0018', e); fill(x, P('M2 -56 L-12 -40 L2 -42 Z'), 'rgba(255,255,255,.75)'); }
    });
    let face = null;
    if (clock) face = sprite(-70, -96, 70, 62, k, (x) => {
      for (const a of [-1, 1]) {
        stroke(x, P(`M${a * 26} -40 L${a * 40} -58`), '#7a4a00', 8);
        const bell = P(`M${a * 22} -66 C${a * 26} -88 ${a * 58} -82 ${a * 62} -52 C${a * 48} -58 ${a * 34} -64 ${a * 22} -66 Z`); shape(x, bell, lin(x, 0, -84, 0, -52, '#fff6b0', '#d89a10'), '#6a3a00', e * 1.3); gloss(x, bell, a * 40, -72, 10, 6, .9);
      }
      fill(x, E(0, -64, 8), '#ffd040'); stroke(x, E(0, -64, 8), '#6a3a00', e);
      fill(x, E(0, 0, 56), rad(x, -18, -22, 4, 82, '#fff8c0', '#ffc020', '#8a5000')); stroke(x, E(0, 0, 56), '#5a3000', e * 1.4);
      fill(x, E(0, 0, 45), rad(x, -10, -12, 4, 60, '#ffffff', '#fff8e8', '#c8d8e8')); stroke(x, E(0, 0, 45), '#7a5000', e);
      for (let i = 0; i < 12; i++) { const a = i * PI / 6, c = Math.cos(a), s = Math.sin(a), r = i % 3 ? 39 : 34; stroke(x, P(`M${c * r} ${s * r} L${c * 43} ${s * 43}`), i % 3 ? '#4a5a6a' : '#c8102a', i % 3 ? 2.5 : 5); }
    });
    return (g, t) => {
      const q = Math.sin(t * 3.4);
      if (clock) glow(g, '90,230,255', 0, -20, 175, .42 + Math.sin(t * 5) * .12);
      else glow(g, '255,200,40', 0, -10, 165, .34);
      const A = g.globalAlpha; g.globalAlpha = A * .78; at(g, flip, 62, 18, -.55 - q * .4, .85); at(g, flip, -46, 24, -.2 + q * .3, .7); g.globalAlpha = A;
      put(g, S);
      at(g, flip, 44, 30, .06 + q * .5); at(g, flip, -60, 32, .18 - q * .25, .68);
      blink(g, t, 122, -16, 13, '#8cc038');
      if (clock) {
        g.save(); g.translate(0, -44); g.rotate(Math.sin(t * 34) * (t % 3 < .8 ? .07 : 0)); put(g, face); if (mirrored(g)) g.scale(-1, 1);
        g.lineCap = 'round'; g.strokeStyle = '#1a2a4a'; const m = t * 2.4 - PI / 2, h = t * .3 - PI * .9;
        g.lineWidth = 6.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(h) * 22, Math.sin(h) * 22); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(m) * 34, Math.sin(m) * 34); g.stroke();
        g.fillStyle = '#d8102a'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-14, -22, 24, 11, -.6, 0, TAU); g.fill(); g.restore();
      }
      sparkle(g, t, 4, 100, 70, 15, clock ? '#d8fbff' : '#fff7b0', 0, -20);
    };
  }

  /* ---------- nàng tiên cá ---------- */
  function smoothClosed(g, p) { // đường cong khép kín, góc nào cũng bo tròn
    const n = p.length; g.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    g.closePath();
  }
  function mermaid(k) {
    const e = 1.2 / k, skinEdge = '#b4604a', hairEdge = '#2c1256';
    const skin = (x, cx, cy, r) => rad(x, cx + r * .2, cy - r * .2, r * .15, r * 1.35, '#fff3e8', '#ffdcc2', '#f2ae8e');
    // dải đuôi: x = 0 ở eo, chạy ra chóp đuôi
    const half = (x) => x < 34 ? 24 + Math.sin(x / 34 * PI / 2) * 9 : 33 - (x - 34) / 196 * 25;
    const tailPath = (() => { const p = new Path2D(); p.moveTo(0, -half(0)); for (let x = 8; x <= 232; x += 8) p.lineTo(x, -half(x)); for (let x = 232; x >= 0; x -= 8) p.lineTo(x, half(x)); p.closePath(); return p; })();
    const tail = sprite(0, -44, 234, 44, k, (x) => {
      vol(x, tailPath, lin(x, 0, 0, 232, 0, '#25d0bc', [.3, '#2a9ae0'], [.65, '#7a54e0'], '#e868c8'), {
        d: 15, shade: 'rgba(30,10,90,.55)', rim: 'rgba(200,255,250,.95)', edge: '#0e1450', ew: e * 2.2, deco: () => {
          scales(x, null, 6, 236, -34, 34, 17, 'rgba(20,20,110,.6)', 'rgba(215,255,250,.9)');
          x.fillStyle = 'rgba(255,240,150,.85)'; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(14 + (i * 53) % 205, -18 + (i * 29) % 36, 1.6 + (i % 3) * .6, 0, TAU); x.fill(); }
        },
      });
      gloss(x, tailPath, 76, -12, 74, 8, .7, .04);
    });
    const fluke = sprite(-10, -76, 104, 76, k, (x) => { // vây đuôi hai thuỳ bo tròn, trong mờ
      const F = P('M-6 -8 C20 -18 30 -66 82 -72 C100 -72 100 -56 86 -46 C70 -34 62 -18 66 -6 Q70 0 66 6 C62 18 70 34 86 46 C100 56 100 72 82 72 C30 66 20 18 -6 8 Z');
      fin(x, F, [-4, 0], [90, 0], 'rgba(150,90,230,.95)', 'rgba(255,180,228,.78)', [[88, -66], [76, -52], [62, -34], [56, -14], [64, 0], [56, 14], [62, 34], [76, 52], [88, 66]], '#3c1470', e * 1.9, 'rgba(255,255,255,.7)');
      for (const [a, b, r] of [[60, -48, 3], [74, -58, 2.4], [48, -34, 2], [60, 48, 3], [74, 58, 2.4], [48, 34, 2]]) fill(x, E(a, b, r), '#fff');
    });
    const skirt = sprite(-48, -16, 50, 36, k, (x) => { // vạt lụa vây quanh eo
      const F = P('M-30 -8 C-10 -13 14 -13 30 -8 C40 6 46 18 44 26 C38 32 30 26 24 24 C20 34 8 34 3 26 C-2 34 -14 34 -19 24 C-26 30 -40 34 -44 24 C-42 16 -38 6 -30 -8 Z');
      fin(x, F, [0, -10], [0, 32], 'rgba(120,215,240,.95)', 'rgba(255,175,232,.82)', [[-36, 28], [-19, 24], [-6, 32], [12, 32], [24, 24], [38, 28]], '#5a46aa', e * .9, 'rgba(255,255,255,.7)');
    });
    const torso = sprite(-30, -50, 46, 36, k, (x) => {
      shape(x, P('M4 -46 C16 -46 20 -40 20 -30 L4 -28 C4 -36 4 -40 4 -46 Z'), skin(x, 12, -38, 14), skinEdge, e * .7);
      const body = P('M-14 -30 C-6 -38 8 -36 14 -36 C28 -36 36 -28 34 -18 C36 -8 28 -2 24 4 C22 12 26 18 30 24 C14 30 -12 30 -24 24 C-18 14 -12 10 -12 2 C-12 -10 -22 -18 -14 -30 Z');
      vol(x, body, lin(x, -20, 0, 36, 0, '#e0508a', '#ff8fb8', '#ffc4d8'), {
        d: 9, shade: 'rgba(130,20,90,.45)', rim: 'rgba(255,245,235,.9)', edge: '#5a0c40', ew: e * 1.8, deco: () => {
          for (let i = 0; i < 9; i++) stroke(x, P(`M11 -4 L${-20 + i * 7.5} -30`), 'rgba(255,230,240,.55)', e * .9);
          stroke(x, P('M-16 -22 C0 -12 22 -12 36 -24'), '#ffd860', e * 1.8);
          for (const [a, b] of [[-4, 10], [10, 14], [22, 10]]) fill(x, E(a, b, 2.4), '#ffe89a');
        },
      });
      shape(x, P('M-26 20 C-10 28 14 28 32 19 L32 27 C16 36 -12 36 -26 28 Z'), lin(x, 0, 20, 0, 34, '#fff2a0', '#e8a010'), '#8a5200', e * .9);
      for (let i = 0; i < 8; i++) { const a = -22 + i * 7.2; fill(x, E(a, 27 + Math.sin((i + .5) / 8 * PI) * 3, 2.3), '#fffdf4'); }
      shape(x, E(12, 28, 7), rad(x, 10, 26, 0, 9, '#ffffff', '#b8f0ff', '#2a80c0'), '#8a5200', e);
      stroke(x, P('M-2 -34 C6 -28 18 -27 27 -34'), '#ffd860', e * 2);
      for (let i = 0; i <= 8; i++) { const u = i / 8, a = 1 + u * 22, b = -33 + Math.sin(u * PI) * 9; fill(x, E(a, b, 2.3), rad(x, a - .7, b - .7, 0, 3, '#ffffff', '#f4d8ee')); }
      shape(x, P('M11 -24 C19 -22 21 -15 18 -11 L11 -7 L4 -11 C1 -15 3 -22 11 -24 Z'), rad(x, 9, -19, 0, 12, '#fff', '#ffd0a0', '#e07890'), '#8a4a3a', e * .7);
      for (const [cx, cy, a] of [[-10, -28, -.5], [30, -28, .5]]) { const puff = E(cx, cy, 11, 9, a); fill(x, puff, rad(x, cx - 3, cy - 3, 0, 14, 'rgba(255,255,255,.95)', 'rgba(255,180,215,.9)')); stroke(x, puff, '#b04080', e * .8); }
    });
    // đầu: tâm mặt (0,0), mặt nhìn nghiêng nhẹ về +X
    const EYES = [[-9.5, -.5, 10.4, 11.8], [16, -1, 8.6, 11]];
    const headS = sprite(-48, -58, 46, 36, k * 1.6, (x) => {
      const face = P('M-25 -8 C-26 -34 28 -36 28 -7 C29 9 17 23 4 28 C-10 26 -26 12 -25 -8 Z');
      vol(x, face, skin(x, 4, -2, 30), { d: 7, shade: 'rgba(205,90,70,.22)', rim: 'rgba(255,255,245,.5)', edge: '#6a2030', ew: e * 1.35 });
      shape(x, E(-24, 5, 4.2, 6.5, -.2), skin(x, -24, 5, 8), skinEdge, e * .6); fill(x, E(-25, 15, 3.6), rad(x, -26, 14, 0, 4.4, '#fff', '#c8e8ff', '#8a9ad0'));
      for (const [a, b, rx] of [[-15, 13, 8], [22, 12, 5.5]]) fill(x, E(a, b, rx, 5), rad(x, a, b, 0, rx, 'rgba(255,90,120,.62)', 'rgba(255,120,140,0)'));
      for (const [cx, cy, w, h] of EYES) {
        const white = E(cx, cy, w, h); fill(x, white, '#fff'); x.save(); x.clip(white);
        fill(x, E(cx + 1.2, cy + 1.2, w * .8, h * .84), lin(x, 0, cy - h, 0, cy + h, '#1c0a50', [.45, '#4a34c0'], '#6cf0ee'));
        fill(x, E(cx + 1.4, cy + .8, w * .38, h * .42), '#0e0526');
        fill(x, E(cx + w * .42, cy - h * .28, w * .3, h * .26), '#fff'); fill(x, E(cx - w * .26, cy + h * .46, w * .15), '#fff');
        fill(x, E(cx, cy - h, w * 1.2, h * .36), 'rgba(60,20,70,.28)'); x.restore();
        stroke(x, P(`M${cx - w - .6} ${cy - 1.5} C${cx - w * .7} ${cy - h * 1.22} ${cx + w * .7} ${cy - h * 1.22} ${cx + w + .8} ${cy - 2.5}`), '#180820', e * 2.5);
        stroke(x, P(`M${cx + w} ${cy - 3} q3.5 -1 5 -4.5 M${cx + w * .68} ${cy - h * .82} q2.5 -1.5 3 -4.5`), '#180820', e * 1.4);
        stroke(x, P(`M${cx - w * .6} ${cy + h * .86} Q${cx} ${cy + h * 1.12} ${cx + w * .66} ${cy + h * .8}`), 'rgba(110,40,60,.4)', e * .55);
      }
      stroke(x, P('M-19 -17 Q-10 -23 0 -18 M11 -18 Q18 -22 25 -17'), '#3a1440', e * 1.4);
      stroke(x, P('M5 9 q3 2.5 -.5 4'), 'rgba(180,80,65,.65)', e * .7);
      const mouth = P('M-8 14.5 Q4 18 17 13 Q13 26.5 4 26.5 Q-5 26 -8 14.5 Z'); fill(x, mouth, '#8a0c30'); x.save(); x.clip(mouth); fill(x, E(5, 26, 8, 5), '#ff7a92'); fill(x, P('M-10 11 H20 V17 Q5 20 -10 17.5 Z'), '#fff'); x.restore(); stroke(x, mouth, '#a80c3c', e * 1.5);
      // tóc mái rẽ lệch, ôm mặt
      const cap = P('M-27 16 C-42 -6 -40 -44 -8 -52 C22 -58 46 -40 37 -8 C36 -1 33 5 29 9 C31 -6 27 -18 20 -24 C14 -12 -2 -7 -14 -10 C-6 -14 0 -20 2 -27 C-6 -18 -14 -13 -21 -12 C-24 -4 -22 6 -27 16 Z');
      vol(x, cap, lin(x, -12, -56, 22, 8, '#7230b4', '#341468', '#1e0a42'), { d: 7, shade: 'rgba(8,0,30,.45)', rim: 'rgba(196,150,255,.9)', edge: '#14042c', ew: e * 1.3 });
      for (const d of ['M-28 -26 C-14 -48 18 -50 32 -32', 'M-32 -12 C-30 -30 -18 -42 -4 -44', 'M14 -42 C26 -36 33 -27 34 -16']) stroke(x, P(d), 'rgba(205,160,255,.55)', e);
      gloss(x, cap, 6, -40, 27, 6.5, .7, .08);
      // vỏ sò cài tóc và ngọc
      x.save(); x.translate(-24, -37); x.rotate(-.55);
      const sh = P('M0 8 C-18 2 -18 -16 -10 -16 C-9 -22 -3 -22 0 -18 C3 -22 9 -22 10 -16 C18 -16 18 2 0 8 Z');
      shape(x, sh, rad(x, 0, 6, 2, 26, '#fff4d0', '#ffb0c8', '#ff6a9a'), '#a83068', e * .9);
      for (let i = -2; i <= 2; i++) stroke(x, P(`M0 7 L${i * 6.5} ${-16 + Math.abs(i) * 2}`), 'rgba(255,255,255,.8)', e * .7);
      fill(x, E(0, 8, 5), rad(x, -1.5, 6.5, 0, 6, '#ffffff', '#ffe0f4', '#c890c0')); x.restore();
      for (const [a, b, r] of [[-37, -23, 3.6], [-38, -13, 2.8], [-8, -49, 3]]) fill(x, E(a, b, r), rad(x, a - 1, b - 1, 0, r * 1.3, '#ffffff', '#e8d0f4'));
    });
    const pearl = sprite(-20, -20, 20, 20, k, (x) => { fill(x, E(0, 0, 15), rad(x, -5, -5, 0, 23, '#ffffff', '#d8f4ff', '#c878e0')); gloss(x, null, -5, -6, 6, 4.5, 1); stroke(x, E(0, 0, 15), '#7a50b0', e); });
    const gc = document.createElement('canvas').getContext('2d');
    const hairBack = lin(gc, 20, -130, -130, 10, '#2c1058', [.45, '#4a1e92'], [.8, '#7a34b4'], [1, '#c062c8']);
    return (g, t) => {
      const w = Math.sin(t * 2.1), w2 = Math.sin(t * 2.1 - 1.2), w3 = Math.sin(t * 2.1 - 2.4), bob = Math.sin(t * 1.5) * 5;
      g.save(); g.scale(.95, .95); g.translate(0, 36 + bob); g.lineCap = g.lineJoin = 'round';
      glow(g, '120,220,255', 0, -30, 145, .4 + Math.sin(t * 2.4) * .08);
      const hx = 14, hy = -94; // tâm mặt
      // suối tóc phía sau: khối sát đầu, rồi các lọn dài uốn chữ S, gốc dày ngọn mảnh bay theo dòng
      g.fillStyle = hairBack; g.strokeStyle = '#1c0838'; g.lineWidth = e * 1.8; g.beginPath();
      smoothClosed(g, [[hx + 26, hy - 40], [hx - 10, hy - 74], [-56, -150 + w * 3], [-84, -114 + w2 * 5], [-76, -72], [-60, -44], [-30, -28], [-12, -50], [hx + 14, hy + 18]]);
      g.stroke(); g.fill();
      const strand = (c, lw, a, b, c2, d) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(b[0], b[1], c2[0], c2[1], d[0], d[1]); g.stroke(); };
      for (const [a, b, c, d, wd, col] of [
        [[hx - 18, hy - 54], [-78, -172 + w * 6], [-112, -90 + w2 * 15], [-166, -120 + w3 * 18], 19, '#5326a0'],
        [[hx - 32, hy - 34], [-76, -120 + w * 7], [-98, -40 + w2 * 16], [-158, -64 + w3 * 22], 21, '#6a30b4'],
        [[hx - 36, hy - 6], [-68, -82 + w * 6], [-72, 4 + w2 * 14], [-134, -12 + w3 * 22], 18, '#5326a0'],
        [[hx - 32, hy + 18], [-44, -48 + w * 5], [-42, 20 + w2 * 11], [-90, 22 + w3 * 18], 14, '#7a3cc0'],
      ]) {
        const lock = taper(bez(a, b, c, d), (u) => wd * (1 - u * u) + .8, 22);
        g.fillStyle = col; g.strokeStyle = '#1c0838'; g.lineWidth = e * 2.4; g.stroke(lock); g.fill(lock);
        strand('rgba(232,196,255,.8)', 4, a, [b[0], b[1] - 6], [c[0], c[1] - 6], d);
        strand('rgba(20,4,50,.35)', 2, a, [b[0] + 4, b[1] + 8], [c[0] + 2, c[1] + 6], [d[0] + 14, d[1] + 4]);
      }
      // tay sau
      g.strokeStyle = '#b4604a'; g.lineWidth = 11; g.beginPath(); g.moveTo(-6, -26); g.quadraticCurveTo(-30, -4 + w * 3, -46, -14 + w2 * 9); g.stroke(); g.strokeStyle = '#f4b898'; g.lineWidth = 8.6; g.stroke();
      // đuôi uốn chữ S, sóng truyền từ eo ra chóp
      const spine = bez([8, 18], [22 + w * 8, 72], [-28 + w2 * 17, 108 + w2 * 9], [-98 + w3 * 7, 68 + w3 * 32]);
      bend(g, tail, spine, 30);
      const p1 = spine(1), p0 = spine(.93);
      at(g, fluke, p1[0], p1[1], Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + Math.sin(t * 2.1 - 3.4) * .3, .86, .84 + Math.cos(t * 2.1 - 3.4) * .1);
      at(g, skirt, 6, 30, w * .06);
      at(g, torso, 1, 1, 0, 1.0);
      // đầu
      g.save(); g.translate(hx, hy); g.rotate(Math.sin(t * 1.3) * .06); g.scale(1.85, 1.85);
      put(g, headS);
      const blinking = (t * .8) % 3.3 < .12, wink = t % 6.2 > 4.6 && t % 6.2 < 5.1;
      if (blinking || wink) for (let i = 0; i < 2; i++) {
        if (!blinking && i === 0) continue; const [a, b, rx, ry] = EYES[i];
        g.fillStyle = '#ffdfc6'; g.beginPath(); g.ellipse(a, b - 1, rx + 1.6, ry + 1.6, 0, 0, TAU); g.fill();
        g.strokeStyle = '#24102e'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(a - rx + 1, b + 1); g.quadraticCurveTo(a, b + (blinking ? 6 : -6), a + rx - 1, b); g.stroke();
      }
      g.restore();
      // lọn tóc mềm buông trước vai
      g.fillStyle = '#46208a'; g.strokeStyle = '#1c0838'; g.lineWidth = e * 1.7; g.beginPath();
      smoothClosed(g, [[hx - 38, hy - 6], [hx - 52, hy + 40], [-32 + w2 * 4, -24], [-48 + w3 * 8, -2 + w * 4], [-28 + w3 * 8, 2], [-14 + w2 * 4, -20], [-14, -40], [hx - 34, hy + 28]]);
      g.stroke(); g.fill();
      strand('rgba(232,196,255,.75)', 3.4, [hx - 38, hy + 8], [hx - 46, hy + 42], [-20 + w2 * 3, -26], [-38 + w3 * 8, -2]);
      // tay trước nâng viên ngọc
      const ax = 80 + w2 * 4, ay = -26 + w * 6;
      g.strokeStyle = '#b4604a'; g.lineWidth = 11.5; g.beginPath(); g.moveTo(32, -26); g.quadraticCurveTo(40, 4, 50, -4 + w * 2); g.quadraticCurveTo(60, -12, ax - 4, ay + 14); g.stroke(); g.strokeStyle = '#ffd9c0'; g.lineWidth = 9; g.stroke();
      g.fillStyle = '#ffd9c0'; g.strokeStyle = '#b4604a'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(ax, ay + 12, 10, 5.5, -.35, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(ax + 5, ay + 9); g.quadraticCurveTo(ax + 17, ay + 4, ax + 14, ay - 3); g.stroke();
      g.strokeStyle = '#ffd860'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(54, -14 + w * 2); g.lineTo(62, -6 + w * 2); g.stroke();
      glow(g, '160,235,255', ax + 1, ay - 3, 38 + Math.sin(t * 4) * 5, .9); at(g, pearl, ax + 1, ay - 3);
      sparkle(g, t * .8, 5, 116, 100, 13, '#fff5ff', -10, -4);
      g.strokeStyle = 'rgba(225,250,255,.85)'; g.lineWidth = 1.8; g.fillStyle = 'rgba(200,240,255,.22)';
      for (let i = 0; i < 4; i++) { const p = (t * .2 + i * .25) % 1, x = (i < 2 ? -150 + i * 34 : 70 + i * 14) + Math.sin(t * 2 + i) * 8, y = 100 - p * 190, r = 3 + (i % 3) * 2; g.beginPath(); g.arc(x, y, r * Math.min(1, (1 - p) * 4), 0, TAU); g.fill(); g.stroke(); }
      g.restore();
    };
  }

  /* ---------- Thần Tài đội mũ lặn ---------- */
  function godOfWealth(k) {
    const e = 1.3 / k, gold = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#fff8b0', '#ffc81a', '#a86000');
    const ingot = (x, cx, cy, s) => { // thỏi vàng
      x.save(); x.translate(cx, cy); x.scale(s, s);
      const boat = P('M-40 -14 C-34 6 -22 20 0 20 C22 20 34 6 40 -14 C28 -4 16 -4 16 -4 L-16 -4 C-16 -4 -28 -4 -40 -14 Z');
      vol(x, boat, gold(x, -14, 20), { d: 9, shade: 'rgba(140,70,0,.6)', rim: 'rgba(255,255,220,.95)', edge: '#7a4600', ew: e / s });
      const dome = P('M-18 -3 C-18 -28 18 -28 18 -3 C8 2 -8 2 -18 -3 Z'); vol(x, dome, gold(x, -24, 0), { d: 7, shade: 'rgba(140,70,0,.5)', edge: '#7a4600', ew: e / s });
      gloss(x, dome, -6, -15, 9, 6, 1); gloss(x, boat, -16, 2, 16, 5, .8, .3); x.restore();
    };
    const body = sprite(-108, -44, 126, 108, k, (x) => {
      const robe = P('M-58 8 C-66 -16 -28 -24 10 -24 C50 -24 84 -16 76 8 C96 44 92 78 74 92 C40 102 -20 102 -54 92 C-74 76 -76 42 -58 8 Z');
      vol(x, robe, lin(x, -70, 0, 90, 0, '#9a0410', '#e8141c', '#ff5a30'), {
        d: 24, shade: 'rgba(60,0,20,.55)', rim: 'rgba(255,190,140,.8)', edge: '#4a0008', ew: e * 1.3, deco: () => {
          fill(x, P('M-90 74 C-40 92 60 92 110 74 L110 120 L-90 120 Z'), gold(x, 74, 100));
          for (let i = 0; i < 9; i++) stroke(x, P(`M${-62 + i * 18} 92 q9 -12 18 0`), '#2a7ae0', e * 2.2);
          for (const [a, b] of [[-44, 44], [62, 40], [-30, 70], [50, 68]]) { stroke(x, E(a, b, 9), '#ffd23a', e * 2); fill(x, E(a, b, 3), '#ffd23a'); }
          stroke(x, P('M10 10 L10 92'), '#ffd23a', e * 4);
        },
      });
      shape(x, P('M-62 50 C-20 66 40 66 82 48 L83 62 C40 80 -20 80 -63 64 Z'), gold(x, 50, 76), '#7a4600', e);
      for (const a of [-42, -18, 38, 60]) fill(x, E(a, 63 + (a > 0 ? 2 : 4), 5.5), rad(x, a - 2, 61, 0, 8, '#d0fff0', '#10b080', '#04603c'));
      // đai mũ lặn bằng đồng
      const col = P('M-52 -10 C-44 -28 64 -28 72 -10 C78 12 50 22 10 22 C-30 22 -58 12 -52 -10 Z');
      vol(x, col, lin(x, -52, -22, 72, 22, '#ffe8a0', '#d89428', '#7a4408', '#e8b050'), { d: 9, edge: '#4a2400', ew: e * 1.2, rim: 'rgba(255,255,220,.9)' });
      for (let i = 0; i < 7; i++) { const u = i / 6, a = -40 + u * 100, b = 2 + Math.sin(u * PI) * 10; fill(x, E(a, b, 4.6), rad(x, a - 1.5, b - 1.5, 0, 6, '#fff8d0', '#8a5000')); }
    });
    const head = sprite(-78, -84, 80, 76, k, (x) => {
      // mũ quan cánh chuồn
      for (const a of [-1, 1]) { const wing = P(`M${a * 24} -34 C${a * 38} -52 ${a * 60} -48 ${a * 62} -34 C${a * 54} -24 ${a * 38} -24 ${a * 24} -24 Z`); shape(x, wing, gold(x, -48, -24), '#7a4600', e); gloss(x, wing, a * 46, -40, 10, 4, .9); }
      for (const a of [-1, 1]) shape(x, E(a * 34, 2, 8, 12), '#f8b488', '#9a4a30', e);
      const face = P('M-33 -10 C-36 -40 36 -40 33 -10 C40 18 22 34 0 34 C-22 34 -40 18 -33 -10 Z');
      vol(x, face, rad(x, 2, -10, 4, 48, '#ffe4c8', '#ffc498', '#e88a64'), { d: 10, shade: 'rgba(170,50,30,.4)', rim: 'rgba(255,255,240,.6)', edge: '#9a4a30', ew: e });
      // râu đen
      const beard = P('M-30 8 C-24 16 -10 14 0 12 C10 14 24 16 30 8 C36 30 24 40 20 44 C22 52 14 58 8 54 C8 66 -8 66 -8 54 C-14 58 -22 52 -20 44 C-24 40 -36 30 -30 8 Z');
      vol(x, beard, lin(x, 0, 8, 0, 64, '#4a3a48', '#181018', '#060408'), { d: 8, edge: '#000', ew: e, rim: 'rgba(170,150,200,.7)' });
      for (const a of [-16, -5, 6, 17]) stroke(x, P(`M${a} 24 q-4 14 1 26`), 'rgba(180,170,210,.4)', e);
      // miệng cười
      const mouth = P('M-15 14 C-6 17 6 17 15 14 C12 32 -12 32 -15 14 Z'); shape(x, mouth, '#7a0c18', '#3a0408', e);
      x.save(); x.clip(mouth); fill(x, E(0, 29, 10, 7), '#ff6a78'); fill(x, P('M-14 12 H14 V19 Q0 22 -14 19 Z'), '#fff'); x.restore();
      for (const a of [-1, 1]) shape(x, P(`M0 8 C${a * 8} 2 ${a * 22} 6 ${a * 34} 20 C${a * 22} 16 ${a * 10} 18 0 13 Z`), '#1a1018', '#000', e * .6);
      fill(x, E(0, 3, 8, 6.5), rad(x, -2, 1, 0, 10, '#ffc0a0', '#f08868')); gloss(x, null, -2, 1, 4, 2.5, .8);
      for (const a of [-1, 1]) {
        fill(x, E(a * 22, 5, 9, 6), rad(x, a * 22, 5, 0, 10, 'rgba(255,70,80,.65)', 'rgba(255,90,100,0)'));
        eye(x, a * 13, -8, 7.5, '#5a2a10', '#c88a40');
        shape(x, P(`M${a * 3} -19 C${a * 10} -28 ${a * 22} -27 ${a * 31} -16 C${a * 22} -21 ${a * 12} -21 ${a * 4} -15 Z`), '#181018', '#000', e * .5);
      }
      const hat = P('M-34 -20 C-40 -46 -24 -50 -20 -50 C-20 -68 20 -68 20 -50 C24 -50 40 -46 34 -20 C16 -30 -16 -30 -34 -20 Z');
      vol(x, hat, lin(x, 0, -66, 0, -22, '#ff5a48', '#d80c1c', '#7a0010'), { d: 9, edge: '#3a0008', ew: e * 1.2, rim: 'rgba(255,200,170,.9)', shade: 'rgba(50,0,20,.55)' });
      shape(x, P('M-35 -22 C-16 -34 16 -34 35 -22 L34 -15 C16 -26 -16 -26 -34 -15 Z'), gold(x, -34, -14), '#7a4600', e);
      shape(x, P('M0 -58 L11 -45 L0 -31 L-11 -45 Z'), rad(x, -3, -48, 0, 18, '#d8fff0', '#10c088', '#046840'), '#ffd23a', e * 1.6);
      for (const [a, b] of [[-22, -36], [22, -36], [0, -64]]) fill(x, E(a, b, 5), rad(x, a - 1.5, b - 1.5, 0, 7, '#fff', '#ffd860', '#b87000'));
    });
    const glass = sprite(-92, -96, 92, 90, k, (x) => {
      fill(x, E(0, -2, 78, 76), rad(x, -6, -12, 30, 90, 'rgba(160,230,255,0)', [.62, 'rgba(160,230,255,.1)'], [1, 'rgba(200,245,255,.55)']));
      stroke(x, E(0, -2, 78, 76), 'rgba(220,250,255,.95)', e * 1.8); stroke(x, E(0, -2, 74, 72), 'rgba(90,170,220,.45)', e * 2);
      stroke(x, P('M-60 -20 C-56 -46 -36 -64 -10 -68'), 'rgba(255,255,255,.9)', 7); stroke(x, P('M-64 -2 L-63 -8'), 'rgba(255,255,255,.9)', 7); stroke(x, P('M62 22 C54 38 44 46 34 50'), 'rgba(255,255,255,.5)', 5);
      gloss(x, null, -34, -48, 20, 12, .7, -.6);
      shape(x, P('M-20 -76 C-20 -86 20 -86 20 -76 C8 -72 -8 -72 -20 -76 Z'), gold(x, -86, -72), '#6a3a00', e); fill(x, E(0, -86, 8, 5), '#c88a20'); stroke(x, E(0, -86, 8, 5), '#6a3a00', e);
    });
    const hands = sprite(-72, -40, 72, 44, k, (x) => {
      ingot(x, 0, -2, 1.25);
      for (const a of [-1, 1]) {
        const sleeve = P(`M${a * 62} -28 C${a * 66} 0 ${a * 52} 22 ${a * 22} 30 C${a * 18} 18 ${a * 24} 10 ${a * 34} 8 C${a * 36} -8 ${a * 46} -24 ${a * 62} -28 Z`);
        vol(x, sleeve, lin(x, 0, -28, 0, 30, '#ff4a30', '#c80a18'), { d: 9, edge: '#4a0008', ew: e, rim: 'rgba(255,200,150,.85)' });
        stroke(x, P(`M${a * 22} 29 C${a * 18} 18 ${a * 24} 10 ${a * 34} 8`), '#ffd23a', 6);
        shape(x, E(a * 25, 17, 14, 10, -a * .5), rad(x, a * 25 - 3, 13, 0, 17, '#ffe0c4', '#f0a078'), '#9a4a30', e);
      }
    });
    const boot = sprite(-22, -12, 38, 36, k, (x) => {
      const B = P('M-14 -10 L12 -10 C12 4 16 6 24 8 C34 12 34 26 24 28 L-14 28 C-20 18 -18 4 -14 -10 Z');
      vol(x, B, lin(x, 0, -10, 0, 28, '#8a96a8', '#3c465a', '#10141e'), { d: 9, edge: '#05070c', ew: e * 1.2 }); shape(x, P('M-18 22 L30 22 L28 32 L-16 32 Z'), gold(x, 22, 32), '#6a3a00', e);
    });
    const coin = sprite(-14, -14, 14, 14, k, (x) => { fill(x, E(0, 0, 11), rad(x, -3, -4, 0, 17, '#fff8b0', '#ffc010', '#a86000')); stroke(x, E(0, 0, 11), '#7a4600', e); shape(x, P('M-3.5 -3.5 h7 v7 h-7 Z'), '#7a4600'); });
    return (g, t) => {
      const bob = Math.sin(t * 2.1) * 6, w = Math.sin(t * 3);
      glow(g, '255,205,60', 6, -10, 150, .5 + Math.sin(t * 3.5) * .12);
      g.save(); g.translate(0, bob); g.rotate(Math.sin(t * 1.5) * .045);
      // ống thở
      g.lineCap = 'round'; g.beginPath(); g.moveTo(-44, -90); g.bezierCurveTo(-90, -130, -130, -70 + w * 10, -112, -20); g.bezierCurveTo(-96, 22, -130, 40, -158, 20 + w * 14);
      g.strokeStyle = '#3a1c04'; g.lineWidth = 15; g.stroke(); g.strokeStyle = '#c8862a'; g.lineWidth = 10; g.stroke(); g.setLineDash([3, 8]); g.strokeStyle = '#ffe0a0'; g.stroke(); g.setLineDash([]);
      at(g, boot, -28, 90, .25 + w * .28); at(g, boot, 38, 92, -.1 - w * .28);
      put(g, body);
      g.save(); g.translate(8, -52); g.save(); g.scale(1.04, 1.04); g.translate(1, 3); g.rotate(Math.sin(t * 2.1 + 1) * .05); put(g, head); blink(g, t, -13, -8, 8, '#ffc498'); blink(g, t, 13, -8, 8, '#ffc498'); g.restore(); put(g, glass); g.restore();
      const iy = 36 + Math.sin(t * 2.1 + 1.6) * 3; glow(g, '255,230,100', 14, iy - 6, 56, .55 + Math.sin(t * 6) * .25); at(g, hands, 12, iy);
      sparkle(g, t * 1.4, 3, 40, 18, 15, '#ffffff', 14, iy - 8);
      g.restore();
      for (let i = 0; i < 6; i++) { const a = t * .9 + i * TAU / 6; at(g, coin, Math.cos(a) * 132, Math.sin(a) * 40 + 36 + Math.sin(t * 3 + i) * 8, 0, Math.abs(Math.cos(t * 3 + i)) * .8 + .2, 1); }
      g.strokeStyle = 'rgba(225,250,255,.85)'; g.lineWidth = 1.8; g.fillStyle = 'rgba(200,240,255,.22)';
      for (let i = 0; i < 5; i++) { const p = (t * .5 + i * .2) % 1; g.beginPath(); g.arc(-158 + Math.sin(t * 4 + i * 2) * 8, 18 - p * 130, 2 + p * 7, 0, TAU); g.fill(); g.stroke(); }
      sparkle(g, t, 6, 120, 110, 16, '#fff3a0');
    };
  }

  /* ---------- Long Vương: ít mảng, mảng to, đọc được trên màn hình điện thoại ---------- */
  function dragonKing(k) {
    const e = 1.3 / k, ink = '#2a0c00', gold = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#fff8b0', '#ffc418', '#a85c00');
    const halo = sprite(-164, -164, 164, 164, k, (x) => { // hào quang vàng
      fill(x, E(0, 0, 160), rad(x, 0, 0, 30, 162, 'rgba(255,236,140,.85)', 'rgba(255,200,50,.28)', 'rgba(255,200,50,0)'));
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, p = new Path2D(); p.moveTo(Math.cos(a - .11) * 60, Math.sin(a - .11) * 60); p.lineTo(Math.cos(a) * 162, Math.sin(a) * 162); p.lineTo(Math.cos(a + .11) * 60, Math.sin(a + .11) * 60); p.closePath(); fill(x, p, rad(x, 0, 0, 50, 162, 'rgba(255,250,190,.85)', 'rgba(255,210,60,0)')); }
    });
    const tail = sprite(0, -50, 236, 50, k, (x) => { // đuôi rồng vàng
      const p = P('M0 -40 C60 -42 140 -26 232 -7 L232 7 C140 26 60 42 0 40 Z');
      vol(x, p, lin(x, 0, 0, 232, 0, '#ffc010', [.6, '#ffd838'], '#ff8a10'), {
        d: 14, shade: 'rgba(140,40,0,.6)', rim: 'rgba(255,255,210,.95)', edge: ink, ew: e * 2.2, deco: () => {
          scales(x, null, 0, 236, -42, 42, 28, 'rgba(150,60,0,.75)', 'rgba(255,255,200,.85)');
          fill(x, P('M0 18 C70 28 150 18 236 5 L236 50 L0 50 Z'), 'rgba(255,248,200,.9)');
        },
      });
      gloss(x, p, 70, -18, 78, 7, .7, .06);
    });
    const tfin = sprite(-8, -66, 92, 66, k, (x) => fin(x, P('M-4 -8 C20 -16 30 -60 78 -62 C92 -58 84 -46 72 -38 C62 -26 62 -10 84 0 C62 10 62 26 72 38 C84 46 92 58 78 62 C30 60 20 16 -4 8 Z'), [-4, 0], [84, 0], '#ff7a10', '#e8101c', [[76, -56], [64, -28], [78, 0], [64, 28], [76, 56]], ink, e * 1.8, 'rgba(255,240,160,.85)'));
    const trident = sprite(-48, -200, 48, 112, k, (x) => {
      shape(x, P('M-7 -130 L7 -130 L6 96 L-6 96 Z'), lin(x, -7, 0, 7, 0, '#a86000', '#fff0a0', '#9a5600'), ink, e * 1.4);
      const prong = P('M0 -197 L14 -166 L8 -167 L8 -146 C20 -146 24 -153 24 -164 L17 -164 L32 -190 L44 -160 L38 -162 C38 -134 24 -124 10 -124 L-10 -124 C-24 -124 -38 -134 -38 -162 L-44 -160 L-32 -190 L-17 -164 L-24 -164 C-24 -153 -20 -146 -8 -146 L-8 -167 L-14 -166 Z');
      vol(x, prong, gold(x, -197, -124), { d: 9, shade: 'rgba(140,60,0,.55)', edge: ink, ew: e * 1.8, rim: 'rgba(255,255,230,.95)' });
      shape(x, E(0, -126, 13, 12), rad(x, -3, -130, 0, 18, '#ffd0dc', '#ff1844', '#700018'), '#ffe27a', e * 1.5); fill(x, E(-4, -131, 3.5), '#fff');
      shape(x, P('M-11 96 L11 96 L0 112 Z'), gold(x, 96, 112), ink, e);
    });
    const torso = sprite(-60, -50, 66, 84, k, (x) => { // long bào
      const B = P('M-42 -34 C-18 -46 24 -46 48 -34 C52 -6 38 18 36 40 C38 54 48 64 54 74 C20 82 -18 82 -50 74 C-42 64 -34 54 -32 40 C-34 18 -50 -8 -42 -34 Z');
      vol(x, B, lin(x, -48, 0, 54, 0, '#141c78', '#2448c8', '#4a8cf0'), {
        d: 17, shade: 'rgba(0,4,40,.55)', rim: 'rgba(170,225,255,.85)', edge: '#04082e', ew: e * 2, deco: () => {
          fill(x, P('M-14 -46 L20 -46 L16 90 L-12 90 Z'), gold(x, -40, 80));
          fill(x, P('M-60 62 C-20 74 30 74 70 62 L70 90 L-60 90 Z'), gold(x, 62, 80));
        },
      });
      shape(x, P('M-37 32 C-10 44 18 44 39 32 L39 50 C16 62 -12 62 -37 50 Z'), lin(x, 0, 32, 0, 60, '#ff5a48', '#b0061c'), ink, e * 1.5);
      shape(x, E(2, 48, 17, 15), rad(x, -3, 43, 0, 22, '#d8fff0', '#10c088', '#035838'), '#ffe27a', e * 2.4); gloss(x, null, -4, 42, 7, 5, 1);
    });
    const pads = sprite(-104, -66, 110, -2, k, (x) => {
      for (const a of [-1, 1]) {
        const cx = a * 46 + 3, pad = P(`M${cx - a * 24} -40 C${cx - a * 2} -54 ${cx + a * 26} -48 ${cx + a * 50} -60 C${cx + a * 46} -28 ${cx + a * 30} -8 ${cx + a * 8} -8 C${cx - a * 8} -14 ${cx - a * 18} -26 ${cx - a * 24} -40 Z`);
        vol(x, pad, gold(x, -58, -8), { d: 12, shade: 'rgba(130,60,0,.55)', edge: ink, ew: e * 1.9, rim: 'rgba(255,255,220,.95)' });
        shape(x, E(cx + a * 12, -30, 9, 9), rad(x, cx + a * 12 - 3, -33, 0, 13, '#ffd0dc', '#ff1844', '#700018'), ink, e);
      }
    });
    const head = sprite(-82, -132, 82, 40, k * 1.35, (x) => {
      for (const a of [-1, 1]) fin(x, P(`M${a * 26} -12 C${a * 44} -34 ${a * 64} -38 ${a * 76} -34 C${a * 64} -18 ${a * 66} -6 ${a * 74} 8 C${a * 52} 14 ${a * 38} 10 ${a * 26} 4 Z`), [a * 26, 0], [a * 72, -18], '#0c9a9a', '#8affe0', [[a * 72, -30], [a * 68, 4]], '#022c36', e * 1.5);
      for (const a of [-1, 1]) shape(x, P(`M${a * 12} -46 C${a * 34} -58 ${a * 42} -72 ${a * 40} -92 C${a * 40} -108 ${a * 48} -120 ${a * 64} -122 C${a * 56} -110 ${a * 55} -102 ${a * 55} -96 C${a * 62} -104 ${a * 72} -106 ${a * 79} -100 C${a * 66} -94 ${a * 58} -86 ${a * 56} -74 C${a * 52} -54 ${a * 42} -40 ${a * 28} -32 Z`), lin(x, 0, -122, 0, -36, '#fff6c0', '#ffb818', '#b86800'), ink, e * 1.8);
      const face = P('M-34 -24 C-36 -56 36 -56 34 -24 C40 -2 32 18 20 26 C7 32 -7 32 -20 26 C-32 18 -40 -2 -34 -24 Z');
      vol(x, face, rad(x, 0, -22, 4, 54, '#e4fff6', '#5ce6c4', '#10808a'), { d: 9, shade: 'rgba(0,40,60,.4)', rim: 'rgba(240,255,250,.85)', edge: '#022c36', ew: e * 2 });
      for (const a of [-1, 1]) {
        eye(x, a * 15, -15, 11.5, '#ff8a00', '#ffe860');
        shape(x, P(`M${a * 2} -26 C${a * 10} -42 ${a * 32} -42 ${a * 54} -50 C${a * 46} -38 ${a * 46} -34 ${a * 48} -27 C${a * 34} -32 ${a * 18} -30 ${a * 5} -20 Z`), '#ffffff', '#1c4c68', e * 1.3);
      }
      const nose = P('M-9 -10 C-7 0 -16 2 -15 9 C-13 17 -4 13 0 15 C4 13 13 17 15 9 C16 2 7 0 9 -10 Z'); vol(x, nose, lin(x, 0, -10, 0, 16, '#a0ffe4', '#189488'), { d: 5, edge: '#022c36', ew: e * 1.2 }); fill(x, E(-7.5, 9, 3, 2.2), '#022c36'); fill(x, E(7.5, 9, 3, 2.2), '#022c36');
      const cr = P('M-34 -44 L-42 -86 L-18 -68 L0 -104 L18 -68 L42 -86 L34 -44 C12 -55 -12 -55 -34 -44 Z');
      vol(x, cr, gold(x, -104, -44), { d: 9, shade: 'rgba(130,60,0,.55)', rim: 'rgba(255,255,220,.95)', edge: ink, ew: e * 1.9 });
      shape(x, P('M-35 -46 C-11 -58 11 -58 35 -46 L33 -37 C11 -48 -11 -48 -33 -37 Z'), lin(x, 0, -56, 0, -37, '#ff5a48', '#a80418'), ink, e * 1.2);
      shape(x, E(0, -69, 11, 13), rad(x, -3, -74, 0, 18, '#ffd8e0', '#ff1844', '#70001c'), '#fff0a0', e * 1.6); fill(x, E(-3.5, -74, 3.5), '#fff');
      for (const [a, b] of [[-42, -86], [0, -104], [42, -86]]) shape(x, E(a, b, 7, 7), rad(x, a - 2, b - 2, 0, 10, '#ffffff', '#d8f4ff', '#60b8e0'), ink, e);
    });
    const pearl = sprite(-30, -30, 30, 30, k, (x) => { fill(x, E(0, 0, 25), rad(x, -8, -8, 0, 38, '#ffffff', '#8aeaff', '#1860d0')); gloss(x, null, -8, -9, 9, 7, 1); stroke(x, E(0, 0, 25), '#08285c', e * 1.6); stroke(x, P('M-12 8 C-2 16 12 12 15 0 C16 -8 8 -11 4 -5'), 'rgba(255,255,255,.85)', e * 1.6); });
    const gc = document.createElement('canvas').getContext('2d');
    const capeG = lin(gc, 0, -80, -110, 100, '#ff2a3a', '#c80a3c', '#5c0868'), beardG = lin(gc, 0, 0, 0, 96, '#ffffff', '#f4fcff', '#b4d8f0');
    return (g, t) => {
      const w = Math.sin(t * 2.2), w2 = Math.sin(t * 2.2 - 1.3), w3 = Math.sin(t * 2.2 - 2.6), bob = Math.sin(t * 1.5) * 6;
      g.save(); g.translate(0, 58 + bob); g.scale(.92, .92); g.lineCap = g.lineJoin = 'round';
      g.save(); g.translate(0, -66); g.rotate(t * .25); g.globalAlpha *= .8 + Math.sin(t * 2.6) * .15; put(g, halo); g.restore();
      // áo choàng đỏ bay rộng: một mảng lớn làm nền cho dáng vua
      g.fillStyle = capeG; g.strokeStyle = ink; g.lineWidth = 8; g.beginPath(); g.moveTo(-28, -54);
      g.bezierCurveTo(-72, -88 + w * 9, -112, -46 + w2 * 16, -154, -70 + w3 * 20);
      g.bezierCurveTo(-128, -28 + w3 * 14, -152, 12 + w2 * 14, -150, 54 + w3 * 20);
      g.quadraticCurveTo(-112, 40 + w2 * 12, -96, 78 + w * 8); g.quadraticCurveTo(-62, 54 + w * 8, -30, 82 + w2 * 8);
      g.quadraticCurveTo(10, 56, 66, 66 + w3 * 10); g.bezierCurveTo(70, 20, 50, -24, 30, -54); g.closePath();
      g.stroke(); g.fill(); g.strokeStyle = '#ffd030'; g.lineWidth = 4; g.stroke();
      // đuôi
      const spine = bez([0, 46], [20 + w * 10, 118], [-58 + w2 * 16, 142 + w2 * 6], [-118 + w3 * 8, 82 + w3 * 28]);
      const p1 = spine(1), p0 = spine(.92);
      at(g, tfin, p1[0], p1[1], Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + Math.sin(t * 2.2 - 3.5) * .26, .95);
      bend(g, tail, spine, 28);
      put(g, torso);
      // tay áo to: phải cầm đinh ba, trái nâng long châu
      const R = [96, -4 + w * 5], L = [-96 + w2 * 4, -6 + w2 * 9];
      for (const [a, h] of [[1, R], [-1, L]]) {
        const fn = bez([a * 42 + 3, -24], [a * 68 + 3, -4], [a * 74, h[1] + 30], [h[0] - a * 8, h[1] + 5]);
        const sleeve = taper(fn, (u) => 12 + u * u * 13, 12);
        g.fillStyle = a > 0 ? '#2a60e0' : '#2048b8'; g.strokeStyle = '#04082e'; g.lineWidth = 6; g.stroke(sleeve); g.fill(sleeve);
        const c0 = fn(.86), c1 = fn(1), dx = c1[0] - c0[0], dy = c1[1] - c0[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m * 17, ny = dx / m * 17;
        g.beginPath(); g.moveTo(c1[0] + nx, c1[1] + ny); g.lineTo(c1[0] - nx, c1[1] - ny); g.strokeStyle = ink; g.lineWidth = 15; g.stroke(); g.strokeStyle = '#ffc830'; g.lineWidth = 9; g.stroke();
      }
      g.save(); g.translate(R[0] + 8, R[1]); g.rotate(.12 + w2 * .06); glow(g, '255,230,120', 0, -156, 50, .7 + Math.sin(t * 5) * .2); g.scale(.92, .92); put(g, trident); g.restore();
      for (const [a, h] of [[1, R], [-1, L]]) { g.fillStyle = '#5ce6c4'; g.strokeStyle = '#022c36'; g.lineWidth = 4; g.beginPath(); g.ellipse(h[0] + a * 4, h[1], 15, 14, 0, 0, TAU); g.fill(); g.stroke(); }
      const oy = L[1] - 36 + Math.sin(t * 3) * 5; glow(g, '120,230,255', L[0] - 8, oy, 56, .95); at(g, pearl, L[0] - 8, oy);
      put(g, pads);
      // đầu to, râu trắng một mảng
      g.save(); g.translate(2, -68); g.rotate(Math.sin(t * 1.7) * .05); g.scale(1.32, 1.32);
      put(g, head); blink(g, t, -15, -15, 11.5, '#5ce6c4'); blink(g, t, 15, -15, 11.5, '#5ce6c4');
      g.fillStyle = beardG; g.strokeStyle = '#143c5c'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-32, 4);
      g.bezierCurveTo(-52, 20, -56 + w * 5, 40, -52 + w2 * 9, 60 + w2 * 5); g.quadraticCurveTo(-36, 58, -28, 48);
      g.bezierCurveTo(-28, 68, -16 + w2 * 6, 82, 0 + w3 * 9, 92); g.bezierCurveTo(14 + w2 * 6, 80, 26, 68, 27, 48);
      g.quadraticCurveTo(34, 58, 48 + w2 * 7, 58 + w3 * 5); g.bezierCurveTo(54, 40, 48, 20, 32, 4);
      g.quadraticCurveTo(16, 22, 0, 24); g.quadraticCurveTo(-16, 22, -32, 4); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = 'rgba(70,130,180,.55)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-14, 32); g.quadraticCurveTo(-18, 56, -5 + w3 * 6, 76); g.moveTo(14, 32); g.quadraticCurveTo(18, 52, 9 + w2 * 5, 70); g.stroke();
      g.fillStyle = '#a80c28'; g.strokeStyle = '#3a0008'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, 19); g.quadraticCurveTo(0, 36, 12, 19); g.quadraticCurveTo(0, 22, -12, 19); g.fill(); g.stroke();
      // ria mép và hai râu rồng vàng
      for (const a of [-1, 1]) {
        const s = taper(bez([a * 8, 9], [a * 46, -6 + w * 7 * a], [a * 58, 40 + w2 * 13], [a * 84, 14 + w3 * 20]), (u) => 5 * (1 - u) + 1.4, 14);
        g.strokeStyle = '#4a2400'; g.lineWidth = 3.4; g.stroke(s); g.fillStyle = '#ffd23a'; g.fill(s);
      }
      g.fillStyle = '#ffffff'; g.strokeStyle = '#143c5c'; g.lineWidth = 2.8; g.beginPath(); g.moveTo(0, 14);
      for (const a of [1, -1]) { if (a > 0) { g.bezierCurveTo(14, 7, 30, 12, 46, 30 + w2 * 3); g.bezierCurveTo(28, 26, 14, 28, 0, 19); } else { g.bezierCurveTo(-14, 28, -28, 26, -46, 30 + w2 * 3); g.bezierCurveTo(-30, 12, -14, 7, 0, 14); } }
      g.closePath(); g.fill(); g.stroke();
      g.restore();
      sparkle(g, t * .8, 4, 136, 120, 17, '#fff6c0', 0, -40);
      g.restore();
    };
  }

  /* ---------- cóc vàng ba chân ngồi trên đống tiền ---------- */
  function goldToad(k) {
    const e = 1.3 / k, edge = '#6a3600', gold = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#fff6a8', '#ffc41c', '#a45a00');
    const coinShape = (x, cx, cy, rx, ry) => { shape(x, E(cx, cy + ry * .5, rx, ry), '#a86400', edge, e * .8); shape(x, E(cx, cy, rx, ry), lin(x, cx - rx, cy - ry, cx + rx, cy + ry, '#fff8b8', '#ffc61a', '#c88000'), edge, e * .8); shape(x, P(`M${cx - rx * .24} ${cy - ry * .3} h${rx * .48} v${ry * .6} h${-rx * .48} Z`), '#8a5000'); };
    const pile = sprite(-112, 24, 112, 112, k, (x) => {
      for (const [a, b, r] of [[-74, 74, 24], [-38, 68, 25], [2, 66, 26], [42, 68, 25], [76, 74, 23], [-92, 90, 19], [-56, 88, 26], [-18, 86, 27], [22, 87, 27], [62, 89, 26], [92, 94, 17], [-74, 100, 20], [-36, 100, 24], [6, 101, 24], [44, 101, 23], [76, 102, 18]]) coinShape(x, a, b, r, r * .46);
    });
    const body = sprite(-108, -96, 116, 88, k, (x) => {
      // chân sau duy nhất chìa ra phía đuôi
      const hind = P('M-48 24 C-84 14 -106 38 -96 62 L-106 76 L-88 72 L-86 84 L-74 72 L-62 80 L-60 64 C-44 68 -28 56 -34 40 Z');
      vol(x, hind, gold(x, 18, 80), { d: 12, shade: 'rgba(130,60,0,.6)', edge, ew: e * 1.3, rim: 'rgba(255,255,210,.95)' });
      const B = P('M-78 30 C-86 -22 -46 -58 -6 -58 C4 -70 20 -66 26 -56 C40 -76 70 -72 74 -48 C92 -42 104 -26 102 -6 C100 20 84 34 76 46 C58 66 -52 72 -78 30 Z');
      vol(x, B, rad(x, 16, -36, 6, 140, '#fff8b0', '#ffc61a', '#b46400'), {
        d: 24, shade: 'rgba(120,50,0,.55)', rim: 'rgba(255,255,215,.95)', edge, ew: e * 1.5, deco: () => {
          fill(x, P('M106 0 C78 22 30 30 -4 26 C10 52 40 72 80 66 L110 40 Z'), lin(x, 0, 6, 0, 64, '#fffbd8', '#ffe070', '#e8a420'));
          for (const [a, b, r] of [[-58, -14, 9], [-38, -36, 7], [-66, 12, 7], [-34, -6, 8], [-10, -40, 6], [-46, 28, 6], [-14, 10, 5]]) { fill(x, E(a, b, r), rad(x, a - r * .3, b - r * .35, 0, r * 1.2, '#fff4a0', '#e09a10', '#9a5600')); }
        },
      });
      gloss(x, B, 0, -40, 40, 13, .8, -.25);
      // xâu tiền đỏ vắt trên lưng
      stroke(x, P('M-52 -38 C-30 -10 -34 20 -54 40'), '#c8101c', 7); for (const [a, b] of [[-45, -26], [-35, -6], [-37, 14], [-47, 30]]) coinShape(x, a, b, 10, 10);
      shape(x, E(-14, -26, 10, 9), rad(x, -17, -29, 0, 14, '#ffd0dc', '#ff1844', '#700018'), '#ffe27a', e * 1.6); fill(x, E(-17, -29, 3), '#fff');
      // hai chân trước
      for (const [ox, d] of [[4, 0], [66, 1]]) {
        const leg = P(`M${ox - 14} 24 C${ox - 26} 46 ${ox - 18} 62 ${ox - 6} 66 L${ox - 20} 78 L${ox - 4} 76 L${ox} 88 L${ox + 10} 76 L${ox + 24} 82 L${ox + 20} 68 C${ox + 30} 58 ${ox + 22} 36 ${ox + 14} 26 Z`);
        vol(x, leg, gold(x, 20, 86), { d: 10, shade: 'rgba(130,60,0,.6)', edge, ew: e * 1.3, rim: 'rgba(255,255,210,.95)' });
      }
      // mắt lồi
      for (const [cx, cy, r] of [[14, -52, 18], [54, -54, 22]]) { shape(x, E(cx, cy, r + 6, r + 5), gold(x, cy - r, cy + r), edge, e * 1.3); eye(x, cx + 2, cy, r - 2, '#e02a10', '#ffb040'); stroke(x, P(`M${cx - r - 2} ${cy - r * .7} Q${cx} ${cy - r - 9} ${cx + r + 2} ${cy - r * .7}`), edge, e * 1.6); }
      fill(x, E(90, -30, 2.6, 2), edge); fill(x, E(80, -34, 2.6, 2), edge);
      fill(x, E(28, -2, 14, 9), 'rgba(255,70,50,.4)');
    });
    const mouth = sprite(-6, -14, 92, 36, k, (x) => {
      const M = P('M4 -2 C30 10 62 4 84 -12 C82 14 62 32 40 32 C22 32 8 18 4 -2 Z'); shape(x, M, '#7a1020', edge, e * 1.4);
      x.save(); x.clip(M); fill(x, E(44, 30, 22, 10), '#ff6a7a'); x.restore();
      stroke(x, P('M2 -3 C30 10 62 4 86 -13'), '#a45a00', e * 2.6);
    });
    const coin = sprite(-20, -20, 20, 22, k, (x) => coinShape(x, 0, 0, 17, 17));
    const throat = sprite(-34, -22, 34, 22, k, (x) => { const p = E(0, 0, 30, 18); fill(x, p, rad(x, -6, -6, 0, 34, 'rgba(255,252,210,.95)', 'rgba(255,214,90,.9)', 'rgba(232,160,30,0)')); gloss(x, p, -8, -7, 12, 6, .8); });
    return (g, t) => {
      const b = Math.sin(t * 2.6);
      glow(g, '255,205,50', 0, 10, 160, .42 + Math.sin(t * 3) * .1);
      put(g, pile);
      g.save(); g.translate(0, 70); g.scale(1 - b * .012, 1 + b * .022); g.translate(0, -70);
      put(g, body); at(g, mouth, 18, -16);
      at(g, coin, 66, 6 + b * 2, Math.sin(t * 2) * .2, .35 + Math.abs(Math.cos(t * 2.2)) * .65, 1);
      at(g, throat, 36, 26, 0, 1 + Math.max(0, b) * .14, 1 + Math.max(0, b) * .2);
      blink(g, t, 16, -52, 16, '#ffc41c'); blink(g, t, 56, -54, 20, '#ffc41c');
      g.restore();
      for (let i = 0; i < 3; i++) { const p = (t * .55 + i / 3) % 1; if (p < .8) { const q = p / .8; at(g, coin, -60 + i * 66 + (i - 1) * q * 30, 68 - Math.sin(q * PI) * (80 + i * 8), q * 6, .5 * Math.abs(Math.cos(q * 9)) + .12, .6); } }
      sparkle(g, t, 6, 105, 80, 17, '#fffbe0', 0, 10);
    };
  }

  /* ---------- Tướng Tôm: giáp tuồng, cờ lệnh sau lưng ---------- */
  function lobsterGeneral(k) {
    const e = 1.3 / k, edge = '#5a0a00';
    const red = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#ff8a3a', '#e8301a', '#8a0c0c');
    const gold = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#fff6a8', '#ffc21a', '#9a5400');
    const tail = sprite(-112, 6, 32, 122, k, (x) => {
      const fan = [[-66, 92, 2.75], [-66, 92, 3.35], [-66, 92, 3.95]];
      for (const [a, b, ang] of fan) { x.save(); x.translate(a, b); x.rotate(ang); const f = P('M0 -8 C16 -18 34 -18 42 -6 C46 4 40 14 30 14 C18 14 8 10 0 8 Z'); vol(x, f, lin(x, 0, 0, 44, 0, '#e8301a', '#ff7a20', '#ffd060'), { d: 8, edge, ew: e, rim: 'rgba(255,230,170,.9)' }); x.restore(); }
      for (let i = 4; i >= 0; i--) {
        const [cx, cy, rx, ry, a] = [[4, 36, 27, 19, .15], [-4, 56, 25, 17, .45], [-18, 74, 23, 16, .75], [-36, 88, 20, 14, 1.15], [-54, 94, 17, 12, 1.5]][i];
        const seg = E(cx, cy, rx, ry, a); vol(x, seg, red(x, cy - ry, cy + ry), { d: 9, edge, ew: e * 1.2, rim: 'rgba(255,215,160,.9)' }); stroke(x, P(`M${cx - rx * .6} ${cy - 2} Q${cx} ${cy + ry * .9} ${cx + rx * .6} ${cy - 2}`), '#ffc21a', e * 1.3);
      }
    });
    const armor = sprite(-52, -40, 58, 58, k, (x) => {
      const B = P('M-30 -30 C-12 -38 18 -38 36 -30 C42 -10 34 6 30 22 L32 34 C16 42 -16 42 -28 34 L-26 22 C-32 6 -38 -10 -30 -30 Z');
      vol(x, B, red(x, -36, 40), { d: 12, edge, ew: e * 1.3, rim: 'rgba(255,215,160,.9)', deco: () => scales(x, null, -36, 44, -30, 26, 13, 'rgba(120,60,0,.75)', 'rgba(255,225,90,.95)') });
      // hộ tâm kính + đai
      shape(x, E(3, -10, 14, 14), gold(x, -24, 4), edge, e * 1.2); shape(x, E(3, -10, 8, 8), rad(x, 0, -13, 0, 12, '#f0ffff', '#40c8e8', '#08507a'), '#8a5400', e);
      shape(x, P('M-28 20 C-10 28 14 28 32 20 L32 31 C14 40 -12 40 -28 31 Z'), gold(x, 20, 38), '#6a3a00', e * 1.1);
      shape(x, E(3, 29, 9, 8), rad(x, 0, 26, 0, 12, '#d8fff0', '#10b888', '#045038'), '#ffe27a', e * 1.5);
      // giáp vai
      for (const a of [-1, 1]) { const cx = a * 30 + 3, pad = P(`M${cx - a * 16} -34 C${cx + a * 6} -40 ${cx + a * 20} -34 ${cx + a * 24} -18 C${cx + a * 20} -6 ${cx + a * 8} -8 ${cx} -14 C${cx - a * 8} -18 ${cx - a * 14} -26 ${cx - a * 16} -34 Z`); vol(x, pad, gold(x, -40, -8), { d: 8, shade: 'rgba(130,60,0,.6)', edge: '#6a3a00', ew: e * 1.2, rim: 'rgba(255,255,215,.95)' }); shape(x, E(cx + a * 8, -23, 4.5, 4.5), '#e8201a', '#6a3a00', e * .8); }
    });
    const flaps = sprite(-44, 26, 50, 72, k, (x) => {
      for (const [d, c0, c1] of [['M-26 30 L-8 34 L-14 64 L-30 56 Z', '#2a9ae0', '#0c4a90'], ['M14 34 L32 30 L38 56 L22 66 Z', '#2a9ae0', '#0c4a90'], ['M-10 33 L16 33 L20 66 L3 72 L-14 66 Z', '#ff3a2a', '#98060c']]) shape(x, P(d), lin(x, 0, 30, 0, 72, c0, c1), '#ffc21a', 5);
      stroke(x, P('M3 40 v22 M-4 47 h14 M-4 56 h14'), '#ffd23a', e * 1.4);
    });
    const head = sprite(-52, -94, 58, 26, k, (x) => {
      const H = P('M-28 -16 C-30 -48 -14 -60 6 -60 C28 -60 40 -44 38 -16 C36 2 22 14 6 14 C-12 14 -27 2 -28 -16 Z');
      vol(x, H, red(x, -60, 14), { d: 11, edge, ew: e * 1.3, rim: 'rgba(255,220,170,.9)' });
      // mặt vẽ tuồng
      for (const [a, s] of [[-7, -1], [19, 1]]) { shape(x, P(`M${a - 12} -28 C${a - 8} -44 ${a + 10} -44 ${a + 13} -30 C${a + 10} -16 ${a - 8} -14 ${a - 12} -28 Z`), '#ffffff', '#1a0808', e * 1.1); eye(x, a + 1, -27, 8, '#3a1a00', '#a86a20'); shape(x, P(`M${a - s * 12} -37 C${a - s * 2} -46 ${a + s * 8} -46 ${a + s * 17} -55 C${a + s * 14} -42 ${a + s * 6} -38 ${a - s * 9} -34 Z`), '#14080a'); }
      fill(x, P('M2 -46 L6 -58 L10 -46 L6 -38 Z'), '#ffd23a'); shape(x, P('M1 -20 C4 -12 9 -12 12 -20 L9 -6 L4 -6 Z'), '#ff5a3a', edge, e * .8);
      // râu tuồng đen ba chòm
      const beard = P('M-22 -4 C-10 4 -2 -2 6 -3 C14 -2 22 4 32 -4 C36 10 34 18 30 24 C28 14 24 12 20 12 C22 18 18 24 12 24 C10 16 8 14 6 14 C4 14 2 16 0 24 C-6 24 -10 18 -8 12 C-12 12 -16 14 -18 22 C-24 16 -26 8 -22 -4 Z');
      vol(x, beard, lin(x, 0, -4, 0, 24, '#4a3440', '#14080c'), { d: 6, edge: '#000', ew: e, rim: 'rgba(200,170,200,.6)' });
      shape(x, P('M-3 2 Q6 8 15 2 Q6 5 -3 2 Z'), '#ff6a7a', '#3a0408', e * .8);
      // mũ trụ vàng, ngù đỏ
      const hat = P('M-34 -44 C-32 -52 -26 -54 -22 -56 C-22 -74 -10 -78 -2 -78 L6 -90 L14 -78 C24 -78 36 -72 34 -56 C38 -54 44 -52 46 -44 C32 -52 20 -55 6 -55 C-10 -55 -22 -52 -34 -44 Z');
      vol(x, hat, gold(x, -90, -46), { d: 9, shade: 'rgba(130,60,0,.6)', edge: '#6a3a00', ew: e * 1.3, rim: 'rgba(255,255,215,.95)' });
      shape(x, E(6, -68, 7, 8), rad(x, 4, -71, 0, 11, '#ffd0dc', '#ff1844', '#700018'), '#6a3a00', e);
      for (const [a, b, r] of [[-28, -56, 8], [40, -56, 8], [6, -90, 7]]) { fill(x, E(a, b, r), rad(x, a - r * .3, b - r * .3, 0, r * 1.3, '#ff9a8a', '#e8101c', '#80000c')); stroke(x, E(a, b, r), edge, e * .8); }
    });
    const claw = sprite(-24, -36, 62, 34, k, (x) => {
      const c = P('M-18 -10 C-6 -30 30 -34 52 -18 C38 -18 24 -12 18 -4 C28 0 42 2 50 8 C36 28 2 30 -16 14 C-22 6 -22 -2 -18 -10 Z');
      vol(x, c, red(x, -32, 28), { d: 11, edge, ew: e * 1.3, rim: 'rgba(255,220,170,.9)' }); gloss(x, c, 2, -18, 18, 7, .8, -.15);
      fill(x, P('M24 -13 l5 6 l3 -9 Z M26 2 l4 -6 l5 7 Z'), '#fff2d8');
    });
    const spear = sprite(-18, -150, 18, 96, k, (x) => {
      shape(x, P('M-4 -108 L4 -108 L4 92 L-4 92 Z'), lin(x, -4, 0, 4, 0, '#6a3a10', '#d8a050', '#5a2a08'), '#2a1000', e);
      const tip = P('M0 -148 C10 -132 14 -122 8 -112 L3 -108 L-3 -108 L-8 -112 C-14 -122 -10 -132 0 -148 Z'); vol(x, tip, lin(x, -10, 0, 10, 0, '#8aa0b8', '#ffffff', '#6a7c94'), { d: 5, edge: '#2a3448', ew: e, shade: 'rgba(30,40,70,.5)' });
      shape(x, P('M-8 -110 h16 v8 h-16 Z'), gold(x, -110, -102), '#6a3a00', e);
    });
    const FLAGS = [[-2.62, 108, '#1c8ae0'], [-2.14, 118, '#ffc21a'], [-1.07, 116, '#20b060'], [-.62, 108, '#e8201a']];
    return (g, t) => {
      const w = Math.sin(t * 2.4), bob = Math.sin(t * 2) * 5;
      glow(g, '255,120,50', 0, -10, 150, .3);
      g.save(); g.translate(0, 8 + bob);
      // cờ lệnh sau lưng
      for (let i = 0; i < 4; i++) {
        const [a, len, col] = FLAGS[i], x1 = Math.cos(a) * len, y1 = -10 + Math.sin(a) * len, side = x1 < 0 ? -1 : 1, f = Math.sin(t * 6 + i * 1.7) * 7;
        g.strokeStyle = '#6a3a00'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -10); g.lineTo(x1, y1); g.stroke();
        g.fillStyle = col; g.strokeStyle = '#ffe070'; g.lineWidth = 4; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(x1 + side * 24, y1 + 4 + f, x1 + side * 48, y1 + 22 + f * 1.4); g.quadraticCurveTo(x1 + side * 14, y1 + 30 - f, x1 - side * 12, y1 + 44); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(x1, y1, 5.5, 0, TAU); g.fill();
      }
      // đuôi và chân
      g.save(); g.translate(2, 30); g.rotate(w * .07); g.translate(-2, -30); put(g, tail); g.restore();
      g.lineCap = g.lineJoin = 'round';
      for (const [lw, c] of [[9, edge], [5, '#ff5a24']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); for (let i = 0; i < 3; i++) { const q = Math.sin(t * 7 + i * 1.8) * 6; g.moveTo(16, 34 + i * 13); g.quadraticCurveTo(46 - i * 4, 38 + i * 15 + q * .4, 42 - i * 7 + q, 62 + i * 15); } g.stroke(); }
      // tay trái giơ càng
      const up = Math.sin(t * 3) * 6;
      g.lineWidth = 17; g.strokeStyle = edge; g.beginPath(); g.moveTo(-30, -20); g.quadraticCurveTo(-62, -8, -68, -38 + up); g.stroke(); g.lineWidth = 11.5; g.strokeStyle = '#e8401c'; g.stroke();
      at(g, claw, -72, -48 + up, -1.9 + Math.max(0, Math.sin(t * 5)) * .1, .95);
      put(g, armor); put(g, flaps);
      // râu dài như lông trĩ
      for (const a of [-1, 1]) {
        const fn = bez([6 + a * 8, -58], [6 + a * 30, -122 + w * 8], [6 + a * 78, -132 + Math.sin(t * 2.4 - 1) * 14], [6 + a * 108, -86 + Math.sin(t * 2.4 - 2) * 22]);
        g.strokeStyle = edge; g.lineWidth = 8; g.beginPath(); for (let i = 0; i <= 14; i++) { const q = fn(i / 14); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } g.stroke(); g.strokeStyle = '#ff6a2a'; g.lineWidth = 4.6; g.stroke(); g.strokeStyle = '#ffe070'; g.setLineDash([6, 12]); g.stroke(); g.setLineDash([]);
      }
      put(g, head); blink(g, t, -6, -27, 8, '#ffffff'); blink(g, t, 20, -27, 8, '#ffffff');
      // tay phải cầm thương
      const sx = 62 + w * 3, sy = -2 + Math.sin(t * 2.4 + 1) * 4;
      g.save(); g.translate(sx, sy); g.rotate(.2 + Math.sin(t * 2.4) * .07); put(g, spear);
      g.strokeStyle = '#e8101c'; g.lineWidth = 3.4; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(i, -102); g.quadraticCurveTo(i * 5 + w * 4, -88, i * 6 + Math.sin(t * 6 + i) * 4, -72 + Math.abs(i) * -2); } g.stroke(); g.restore();
      g.lineWidth = 17; g.strokeStyle = edge; g.beginPath(); g.moveTo(34, -18); g.quadraticCurveTo(52, 12, sx - 2, sy + 4); g.stroke(); g.lineWidth = 11.5; g.strokeStyle = '#e8401c'; g.stroke();
      at(g, claw, sx - 6, sy + 4, .12, .72);
      g.restore();
      sparkle(g, t, 3, 90, 80, 14, '#fff3b0', 0, -20);
    };
  }

  /* ---------- thuyền trưởng cướp biển cưỡi tàu ngầm thùng gỗ ---------- */
  function pirateCaptain(k) {
    const e = 1.3 / k, edge = '#2e1404';
    const gold = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#fff6a8', '#ffc21a', '#9a5400');
    const brass = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#ffe8a0', '#d89428', '#6a3a08');
    const barrel = sprite(-124, -12, 140, 104, k, (x) => {
      shape(x, P('M-72 72 L-96 98 L-50 86 Z'), brass(x, 70, 98), edge, e * 1.2);
      shape(x, P('M-102 22 h-18 v36 h18 Z'), brass(x, 22, 58), edge, e * 1.2);
      const B = P('M-104 12 C-60 -10 50 -10 94 12 C108 28 108 54 94 70 C50 94 -60 94 -104 70 C-112 52 -112 30 -104 12 Z');
      vol(x, B, lin(x, 0, -6, 0, 88, '#e0a058', '#a85c24', '#4a2008'), {
        d: 22, shade: 'rgba(30,8,0,.6)', rim: 'rgba(255,220,160,.85)', edge, ew: e * 1.5, deco: () => {
          for (let i = 1; i < 6; i++) { const y = -6 + i * 15.5; stroke(x, P(`M-112 ${y} C-60 ${y + (i - 3) * 5} 50 ${y + (i - 3) * 5} 108 ${y}`), 'rgba(50,20,0,.55)', e * 1.4); }
          for (let i = 0; i < 16; i++) stroke(x, P(`M${-90 + (i * 47) % 170} ${8 + (i * 23) % 66} h14`), 'rgba(255,215,150,.35)', e);
          for (const a of [-74, -16, 62]) { shape(x, P(`M${a - 7} -12 q7 52 0 110 h14 q7 -58 0 -110 Z`), lin(x, a - 7, 0, a + 7, 0, '#3a4250', '#b8c4d4', '#2a303c'), '#10141c', e); for (const b of [10, 30, 52, 72]) fill(x, E(a + 2, b, 2.6), '#e8f0fa'); }
        },
      });
      gloss(x, B, 6, 8, 80, 9, .6);
      // mũi đồng và đèn pha
      const nose = P('M94 14 C122 22 136 34 136 42 C136 50 122 62 94 68 C104 50 104 32 94 14 Z'); vol(x, nose, brass(x, 14, 68), { d: 11, edge, ew: e * 1.3, rim: 'rgba(255,255,220,.9)' });
      shape(x, E(122, 41, 10, 11), rad(x, 119, 37, 0, 15, '#ffffff', '#ffe870', '#c87a00'), '#5a3000', e * 1.4);
      // cửa sổ tròn có cá con ngó ra
      shape(x, E(22, 42, 26, 26), brass(x, 16, 68), edge, e * 1.4); shape(x, E(22, 42, 18, 18), rad(x, 16, 34, 0, 28, '#d8fbff', '#3ab0d8', '#0a4a70'), edge, e);
      shape(x, P('M14 44 C20 34 34 36 36 44 C32 52 20 52 14 44 L8 50 L9 38 Z'), '#ffa030', '#7a3a00', e * .8); fill(x, E(30, 42, 2.4), '#1a0a00'); gloss(x, null, 14, 34, 9, 5, .9, -.7);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; fill(x, E(22 + Math.cos(a) * 22, 42 + Math.sin(a) * 22, 2.2), '#fff4c0'); }
    });
    const chest = sprite(-112, -66, -22, 16, k, (x) => {
      const lid = P('M-102 -30 C-106 -68 -52 -72 -46 -44 L-52 -32 Z'); vol(x, lid, lin(x, 0, -66, 0, -30, '#b86a2c', '#5a2a0c'), { d: 8, edge, ew: e * 1.3 }); stroke(x, P('M-92 -32 C-94 -58 -62 -62 -56 -36'), '#ffc830', 5);
      for (let i = 0; i < 22; i++) { const u = (i * .618) % 1, v = (i * .379) % 1, a = -90 + u * 52, b = -20 - Math.sin(u * PI) * 18 * v; shape(x, E(a, b, 7.5, 5), rad(x, a - 2, b - 2, 0, 9, '#fff8b0', '#ffc010', '#a86000'), '#7a4600', e * .7); }
      shape(x, P('M-78 -36 l8 -10 l9 10 l-9 9 Z'), rad(x, -72, -40, 0, 12, '#d8f8ff', '#1890ff', '#062a80'), '#04205a', e * .8); fill(x, E(-54, -30, 6, 6), '#ff2a50');
      const box = P('M-102 -22 L-34 -22 L-37 10 L-99 10 Z'); vol(x, box, lin(x, 0, -22, 0, 10, '#b86a2c', '#5a2a0c'), { d: 8, edge, ew: e * 1.3 });
      for (const a of [-90, -48]) stroke(x, P(`M${a} -21 L${a} 9`), '#ffc830', 6); stroke(x, P('M-102 -21 H-35'), '#ffd850', 5); shape(x, P('M-76 -18 h13 v14 h-13 Z'), '#ffcc30', '#7a4600', e);
    });
    const hatchBack = sprite(-22, -16, 66, 20, k, (x) => shape(x, E(22, 2, 40, 13), '#2a1404', edge, e));
    const hatchFront = sprite(-28, -4, 72, 30, k, (x) => {
      const rim = P('M-20 2 C-18 14 62 14 64 2 C70 12 66 20 60 22 C40 28 4 28 -16 22 C-22 20 -26 12 -20 2 Z');
      vol(x, rim, brass(x, 2, 26), { d: 7, edge, ew: e * 1.3, rim: 'rgba(255,255,220,.9)' }); for (let i = 0; i < 6; i++) fill(x, E(-9 + i * 12.5, 18.5 + Math.sin(i / 5 * PI) * 2, 2.4), '#fff4c0');
    });
    const coat = sprite(-22, -46, 66, 12, k, (x) => {
      const C = P('M-10 10 C-12 -22 0 -40 22 -40 C44 -40 56 -22 54 10 Z'); vol(x, C, lin(x, -10, 0, 54, 0, '#101c58', '#2a44a8', '#4a70d0'), { d: 10, edge: '#04082e', ew: e * 1.3, rim: 'rgba(170,200,255,.85)' });
      shape(x, P('M12 -40 L22 -16 L32 -40 Z'), '#ffffff', '#8a98b8', e * .8); stroke(x, P('M10 -38 L20 -10 L20 10 M34 -38 L24 -10'), '#ffc21a', 4);
      for (const b of [-6, 4]) for (const a of [11, 33]) shape(x, E(a, b, 3.4), gold(x, b - 3, b + 3), '#6a3a00', e * .7);
    });
    const head = sprite(-46, -84, 56, 36, k, (x) => {
      const face = P('M-24 -14 C-26 -40 30 -42 29 -14 C30 4 18 16 3 16 C-12 16 -24 4 -24 -14 Z');
      vol(x, face, rad(x, 6, -18, 3, 40, '#ffe4c8', '#ffbc90', '#e08460'), { d: 8, shade: 'rgba(170,50,30,.4)', rim: 'rgba(255,255,240,.6)', edge: '#9a4a30', ew: e });
      shape(x, E(-24, -10, 6, 9), '#ffbc90', '#9a4a30', e * .8); stroke(x, E(-25, 2, 6, 6), '#ffc21a', 3);
      // râu quai nón màu gừng, xoăn tròn
      const beard = P('M-24 -8 C-34 2 -34 14 -24 16 C-28 26 -16 34 -8 28 C-6 38 10 40 14 30 C22 36 34 28 30 18 C40 14 38 0 30 -8 C24 2 16 2 10 -2 C4 -4 -2 -4 -8 -2 C-14 2 -20 0 -24 -8 Z');
      vol(x, beard, lin(x, 0, -8, 0, 36, '#ffa030', '#e0601a', '#98300a'), { d: 9, edge: '#5a1c00', ew: e * 1.1, rim: 'rgba(255,230,160,.85)' });
      for (const d of ['M-22 10 q8 -4 9 6', 'M-10 20 q8 -2 8 8', 'M6 22 q8 -4 10 6', 'M22 10 q8 0 6 9']) stroke(x, P(d), 'rgba(255,220,140,.75)', e * 1.2);
      const mouth = P('M-6 3 C2 6 10 6 18 2 C16 16 -2 17 -6 3 Z'); shape(x, mouth, '#7a0c18', '#3a0408', e * .9); x.save(); x.clip(mouth); fill(x, E(7, 15, 8, 5), '#ff6a78'); fill(x, P('M-8 1 H20 V7 Q6 10 -8 7 Z'), '#fff'); x.restore();
      for (const a of [-1, 1]) shape(x, P(`M6 -2 C${6 + a * 8} -10 ${6 + a * 20} -6 ${6 + a * 26} 4 C${6 + a * 18} 2 ${6 + a * 8} 6 6 2 Z`), lin(x, 0, -10, 0, 6, '#ffb040', '#d85010'), '#5a1c00', e * .9);
      fill(x, E(6, -10, 8, 7), rad(x, 4, -12, 0, 11, '#ffb8a0', '#f06858')); gloss(x, null, 3, -13, 4, 2.6, .85);
      fill(x, E(-12, -7, 7, 4.5), 'rgba(255,80,80,.45)'); fill(x, E(24, -8, 5.5, 4.5), 'rgba(255,80,80,.45)');
      eye(x, 18, -22, 8.5, '#1a7a50', '#90f0c0'); stroke(x, P('M8 -33 Q18 -39 28 -31'), '#98300a', e * 2);
      stroke(x, P('M-24 -30 L29 -14'), '#14080a', e * 2); shape(x, P('M-15 -28 C-10 -32 1 -30 2 -24 C3 -16 -5 -12 -10 -15 C-15 -18 -17 -24 -15 -28 Z'), '#1a1018', '#000', e); fill(x, E(-9, -26, 3, 2), 'rgba(255,255,255,.35)');
      // mũ hai góc màu ngọc, huy hiệu cá vàng
      const hat = P('M-42 -34 C-36 -42 -28 -44 -24 -46 C-24 -68 -10 -76 4 -76 C20 -76 32 -68 32 -46 C36 -44 46 -42 52 -34 C36 -40 22 -40 4 -40 C-14 -40 -28 -40 -42 -34 Z');
      vol(x, hat, lin(x, 0, -76, 0, -36, '#2ad0c0', '#0c7a80', '#043c4c'), { d: 9, edge: '#022430', ew: e * 1.3, rim: 'rgba(190,255,245,.85)', shade: 'rgba(0,20,40,.55)' });
      stroke(x, P('M-40 -35 C-26 -41 -12 -42 4 -42 C20 -42 36 -41 50 -35'), '#ffc21a', 4.5);
      shape(x, P('M-6 -57 C0 -66 14 -65 18 -57 C14 -49 0 -48 -6 -57 L-13 -50 L-12 -64 Z'), gold(x, -66, -48), '#6a3a00', e); fill(x, E(12, -59, 2), '#3a1c00');
    });
    const plume = sprite(-58, -26, 8, 16, k, (x) => { const f = P('M4 8 C-10 -16 -36 -28 -56 -16 C-46 -16 -44 -10 -44 -8 C-52 -8 -54 -2 -54 2 C-40 -4 -36 4 -34 8 C-24 2 -12 6 4 14 Z'); vol(x, f, lin(x, -56, 0, 4, 0, '#ffd23a', '#ff3a2a', '#a80418'), { d: 6, edge: '#5a0008', ew: e }); stroke(x, P('M2 10 C-14 -6 -32 -14 -50 -12'), 'rgba(255,240,200,.7)', e); });
    const glass = sprite(-4, -14, 62, 14, k, (x) => {
      for (const [a, w, h] of [[0, 22, 7], [20, 20, 9], [38, 18, 11]]) { const p = P(`M${a} ${-h} h${w} v${h * 2} h${-w} Z`); shape(x, p, brass(x, -h, h), edge, e * 1.1); stroke(x, P(`M${a + 2} ${-h * .5} h${w - 4}`), 'rgba(255,255,220,.8)', e); }
      shape(x, E(56, 0, 4, 11), rad(x, 55, -4, 0, 12, '#ffffff', '#60d0ff', '#0a4a90'), edge, e);
    });
    const prop = sprite(-10, -36, 10, 36, k, (x) => { for (const a of [-1, 1]) shape(x, P(`M0 0 C-12 ${a * 8} -10 ${a * 32} 2 ${a * 34} C12 ${a * 30} 8 ${a * 10} 0 0 Z`), brass(x, -34, 34), edge, e * 1.2); });
    return (g, t) => {
      const w = Math.sin(t * 2.2), bob = Math.sin(t * 1.8) * 6;
      glow(g, '255,190,60', 0, 0, 155, .34);
      g.save(); g.translate(0, 34 + bob); g.rotate(Math.sin(t * 1.3) * .045); g.lineCap = g.lineJoin = 'round';
      // bong bóng đuôi tàu
      g.strokeStyle = 'rgba(225,250,255,.85)'; g.lineWidth = 2; g.fillStyle = 'rgba(200,240,255,.25)';
      for (let i = 0; i < 6; i++) { const p = (t * .9 + i / 6) % 1; g.beginPath(); g.arc(-130 - p * 56, 40 + Math.sin(i * 2.4 + t * 3) * 10 - p * 30, 3 + p * 9, 0, TAU); g.fill(); g.stroke(); }
      // cột cờ
      g.strokeStyle = edge; g.lineWidth = 7; g.beginPath(); g.moveTo(-18, 6); g.lineTo(-26, -112); g.stroke(); g.strokeStyle = '#c88a40'; g.lineWidth = 3.6; g.stroke();
      g.fillStyle = '#e8202c'; g.strokeStyle = '#6a0008'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-26, -112);
      g.bezierCurveTo(-46, -118 + Math.sin(t * 5) * 8, -60, -100 + Math.sin(t * 5 - 1.5) * 9, -84, -108 + Math.sin(t * 5 - 3) * 10); g.lineTo(-74, -92 + Math.sin(t * 5 - 3) * 10); g.lineTo(-86, -76 + Math.sin(t * 5 - 3) * 10);
      g.bezierCurveTo(-60, -70 + Math.sin(t * 5 - 1.5) * 9, -44, -86 + Math.sin(t * 5) * 8, -24, -80); g.closePath(); g.fill(); g.stroke();
      const fy = -95 + Math.sin(t * 5 - 1.5) * 7; g.fillStyle = '#ffd23a'; g.beginPath(); g.ellipse(-50, fy, 11, 6.5, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-58, fy); g.lineTo(-68, fy - 7); g.lineTo(-68, fy + 7); g.closePath(); g.fill();
      at(g, prop, -124, 40, 0, 1, Math.cos(t * 16) * .9);
      put(g, hatchBack);
      // thuyền trưởng
      g.save(); g.translate(22, 6 + Math.sin(t * 3.6) * 2.5); g.scale(1.3, 1.3); g.translate(-22, -6);
      put(g, coat);
      // tay vẫy
      const hx = -34 + w * 8, hy = -46 + Math.cos(t * 4.4) * 7;
      g.strokeStyle = '#04082e'; g.lineWidth = 17; g.beginPath(); g.moveTo(2, -24); g.quadraticCurveTo(-28, -14, hx, hy); g.stroke(); g.strokeStyle = '#2a44a8'; g.lineWidth = 12; g.stroke();
      g.fillStyle = '#ffbc90'; g.strokeStyle = '#9a4a30'; g.lineWidth = 2; g.beginPath(); g.arc(hx - 1, hy - 7, 9.5, 0, TAU); g.fill(); g.stroke();
      g.save(); g.translate(22, -46); g.rotate(Math.sin(t * 1.9) * .08); at(g, plume, -22, -52, w * .14); put(g, head); blink(g, t, 18, -22, 8.5, '#ffbc90'); g.restore();
      // tay cầm ống nhòm
      const gy = -18 + Math.sin(t * 2.2 + 1) * 4;
      at(g, glass, 62, gy, -.12 + Math.sin(t * 1.6) * .1);
      g.strokeStyle = '#04082e'; g.lineWidth = 17; g.beginPath(); g.moveTo(42, -22); g.quadraticCurveTo(56, 2, 70, gy); g.stroke(); g.strokeStyle = '#2a44a8'; g.lineWidth = 12; g.stroke();
      g.fillStyle = '#ffbc90'; g.strokeStyle = '#9a4a30'; g.lineWidth = 2; g.beginPath(); g.arc(72, gy, 9.5, 0, TAU); g.fill(); g.stroke();
      g.restore();
      put(g, hatchFront); put(g, barrel); put(g, chest);
      sparkle(g, t * 1.3, 4, 36, 20, 13, '#fffbe0', -68, -34);
      g.restore();
    };
  }

  MAKE.cuakhoan = (k) => { // cua đồng đội mũi khoan vàng
    const crab = MAKE.cua(k), e = 1.3 / k;
    return (x, t) => {
      crab(x, t);
      shape(x, P('M-48 -56 L48 -56 L40 -38 L-40 -38 Z'), lin(x, -48, 0, 48, 0, '#56657a', '#e8f0ff', '#56657a'), '#1a2030', e);
      const cone = P('M-40 -56 L0 -182 L40 -56 Z');
      shape(x, cone, lin(x, -40, 0, 40, 0, [0, '#8a5200'], [.38, '#fff4a0'], [.65, '#ffc21a'], [1, '#9a5a00']), '#4a2400', e * 1.4);
      x.save(); x.clip(cone); x.strokeStyle = 'rgba(120,66,0,.85)'; x.lineWidth = 9;
      for (let y = -190 + (t * 70) % 26; y < -46; y += 26) { x.beginPath(); x.moveTo(-46, y + 16); x.lineTo(46, y - 16); x.stroke(); }
      x.restore();
    };
  };

  const rigs = new Map();
  function draw(ctx, id, r, t) {
    const key = id + '|' + r; let f = rigs.get(key);
    if (!f) { f = (MAKE[id] || MAKE.long)(r / 100); rigs.set(key, f); }
    ctx.save(); ctx.scale(r / 100, r / 100); ctx.lineCap = ctx.lineJoin = 'round'; f(ctx, t); ctx.restore();
  }

  /* ---------- súng ---------- */
  const ACC = ['#bfefff', '#8dff9a', '#ffe27a', '#ffb04a', '#ff7a5a', '#ff6ad0'], guns = new Map();
  function makeGun(L, mine) {
    const dull = (x) => { if (mine) return; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(92,108,132,.5)'; x.fillRect(0, 0, 999, 999); x.restore(); };
    const PAL = [['#5a2c08', '#f0b070', '#8a4a14'], ['#6a4600', '#ffe48a', '#a87808'], ['#0c2c6a', '#7ac8ff', '#1a4a9a'], ['#8a0810', '#ff7a50', '#b01818'], ['#5a0a6a', '#e880ff', '#7a18a0'], ['#8a5000', '#fff6a0', '#d89000']][L];
    const metal = (x, x0, x1) => lin(x, x0, 0, x1, 0, [0, PAL[0]], [.32, PAL[1]], [.45, '#ffffff'], [.6, PAL[1]], [1, PAL[2]]);
    const gold = (x, x0, x1) => lin(x, x0, 0, x1, 0, [0, '#8a5200'], [.35, '#fff4a0'], [.65, '#ffc21a'], [1, '#9a5a00']);
    const gem = (x, cx, cy, r) => { fill(x, E(cx, cy, r + 1.4), '#4a2400'); fill(x, E(cx, cy, r), rad(x, cx - r * .3, cy - r * .35, 0, r * 1.5, '#ffffff', ACC[L], PAL[2])); };
    const barrel = sprite(-31, -64, 31, 8, 1.5, (x) => {
      const tube = (cx, w0, w1, len) => { const p = P(`M${cx - w0 / 2} 4 L${cx - w1 / 2} ${-len} L${cx + w1 / 2} ${-len} L${cx + w0 / 2} 4 Z`); shape(x, p, metal(x, cx - w0 / 2, cx + w0 / 2), '#2a1204', 1.4); };
      const band = (cx, y, w, h, f) => shape(x, P(`M${cx - w / 2} ${y} Q${cx} ${y + 2.6} ${cx + w / 2} ${y} L${cx + w / 2} ${y + h} Q${cx} ${y + h + 2.6} ${cx - w / 2} ${y + h} Z`), f, '#3a1c00', 1);
      const lip = (cx, y, w) => { band(cx, y - 3, w, 6, gold(x, cx - w / 2, cx + w / 2)); shape(x, E(cx, y - 3, w / 2, 3.2), gold(x, cx - w / 2, cx + w / 2), '#3a1c00', 1); fill(x, E(cx, y - 3, w / 2 - 3, 1.9), '#1a0c06'); };
      if (L === 0) { tube(0, 17, 13, 45); lip(0, -45, 17); band(0, -30, 17, 4, gold(x, -9, 9)); }
      else if (L === 1) { tube(0, 20, 15, 45); band(0, -40, 18, 4, gold(x, -9, 9)); lip(0, -46, 21); band(0, -31, 21, 8, gold(x, -11, 11)); gem(x, 0, -26, 4); }
      else if (L === 2) {
        for (const a of [-1, 1]) shape(x, P(`M${a * 9} -40 L${a * 23} -28 L${a * 20} -12 L${a * 9} -16 Z`), gold(x, a * 9, a * 23), '#3a1c00', 1.2);
        tube(0, 22, 17, 46); band(0, -41, 20, 5, gold(x, -10, 10)); lip(0, -47, 24); band(0, -32, 23, 10, gold(x, -12, 12)); gem(x, 0, -26, 5);
      } else if (L === 3) {
        for (const a of [-1, 1]) { tube(a * 9, 14, 11, 45); lip(a * 9, -46, 15); band(a * 9, -40, 13, 4, gold(x, a * 9 - 7, a * 9 + 7)); }
        for (const a of [-1, 1]) shape(x, P(`M${a * 16} -34 L${a * 28} -24 L${a * 25} -8 L${a * 14} -12 Z`), metal(x, a * 14, a * 28), '#2a1204', 1.2);
        shape(x, P('M-19 -34 Q0 -28 19 -34 L17 -19 Q0 -13 -17 -19 Z'), gold(x, -19, 19), '#3a1c00', 1.2); gem(x, 0, -25, 5.5);
      } else if (L === 4) { // một nòng lớn loe miệng, hai cánh gọn, một viên ngọc
        for (const a of [-1, 1]) shape(x, P(`M${a * 10} -18 C${a * 20} -24 ${a * 26} -36 ${a * 28} -46 C${a * 30} -28 ${a * 24} -14 ${a * 11} -8 Z`), gold(x, a * 10, a * 28), '#3a1c00', 1.3);
        tube(0, 25, 19, 45); lip(0, -47, 30); band(0, -39, 22, 4, gold(x, -11, 11)); band(0, -31, 24, 10, gold(x, -12, 12)); gem(x, 0, -25, 6);
      } else { // nòng đầu rồng: cổ và đầu liền một khối, hàm há ngậm ngọc
        for (const a of [-1, 1]) shape(x, P(`M${a * 13} -36 C${a * 24} -34 ${a * 29} -26 ${a * 29} -15 C${a * 23} -23 ${a * 17} -23 ${a * 11} -22 Z`), '#ff5a2a', '#4a1400', 1.6);
        const H = P('M-12 6 L-11 -20 C-22 -25 -23 -40 -18 -49 L-22 -63 L-11 -57 C-10 -51 -8 -45 0 -44 C8 -45 10 -51 11 -57 L22 -63 L18 -49 C23 -40 22 -25 11 -20 L12 6 Z');
        shape(x, H, gold(x, -23, 23), '#4a2400', 2);
        stroke(x, P('M-10 -13 Q0 -8 10 -13 M-10 -5 Q0 0 10 -5'), '#a86000', 1.8);
        for (const a of [-1, 1]) { fill(x, E(a * 11, -36, 5.2), '#fff'); stroke(x, E(a * 11, -36, 5.2), '#4a2400', 1.2); fill(x, E(a * 10, -36.5, 2.7), '#c8001a'); stroke(x, P(`M${a * 4} -38 L${a * 18} -45`), '#8a1400', 3); fill(x, E(a * 3.5, -25, 1.8), '#4a2400'); }
      }
      stroke(x, P(`M${L === 3 ? -13 : -4} -8 L${L === 3 ? -12 : -3} -38`), 'rgba(255,255,255,.55)', 2);
      dull(x);
    });
    // bệ súng đứng yên, ụ tròn che gốc nòng
    const base = sprite(-32, -22, 32, 24, 1.5, (x) => {
      const R = [15, 16, 17, 18, 19, 20][L], W = [23, 24, 25, 27, 28, 29][L];
      const ped = P(`M${-W} 20 C${-W} 9 ${-R} 6 ${-R * .7} 4 L${R * .7} 4 C${R} 6 ${W} 9 ${W} 20 Z`);
      shape(x, ped, lin(x, -W, 0, W, 0, PAL[0], PAL[1], PAL[0]), '#2a1204', 1.5);
      shape(x, P(`M${-W - 1} 15.5 Q0 19 ${W + 1} 15.5 L${W} 20.5 Q0 23 ${-W} 20.5 Z`), gold(x, -W, W), '#3a1c00', 1.1);
      const n = L >= 4 ? 3 : 3 + L; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; fill(x, E(u * (W - 7), 13 + Math.abs(u) * -.5, 1.8), L >= 3 ? ACC[L] : '#fff1b0'); }
      const dome = E(0, 2, R);
      fill(x, dome, lin(x, -R, -R, R, R, PAL[1], PAL[2], PAL[0])); inner(x, dome, -3, -3, 'rgba(0,0,0,.6)', 5); stroke(x, dome, '#2a1204', 1.6);
      stroke(x, E(0, 2, R - 3), L ? '#ffd23f' : '#c88a40', 2.2);
      fill(x, E(0, 2, 8.5), rad(x, -3, -1, 0, 13, '#ffffff', PAL[1], PAL[0])); stroke(x, E(0, 2, 8.5), '#3a1c00', 1.4); gem(x, 0, 2, 3.8 + L * .35);
      gloss(x, dome, -5, -6, 9, 5, .75, -.6);
      dull(x);
    });
    return { barrel, base };
  }
  let flashS = null;
  function cannon(ctx, level, mine, kick, t, angle = 0) {
    const L = Math.max(0, Math.min(5, level | 0)), key = L + (mine ? 'm' : 'o'); let gun = guns.get(key); if (!gun) guns.set(key, gun = makeGun(L, mine));
    if (!flashS) flashS = sprite(-32, -32, 32, 32, 1.5, (x) => {
      fill(x, E(0, 0, 30), rad(x, 0, 0, 0, 30, 'rgba(255,250,200,.95)', 'rgba(255,170,40,0)'));
      const p = new Path2D(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 8 : i % 4 ? 20 : 31; p[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } p.closePath(); fill(x, p, 'rgba(255,240,150,.95)'); fill(x, E(0, 0, 9), '#fff');
    });
    const y = (kick || 0) * 7;
    ctx.save();
    if (mine && L >= 3) glow(ctx, ['', '', '', '255,150,50', '220,90,255', '255,200,50'][L], 0, -10, 34 + L * 2, .5 + Math.sin(t * 4) * .15);
    ctx.save(); ctx.rotate(angle || 0); ctx.translate(0, y); put(ctx, gun.barrel);
    if (mine) {
      if (L === 5) { const q = 4.2 + Math.sin(t * 6) * .8; glow(ctx, '255,110,210', 0, -51, 17, .95); ctx.fillStyle = '#ffd0f0'; ctx.beginPath(); ctx.arc(0, -51, q, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.4, -52.4, q * .45, 0, TAU); ctx.fill(); sparkle(ctx, t * 1.3, 2, 22, 22, 4, '#fff6b0', 0, -30); }
      else if (L >= 2) sparkle(ctx, t, 1, 9, 16, 2.5 + L * .5, '#ffffff', 0, -32);
    }
    ctx.restore();
    put(ctx, gun.base);
    if (kick > .02) { const z = .35 + Math.min(1, kick) * (.45 + L * .05); ctx.rotate(angle || 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= Math.min(1, kick * 1.5); for (const x of L === 3 ? [-9, 9] : [0]) at(ctx, flashS, x, -52 + y, t * 9 + x, L === 3 ? z * .75 : z); }
    ctx.restore();
  }

  /* ---------- thợ săn đứng cạnh súng ---------- */
  const folks = new Map(), SKIN = '#ffd2b0';
  function makeHunter(seat) {
    const [c0, c1, pant, hair] = [ // áo sáng, áo tối, quần, tóc
      ['#ff4a4a', '#b0061c', '#fff4e8', '#1c1018'], ['#c8884a', '#7a4618', '#3a2a50', '#20140c'], ['#4a9ae0', '#14508a', '#2a2a30', '#e8eef4'],
      ['#2ac8c0', '#0a6a80', '#0a4a68', '#5a2a10'], ['#a870e0', '#5a2a98', '#201828', '#241018'], ['#ffd23a', '#d88000', '#d8203a', '#140c10'],
    ][seat];
    const edge = '#3a140c';
    return sprite(-20, -53, 20, 4, 1.6, (x) => {
      const cl = lin(x, -10, -24, 10, -4, c0, c1);
      fill(x, E(0, 0, 14, 3), 'rgba(0,10,30,.35)');
      if (seat === 0 || seat === 4) shape(x, P('M-10 -36 C-14 -24 -13 -14 -11 -12 L11 -12 C13 -14 14 -24 10 -36 Z'), hair, edge, .8);
      if (seat === 3) for (const a of [-1, 1]) shape(x, P(`M${a * 2} -4 L${a * 13} -2 Q${a * 16} 2 ${a * 11} 2 L${a * 2} 1 Z`), '#ffc81a', '#8a5a00', 1);
      else for (const a of [-1, 1]) shape(x, E(a * 4.6, -1.6, 4.4, 2.6), seat === 2 ? '#6a4020' : '#2a1a20', edge, .8);
      for (const a of [-1, 1]) shape(x, P(`M${a * 1.4} -12 L${a * 8} -12 L${a * 7.2} -2 L${a * 2.2} -2 Z`), pant, edge, .9);
      // thân áo
      const body = seat === 0 ? P('M-7 -24 C-3 -26 3 -26 7 -24 L9 -13 L12 -4 C8 -3 4 -4 3 -6 L0 -13 L-3 -6 C-4 -4 -8 -3 -12 -4 L-9 -13 Z') : seat === 5 ? P('M-8 -24 C-3 -26 3 -26 8 -24 L12 -6 C4 -3 -4 -3 -12 -6 Z') : P('M-8 -24 C-3 -26 3 -26 8 -24 L10 -10 C4 -8 -4 -8 -10 -10 Z');
      vol(x, body, cl, { d: 4, edge, ew: .9, shade: 'rgba(40,0,20,.45)' });
      if (seat === 0) { for (const [a, b] of [[-3, -18], [4, -15], [-6, -8]]) { for (let i = 0; i < 5; i++) fill(x, E(a + Math.cos(i * 1.256) * 1.7, b + Math.sin(i * 1.256) * 1.7, 1.2), '#ffe27a'); fill(x, E(a, b, .9), '#fff'); } shape(x, P('M-3.5 -25 h7 v2.6 h-7 Z'), '#c8101c', '#ffe27a', .6); }
      else if (seat === 1) { stroke(x, P('M0 -24 L0 -10'), '#4a2808', .9); for (const b of [-21, -17, -13]) fill(x, E(1.6, b, .8), '#ffe8c0'); shape(x, P('M3 -18 h4 v4 h-4 Z'), '#a86a30', '#4a2808', .6); }
      else if (seat === 2) { shape(x, P('M-8 -24 C-3 -19 3 -19 8 -24 L5 -17 L0 -15 L-5 -17 Z'), '#e8e4d8', edge, .7); for (let i = -1; i < 2; i++) stroke(x, P(`M${i * 4} -22 l1 5`), '#2a2a30', 1.1); }
      else if (seat === 3) { stroke(x, P('M0 -24 L0 -10'), '#ffd23a', 1.4); shape(x, E(-4.5, -17, 2.6, 2.6), '#ffd23a', '#8a5a00', .7); stroke(x, P('M-9 -13 Q0 -10 9 -13'), '#06303c', 2); }
      else if (seat === 4) { stroke(x, P('M0 -23 L0 -10'), '#3a1470', .8); for (const b of [-19, -15]) fill(x, E(1.4, b, .8), '#fff'); for (let i = 0; i < 6; i++) fill(x, P(`M${-8 + i * 2.7} ${-25 + Math.sin(i / 5 * PI) * 4} h2.7 v3.4 h-2.7 Z`), i % 2 ? '#fff' : '#222'); shape(x, P('M2 -20 l6 2 l-2 8 l-4 -1 Z'), '#fff', '#222', .8); stroke(x, P('M3 -17 l4 1 M3 -14 l4 1'), '#222', 1); }
      else { stroke(x, P('M2 -24 Q8 -20 9 -7'), '#d8203a', 1.6); for (const [a, b] of [[-4, -16], [2, -9]]) { stroke(x, E(a, b, 2.6, 2.6), '#c85a00', 1); fill(x, E(a, b, .8), '#c85a00'); } }
      // đầu
      const face = E(0, -33, 10.5, 10);
      fill(x, face, rad(x, 2, -36, 1, 15, '#ffe8d4', SKIN, '#e89a78')); stroke(x, face, '#9a4a30', .9);
      const bangs = ['M-11 -31 C-13 -48 13 -48 11 -31 C8 -37 6 -39 3 -40 C0 -36 -6 -36 -8 -36 Z', 'M-10.5 -34 C-10 -46 10 -46 10.5 -34 C6 -39 -6 -39 -10.5 -34 Z', 'M-10.5 -32 C-13 -40 -7 -43 -7 -40 L-8 -34 Z M10.5 -32 C13 -40 7 -43 7 -40 L8 -34 Z', 'M-10.8 -33 C-12 -47 12 -47 10.8 -33 C8 -40 2 -38 0 -40 C-3 -36 -8 -38 -10.8 -33 Z', 'M-11 -31 C-13 -47 13 -47 11 -31 C9 -40 2 -41 0 -42 C-2 -40 -9 -40 -11 -31 Z', 'M-10 -35 C-8 -44 8 -44 10 -35 C4 -39 -4 -39 -10 -35 Z'][seat];
      shape(x, P(bangs), hair, seat === 2 ? '#8a98a8' : edge, .7);
      for (const a of [-1, 1]) {
        fill(x, E(a * 4.2, -32, 1.9, 2.4), '#1c0c10'); fill(x, E(a * 4.2 + .7, -33, .8, .8), '#fff');
        fill(x, E(a * 6.6, -28.4, 2.4, 1.5), 'rgba(255,90,100,.5)');
        stroke(x, P(`M${a * 2.4} -36 q${a * 2} -1.4 ${a * 4} 0`), seat === 2 ? '#c8d0d8' : '#4a2418', seat === 2 ? 1.4 : .8);
      }
      shape(x, P('M-3 -28.4 Q0 -24 3 -28.4 Z'), '#c8303a', '#7a1018', .6);
      // đồ đội đầu
      if (seat === 0) { for (let i = 0; i < 5; i++) fill(x, E(-8 + Math.cos(i * 1.256) * 2.8, -41 + Math.sin(i * 1.256) * 2.8, 2.3), '#ff8ab8'); fill(x, E(-8, -41, 1.8), '#ffe27a'); }
      else if (seat === 1) { const hat = P('M-17 -37 Q-6 -44 0 -51 Q6 -44 17 -37 Q0 -40 -17 -37 Z'); shape(x, hat, lin(x, -17, -50, 17, -37, '#fff6cc', '#e8c060', '#b88830'), '#7a5410', 1); for (const a of [-9, -3, 3, 9]) stroke(x, P(`M0 -50.5 L${a * 1.6} -39`), 'rgba(140,100,20,.45)', .6); stroke(x, P('M-9 -38 Q0 -20 9 -38'), '#d8203a', .9); }
      else if (seat === 2) { shape(x, E(0, -41, 15, 3.6), '#c89a50', '#6a4810', 1); shape(x, P('M-8 -41 C-8 -52 8 -52 8 -41 Z'), '#e0b868', '#6a4810', 1); stroke(x, P('M-7.6 -43 Q0 -41 7.6 -43'), '#8a2a10', 2); shape(x, P('M-8 -27 C-6 -18 -2 -17 0 -16 C2 -17 6 -18 8 -27 C3 -24.6 -3 -24.6 -8 -27 Z'), '#f4f8fc', '#8a98a8', .8); shape(x, P('M-3 -28.4 Q0 -25.5 3 -28.4 Z'), '#7a1018'); stroke(x, P('M-5 -28 Q0 -31 5 -28'), '#f4f8fc', 1.8); }
      else if (seat === 3) { stroke(x, P('M-11 -38 Q0 -42 11 -38'), '#202830', 2); for (const a of [-1, 1]) shape(x, E(a * 4.6, -42, 4.6, 3.8), rad(x, a * 4.6 - 1.5, -43.5, 0, 7, '#ffffff', '#7ae0ff', '#1870a8'), '#ffb000', 1.4); stroke(x, P('M11 -34 L13 -48 Q13 -51 16 -50'), '#ff6a1a', 2.4); }
      else if (seat === 4) { shape(x, E(0, -45, 5.5, 4.4), hair, edge, .7); stroke(x, P('M-5 -45 Q0 -42 5 -45'), '#ffd23a', 1.4); fill(x, E(-9.6, -28, 1.5), '#ffd23a'); fill(x, E(9.6, -28, 1.5), '#ffd23a'); }
      else { shape(x, P('M-11 -38 C-12 -49 12 -49 11 -38 C5 -42 -5 -42 -11 -38 Z'), lin(x, 0, -48, 0, -38, '#3a6ae0', '#0c2a80'), '#06164a', .9); stroke(x, P('M-10 -41 Q0 -45 10 -41'), '#ffd23a', 1); fill(x, E(0, -43.4, 1.6), '#ff3050'); }
      gloss(x, null, 3, -38, 4, 2.4, .5, .3);
    });
  }
  function hunter(ctx, seat, mine, t, kick) {
    const i = ((seat | 0) % 6 + 6) % 6; let s = folks.get(i); if (!s) folks.set(i, s = makeHunter(i));
    const k = kick || 0, b = Math.sin(t * 2.6 + i * 1.3);
    ctx.save(); ctx.lineCap = 'round';
    if (mine) { ctx.strokeStyle = `rgba(255,226,90,${.65 + b * .2})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 16, 4.6, 0, 0, TAU); ctx.stroke(); }
    ctx.scale(1 + k * .06 - b * .008, 1 - k * .09 + b * .018); put(ctx, s);
    // hai tay: một tay vẫy/cổ vũ
    const col = ['#e8202c', '#a86830', '#2a78c0', '#18a0a8', '#8a50c8', '#f0b010'][i];
    for (const a of [-1, 1]) {
      const up = a > 0 ? (k > .05 ? 9 * k : Math.max(0, Math.sin(t * 1.3 + i * 2)) * 7) : 0, hx = a * (13 + up * .25), hy = -13 - up * 1.5;
      ctx.strokeStyle = '#3a140c'; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(a * 7, -21.5); ctx.quadraticCurveTo(a * 12, -18, hx, hy); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 3.6; ctx.stroke();
      ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(hx, hy, 2.3, 0, TAU); ctx.fill();
    }
    if ((t * .9 + i * .7) % 3.5 < .13) for (const a of [-1, 1]) { ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(a * 4.2, -32, 2.8, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3a140c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a * 4.2 - 2, -32); ctx.quadraticCurveTo(a * 4.2, -30.4, a * 4.2 + 2, -32); ctx.stroke(); }
    ctx.restore();
  }

  /* ---------- nền biển (vẽ một lần) ---------- */
  function seeded(n) { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  function branch(x, rnd, x0, y0, a, len, w, col, hi, depth) { // san hô cành
    const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len, mx = (x0 + x1) / 2 + (rnd() - .5) * len * .4, my = (y0 + y1) / 2;
    x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(mx, my, x1, y1); x.stroke();
    x.strokeStyle = hi; x.lineWidth = w * .3; x.beginPath(); x.moveTo(x0 - w * .2, y0); x.quadraticCurveTo(mx - w * .2, my, x1 - w * .2, y1); x.stroke();
    if (depth > 0) { branch(x, rnd, x1, y1, a - .35 - rnd() * .35, len * .74, w * .72, col, hi, depth - 1); branch(x, rnd, x1, y1, a + .3 + rnd() * .35, len * .7, w * .72, col, hi, depth - 1); }
    else { x.fillStyle = hi; x.beginPath(); x.arc(x1, y1, w * .7, 0, TAU); x.fill(); }
  }
  function rock(x, cx, cy, rx, ry, c0, c1, moss) {
    const rnd = seeded(Math.abs(cx * 31 + cy) | 1), p = new Path2D(); const n = 11;
    for (let i = 0; i < n; i++) { const a = i / n * TAU, k = .82 + rnd() * .3; p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k); }
    p.closePath(); fill(x, p, lin(x, cx - rx, cy - ry, cx + rx * .6, cy + ry, c0, c1)); inner(x, p, -rx * .12, -ry * .25, 'rgba(0,10,30,.7)', 14); inner(x, p, rx * .06, ry * .14, 'rgba(190,240,255,.55)', 6);
    if (moss) { x.save(); x.clip(p); x.fillStyle = moss; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(cx - rx + rnd() * rx * 2, cy - ry * .8 + rnd() * ry * .5, 3 + rnd() * 9, 2 + rnd() * 5, 0, 0, TAU); x.fill(); } x.restore(); }
  }
  function anemone(x, cx, cy, s, c0, c1, tip) {
    const rnd = seeded((cx * 7 + cy) | 1);
    for (let i = 0; i < 22; i++) {
      const a = -PI / 2 + (i / 21 - .5) * 2.5 + (rnd() - .5) * .2, l = s * (.7 + rnd() * .5), x1 = cx + Math.cos(a) * l, y1 = cy + Math.sin(a) * l * .9, ex = x1 + (rnd() - .5) * s * .3;
      x.strokeStyle = i % 2 ? c0 : c1; x.lineWidth = s * .13; x.beginPath(); x.moveTo(cx + (i / 21 - .5) * s * .7, cy); x.quadraticCurveTo(cx + Math.cos(a) * l * .4, cy + Math.sin(a) * l * .9, ex, y1); x.stroke();
      x.fillStyle = tip; x.beginPath(); x.arc(ex, y1, s * .07, 0, TAU); x.fill();
    }
    vol(x, E(cx, cy + 3, s * .42, s * .24), c1, { d: s * .1, edge: 'rgba(40,0,30,.6)', ew: 1.2 });
  }
  const SCENES = [{ name: 'Làng Biển' }]; // cảnh 0 vẽ ngay dưới đây, các cảnh khác ở banca-bien.js
  function back(ctx, W, H, n = 0) {
    if (n && SCENES[n]) return SCENES[n].paint(ctx, W, H);
    ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
    ctx.scale(W / 960, H / 540); const rnd = seeded(20261229);
    ctx.fillStyle = lin(ctx, 0, 0, 0, 540, '#4fd0e4', [.22, '#1c9ac4'], [.55, '#0f5c94'], [.8, '#0a3a6e'], [1, '#082a52']); ctx.fillRect(0, 0, 960, 540);
    ctx.fillStyle = rad(ctx, 470, -90, 10, 620, 'rgba(255,255,220,.75)', [.3, 'rgba(190,255,240,.3)'], [1, 'rgba(150,230,255,0)']); ctx.fillRect(0, 0, 960, 540);
    // tia nắng
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 11; i++) {
      const top = 260 + i * 44 + rnd() * 30, w = 10 + rnd() * 34, end = top + (top - 480) * (1 + rnd() * .5);
      ctx.fillStyle = lin(ctx, 0, 0, 0, 430, `rgba(190,245,255,${.09 + rnd() * .09})`, 'rgba(120,220,255,0)');
      ctx.beginPath(); ctx.moveTo(top, -10); ctx.lineTo(top + w, -10); ctx.lineTo(end + w * 3, 440); ctx.lineTo(end - w, 440); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(220,255,250,.13)'; // gợn mặt nước
    for (let i = 0; i < 90; i++) { const x = rnd() * 960, y = rnd() * rnd() * 100; ctx.lineWidth = 1 + rnd() * 2.5 * (1 - y / 100); ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18 + rnd() * 20, y - 6 - rnd() * 6, x + 40 + rnd() * 40, y + rnd() * 4); ctx.stroke(); }
    ctx.globalCompositeOperation = 'source-over';
    // rạn đá xa, hai lớp mờ dần
    const ridge = (base, amp, col, side) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 540); let y = base - side; ctx.lineTo(0, y);
      for (let x = 24; x <= 984; x += 24) { const d = Math.abs(x - 480) / 480; y = base - d * d * side - Math.abs(Math.sin(x * .021 + base)) * amp - rnd() * amp * .5; ctx.quadraticCurveTo(x - 12, y - rnd() * 20, x, y); }
      ctx.lineTo(984, 540); ctx.fill();
    };
    ridge(408, 34, 'rgba(24,100,148,.55)', 170);
    for (let i = 0; i < 16; i++) { const x = i < 8 ? rnd() * 270 : 690 + rnd() * 270; branch(ctx, rnd, x, 370 + rnd() * 40 - Math.abs(x - 480) * .14, -PI / 2, 20 + rnd() * 22, 7, 'rgba(30,108,156,.55)', 'rgba(60,140,185,.35)', 2); }
    // cổng làng chìm
    const gate = document.createElement('canvas'); gate.width = 520; gate.height = 420; const g = gate.getContext('2d'); g.scale(1.3, 1.3); g.lineCap = g.lineJoin = 'round';
    const stone = lin(g, 0, 40, 0, 300, '#7ab0b4', '#3e7488', '#1e4868');
    const roof = (cx, y, hw, h) => {
      const p = P(`M${cx - hw - 18} ${y - 14} Q${cx - hw * .8} ${y + 2} ${cx - hw * .55} ${y - h * .45} Q${cx - hw * .4} ${y - h} ${cx} ${y - h} Q${cx + hw * .4} ${y - h} ${cx + hw * .55} ${y - h * .45} Q${cx + hw * .8} ${y + 2} ${cx + hw + 18} ${y - 14} Q${cx + hw} ${y + 10} ${cx + hw - 6} ${y + 12} L${cx - hw + 6} ${y + 12} Q${cx - hw} ${y + 10} ${cx - hw - 18} ${y - 14} Z`);
      vol(g, p, lin(g, 0, y - h, 0, y + 12, '#c86a50', '#7a3c48'), { d: 8, edge: '#2a2440', ew: 1.6, deco: () => { g.strokeStyle = 'rgba(30,10,40,.4)'; g.lineWidth = 2.4; for (let i = -12; i <= 12; i++) { g.beginPath(); g.moveTo(cx + i * hw / 17, y - h); g.quadraticCurveTo(cx + i * hw / 12, y - h * .3, cx + i * hw / 10, y + 12); g.stroke(); } } });
      stroke(g, P(`M${cx - hw * .4} ${y - h} Q${cx} ${y - h - 8} ${cx + hw * .4} ${y - h}`), '#d8c890', 4);
    };
    const pillar = (x, y, w) => { const p = P(`M${x - w / 2} ${y} h${w} L${x + w / 2 + 3} 310 h${-w - 6} Z`); vol(g, p, stone, { d: 6, edge: '#1c3a56', ew: 1.4, deco: () => { for (let i = 0; i < 9; i++) stroke(g, P(`M${x - w} ${y + i * 24} h${w * 2}`), 'rgba(10,40,70,.35)', 1.2); } }); stroke(g, P(`M${x - w * .18} ${y + 30} L${x - w * .18} 250`), 'rgba(240,220,150,.55)', w * .28); };
    pillar(78, 172, 24); pillar(322, 172, 24); pillar(138, 122, 30); pillar(262, 122, 30);
    shape(g, P('M138 132 H262 V176 H138 Z'), stone, '#1c3a56', 1.4); shape(g, P('M78 186 H138 V208 H78 Z M262 186 H322 V208 H262 Z'), stone, '#1c3a56', 1.4);
    stroke(g, P('M153 310 V222 Q200 170 247 222 V310'), '#1c3a56', 3);
    roof(92, 180, 42, 30); roof(308, 180, 42, 30); roof(200, 122, 86, 38); roof(200, 74, 46, 30);
    shape(g, P('M164 138 h72 v26 h-72 Z'), '#8a3a40', '#e0c878', 2.4); g.font = '900 12px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe29a'; g.fillText('LÀNG BIỂN', 200, 152);
    for (const [x, y] of [[82, 300], [130, 240], [268, 196], [316, 290], [210, 60], [120, 170]]) { g.fillStyle = 'rgba(60,150,110,.7)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (rnd() - .5) * 26, y + (rnd() - .5) * 18, 3 + rnd() * 6, 3 + rnd() * 4, 0, 0, TAU); g.fill(); } }
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,96,146,.34)'; g.fillRect(0, 0, 400, 323);
    ctx.globalAlpha = .82; ctx.drawImage(gate, 280, 165, 400, 323); ctx.globalAlpha = 1;
    ridge(462, 24, 'rgba(12,62,104,.72)', 120);
    // đáy cát
    const sand = P('M0 472 C90 456 170 478 260 468 C360 456 420 476 500 470 C600 460 680 450 770 466 C850 478 900 458 960 464 L960 540 L0 540 Z');
    fill(ctx, sand, lin(ctx, 0, 455, 0, 540, '#f0d898', '#c0985c', '#6a4c3a'));
    ctx.save(); ctx.clip(sand);
    for (let i = 0; i < 46; i++) { const x = rnd() * 960, y = 472 + rnd() * 66; ctx.strokeStyle = i % 2 ? 'rgba(255,245,200,.45)' : 'rgba(110,74,40,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 24, y - 7, x + 52, y); ctx.stroke(); }
    for (let i = 0; i < 260; i++) { ctx.fillStyle = i % 3 ? 'rgba(90,60,30,.4)' : 'rgba(255,240,200,.55)'; ctx.beginPath(); ctx.arc(rnd() * 960, 464 + rnd() * 76, .7 + rnd() * 1.8, 0, TAU); ctx.fill(); }
    ctx.fillStyle = lin(ctx, 0, 480, 0, 540, 'rgba(10,30,70,0)', 'rgba(8,22,56,.62)'); ctx.fillRect(0, 440, 960, 100); ctx.restore();
    // bờ đá hai bên + san hô
    rock(ctx, 6, 440, 86, 96, '#5c8aa0', '#172c48', 'rgba(70,170,110,.65)');
    rock(ctx, 958, 432, 82, 108, '#5c8aa0', '#172c48', 'rgba(70,170,110,.65)');
    branch(ctx, rnd, 78, 484, -PI / 2 - .15, 34, 11, '#e8345a', '#ff9aa8', 3); branch(ctx, rnd, 884, 486, -PI / 2 + .1, 36, 12, '#ff7a1a', '#ffc870', 3);
    branch(ctx, rnd, 28, 372, -PI / 2 + .2, 24, 8, '#c848d8', '#f4b0ff', 2); branch(ctx, rnd, 938, 350, -PI / 2 - .25, 24, 8, '#20c8b0', '#b0fff0', 2);
    const fan = (x, y, s, c0, c1) => { for (let i = 0; i <= 14; i++) { const a = -PI / 2 + (i / 14 - .5) * 2.2; stroke(ctx, P(`M${x} ${y} Q${x + Math.cos(a) * s * .5 + 4} ${y + Math.sin(a) * s * .6} ${x + Math.cos(a) * s} ${y + Math.sin(a) * s}`), c0, 3); } for (const r of [.45, .65, .84, 1]) { ctx.strokeStyle = c1; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(x, y, s * r, -PI / 2 - 1.1, -PI / 2 + 1.1); ctx.stroke(); } };
    fan(196, 482, 62, '#b03a9a', 'rgba(255,150,220,.8)'); fan(744, 472, 52, '#c84a2a', 'rgba(255,190,130,.8)');
    const brain = (x, y, rx, ry, c0, c1) => { const p = P(`M${x - rx} ${y} C${x - rx} ${y - ry * 1.7} ${x + rx} ${y - ry * 1.7} ${x + rx} ${y} C${x + rx * .5} ${y + ry * .3} ${x - rx * .5} ${y + ry * .3} ${x - rx} ${y} Z`); vol(ctx, p, lin(ctx, 0, y - ry, 0, y, c0, c1), { d: 9, edge: 'rgba(30,20,40,.55)', ew: 1.4, deco: () => { for (let i = 0; i < 26; i++) { const a = x - rx + rnd() * rx * 2, b = y - rnd() * ry * 1.3; stroke(ctx, P(`M${a} ${b} q6 -7 11 0 t10 1`), 'rgba(60,20,50,.38)', 2); } } }); };
    brain(286, 500, 34, 22, '#ffd060', '#a86a10'); brain(668, 492, 30, 19, '#8ae090', '#2a7a58'); brain(128, 520, 26, 16, '#ff90b0', '#a83868');
    const tubes = (x, y, c0, c1) => { for (const [dx, h, w] of [[0, 58, 15], [17, 42, 13], [-16, 34, 12]]) { const p = P(`M${x + dx - w / 2} ${y} C${x + dx - w * .4} ${y - h * .6} ${x + dx - w * .8} ${y - h * .8} ${x + dx - w * .6} ${y - h} L${x + dx + w * .6} ${y - h} C${x + dx + w * .4} ${y - h * .7} ${x + dx + w * .8} ${y - h * .4} ${x + dx + w / 2} ${y} Z`); shape(ctx, p, lin(ctx, x + dx - w, 0, x + dx + w, 0, c1, c0, c1), 'rgba(30,10,50,.6)', 1.2); shape(ctx, E(x + dx, y - h, w * .6, w * .25), '#2a0c40', c0, 2); } };
    tubes(48, 512, '#c89aff', '#5a2aa0'); tubes(912, 510, '#ffd25a', '#b05a10');
    anemone(ctx, 236, 512, 30, '#ff6ab0', '#c8307a', '#ffe0f0'); anemone(ctx, 716, 510, 27, '#60e8d8', '#18889a', '#e0fff8'); anemone(ctx, 868, 528, 22, '#ffa040', '#c85a10', '#fff0c0'); anemone(ctx, 340, 530, 17, '#b080ff', '#6a38c0', '#f0e0ff');
    // chum sành
    const jar = P('M362 476 C344 486 344 512 362 522 L394 522 C412 512 412 486 394 476 C396 470 398 468 398 464 L358 464 C358 468 360 470 362 476 Z');
    vol(ctx, jar, lin(ctx, 346, 0, 410, 0, '#c8743a', '#8a4420', '#54260e'), { d: 9, edge: '#2a1006', ew: 1.6 }); stroke(ctx, P('M350 492 Q378 500 406 492'), '#e8b060', 2.5); shape(ctx, E(378, 464, 20, 4), '#3a1606', '#c8743a', 3); gloss(ctx, jar, 364, 486, 6, 14, .6, .3);
    // rương vàng
    ctx.save(); ctx.translate(598, 494);
    ctx.fillStyle = rad(ctx, 0, -20, 4, 80, 'rgba(255,220,90,.5)', 'rgba(255,200,60,0)'); ctx.fillRect(-85, -100, 170, 150);
    vol(ctx, P('M-42 -26 C-42 -66 36 -70 36 -34 L30 -26 Z'), lin(ctx, 0, -60, 0, -26, '#a85a24', '#5a2a0c'), { d: 8, edge: '#2a1204', ew: 1.8 }); stroke(ctx, P('M-30 -28 C-30 -58 22 -62 24 -32'), '#ffc830', 4);
    const coin = (x, y) => shape(ctx, E(x, y, 7.5, 5, (rnd() - .5) * .8), rad(ctx, x - 2, y - 2, 0, 10, '#fff8b0', '#ffc010', '#a86000'), '#7a4600', .9);
    for (let i = 0; i < 40; i++) { const u = rnd(), v = rnd(); coin(-34 + u * 68, -24 - Math.sin(u * PI) * 16 * v); }
    for (const [x, y] of [[-10, -38], [12, -34]]) { const p = P(`M${x - 13} ${y - 3} Q${x} ${y + 9} ${x + 13} ${y - 3} Q${x + 8} ${y} ${x + 6} ${y} Q${x} ${y - 11} ${x - 6} ${y} Q${x - 8} ${y} ${x - 13} ${y - 3} Z`); shape(ctx, p, lin(ctx, 0, y - 8, 0, y + 6, '#fff8b0', '#d89000'), '#7a4600', 1); }
    const chest = P('M-44 -26 L38 -26 L34 16 L-40 16 Z'); vol(ctx, chest, lin(ctx, 0, -26, 0, 16, '#b86a2c', '#5a2a0c'), { d: 9, edge: '#2a1204', ew: 1.8, deco: () => { for (const y of [-12, 2]) stroke(ctx, P(`M-46 ${y} H40`), 'rgba(40,15,0,.55)', 1.6); } });
    for (const x of [-30, 22]) stroke(ctx, P(`M${x} -25 L${x} 15`), '#ffc830', 6); stroke(ctx, P('M-43 -25 H37'), '#ffd850', 5); shape(ctx, P('M-12 -22 h16 v17 h-16 Z'), '#ffcc30', '#7a4600', 1.4); fill(ctx, E(-4, -15, 3), '#3a1c00');
    for (const [x, y] of [[44, 16], [56, 22], [50, 10], [-52, 18], [-62, 24], [66, 14], [34, 24]]) coin(x, y); ctx.restore();
    // thuyền thúng chìm nghiêng
    ctx.save(); ctx.translate(150, 470); ctx.rotate(-.28);
    const boat = P('M-44 -6 C-40 26 40 26 44 -6 C20 6 -20 6 -44 -6 Z'); vol(ctx, boat, lin(ctx, 0, -6, 0, 24, '#c8a060', '#6a4820'), { d: 7, edge: '#3a2408', ew: 1.6, deco: () => { for (let i = -6; i <= 6; i++) stroke(ctx, P(`M${i * 8} -8 q${i} 18 ${-i * 2} 36`), 'rgba(60,36,8,.45)', 1.2); for (const y of [4, 12]) stroke(ctx, P(`M-46 ${y - 6} Q0 ${y + 10} 46 ${y - 6}`), 'rgba(255,230,170,.4)', 1.4); } }); shape(ctx, E(0, -6, 44, 9), '#4a3010', '#d8b070', 3); ctx.restore();
    // đá, vỏ sò, sao biển
    for (const [x, y, a, b] of [[104, 506, 30, 17], [316, 522, 19, 12], [436, 530, 24, 12], [540, 524, 14, 9], [782, 506, 32, 20], [820, 524, 18, 12], [488, 478, 17, 10]]) rock(ctx, x, y, a, b, '#8aa8b4', '#33485c');
    const star = (x, y, s, rot, c0, c1) => { const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = rot + i / 10 * TAU, r = i % 2 ? s * .44 : s; p[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * .72); } p.closePath(); shape(ctx, p, rad(ctx, x - s * .2, y - s * .2, 0, s * 1.2, c0, c1), 'rgba(90,20,10,.7)', 2.4); for (let i = 0; i < 5; i++) { const a = rot + i / 5 * TAU; fill(ctx, E(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .36, 1.6), '#fff0c0'); } };
    star(462, 508, 15, -.3, '#ffb060', '#e0401c'); star(770, 532, 12, .6, '#ff90a0', '#d02858'); star(212, 534, 10, 1.1, '#ffd060', '#e07a10');
    for (const [x, y, c] of [[330, 488, '#ffc8d8'], [556, 508, '#fff0d8'], [690, 528, '#d8d0ff']]) { shape(ctx, P(`M${x} ${y + 7} C${x - 16} ${y + 2} ${x - 12} ${y - 10} ${x} ${y - 10} C${x + 12} ${y - 10} ${x + 16} ${y + 2} ${x} ${y + 7} Z`), c, 'rgba(90,40,60,.6)', 1.2); for (let i = -2; i <= 2; i++) stroke(ctx, P(`M${x} ${y + 6} L${x + i * 5} ${y - 9 + Math.abs(i)}`), 'rgba(120,60,90,.45)', 1); }
    // tối bốn góc
    ctx.fillStyle = rad(ctx, 480, 240, 260, 660, 'rgba(2,14,36,0)', 'rgba(2,12,34,.5)'); ctx.fillRect(0, 0, 960, 540);
    ctx.restore();
  }

  /* ---------- chi tiết nền chuyển động ---------- */
  let amb = null;
  const WEEDS = [[20, 108, 0], [46, 74, 1], [112, 60, 2], [252, 66, 0], [306, 44, 1], [420, 36, 2], [524, 40, 0], [646, 58, 1], [726, 40, 2], [838, 62, 0], [926, 80, 2], [948, 116, 1]];
  function makeAmbient() {
    const weed = [['#8af06a', '#149a58', '#06503c'], ['#d8f060', '#4aa82a', '#105a24'], ['#60e8c0', '#0c8a84', '#063e58']].map((c, n) => sprite(-30, -124, 30, 4, 1, (x) => {
      for (const [ox, h, lean, w] of [[-13, 84, -9, 8], [12, 96, 8, 8], [0, 120, n - 1, 10]]) {
        const fn = bez([ox * .5, 2], [ox + 14, -h * .33], [ox - 14 + lean, -h * .66], [ox + lean, -h]);
        const p = taper(fn, (u) => w * (1 - u * u) + .6, 18); shape(x, p, lin(x, 0, -h, 0, 0, c[0], c[1], c[2]), 'rgba(2,40,30,.55)', 1);
        x.strokeStyle = 'rgba(230,255,190,.5)'; x.lineWidth = 1.2; x.beginPath(); for (let i = 0; i <= 10; i++) { const q = fn(i / 11); x[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } x.stroke();
      }
    }));
    const shaft = sprite(-50, 0, 50, 440, .5, (x) => { for (let i = 0; i < 4; i++) { const w = 46 - i * 11; fill(x, P(`M${-w * .4} 0 L${w * .4} 0 L${w} 440 L${-w} 440 Z`), lin(x, 0, 0, 0, 440, 'rgba(200,250,255,.34)', 'rgba(150,230,255,0)')); } });
    const bubble = sprite(-12, -12, 12, 12, 1, (x) => { fill(x, E(0, 0, 10), rad(x, 0, 0, 3, 10, 'rgba(210,245,255,.04)', 'rgba(225,250,255,.5)')); stroke(x, E(0, 0, 10), 'rgba(235,252,255,.75)', 1); fill(x, E(-3.6, -4, 2.6, 1.8, -.7), '#fff'); fill(x, E(4, 4.4, 1.3), 'rgba(255,255,255,.7)'); });
    const shade = sprite(-44, -18, 40, 18, 1, (x) => fill(x, P('M38 0 C24 -18 -8 -14 -24 -3 L-42 -14 L-36 0 L-42 14 L-24 3 C-8 14 24 18 38 0 Z'), 'rgb(4,34,66)'));
    return { weed, shaft, bubble, shade, bubbles: [] };
  }
  const MOTE = [null, null, ['rgba(140,255,240,.8)', 'rgba(255,170,250,.7)', -6], ['rgba(255,255,255,.9)', 'rgba(225,245,255,.7)', 22], ['rgba(255,190,70,.9)', 'rgba(255,100,40,.8)', -34], null, ['rgba(255,235,170,.85)', 'rgba(170,220,255,.8)', -8], ['rgba(255,240,150,.95)', 'rgba(255,200,110,.8)', -5], ['rgba(255,250,200,.7)', 'rgba(200,255,200,.6)', 6]]; // hạt lơ lửng: sinh vật phát sáng, tuyết biển, tàn lửa
  function ambient(ctx, W, H, t, dt, low, n = 0) {
    const a = amb || (amb = makeAmbient());
    ctx.save(); ctx.scale(W / 960, H / 540); const A = ctx.globalAlpha;
    if (!low) {
      // bóng cá ở xa
      for (let i = 0; i < 7; i++) {
        const dir = i % 3 === 1 ? -1 : 1, sp = 14 + (i % 3) * 7, x = ((i * 173 + t * sp) % 1100 + 1100) % 1100 - 70, y = 100 + (i * 83) % 260 + Math.sin(t * .6 + i) * 10, z = .5 + (i % 4) * .16;
        ctx.globalAlpha = A * .2; for (let j = 0; j < (i % 2 ? 1 : 3); j++) at(ctx, a.shade, (dir > 0 ? x : 960 - x) - dir * j * 34 * z, y + (j % 2 ? 14 : -j * 6) * z, Math.sin(t * 4 + i + j) * .05, z * dir, z);
      }
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) { ctx.globalAlpha = A * Math.max(0, .34 + Math.sin(t * .7 + i * 1.9) * .24); at(ctx, a.shaft, 130 + i * 150 + Math.sin(t * .23 + i) * 46, -6, .2 + Math.sin(t * .19 + i * 2) * .05 - (i < 3 ? 0 : .36), .7 + (i % 3) * .28, 1); }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = A;
    // rong biển đung đưa
    const mo = MOTE[n]; if (mo) for (let i = 0; i < (low ? 14 : 44); i++) { const x = ((i * 197.3 + Math.sin(t * .5 + i) * 22) % 960 + 960) % 960, y = ((i * 89.7 + t * mo[2] * (.6 + i % 5 * .2)) % 540 + 540) % 540; ctx.globalAlpha = A * (.45 + Math.sin(t * 2 + i * 1.7) * .4); ctx.fillStyle = mo[i % 2]; ctx.beginPath(); ctx.arc(x, y, 1.1 + i % 4 * .6, 0, TAU); ctx.fill(); } ctx.globalAlpha = A;
    for (let i = 0; n < 3 && i < WEEDS.length; i++) {
      const [x, h, c] = WEEDS[i], s = a.weed[c], z = h / 120, y = 536 - (i % 3) * 8;
      if (low) { ctx.drawImage(s.c, x + s.x * z, y + s.y * z, s.w * z, s.h * z); continue; }
      const n = 7, cw = s.c.width, ch = s.c.height, off = (u) => Math.sin(t * 1.5 + i * 1.7 - u * 2.2) * 17 * u * u * z;
      for (let j = 0; j < n; j++) {
        const u0 = 1 - j / n, u1 = 1 - (j + 1) / n, y0 = y + (s.y + s.h * j / n) * z, hh = s.h / n * z, d0 = off(u0), d1 = off(u1), p0 = Math.floor(ch * j / n), ph = Math.min(ch - p0, Math.ceil(ch / n) + 1);
        ctx.save(); ctx.transform(1, 0, (d1 - d0) / hh, 1, x + d0, y0); ctx.drawImage(s.c, 0, p0, cw, ph, s.x * z, 0, s.w * z, ph * s.h * z / ch); ctx.restore();
      }
    }
    if (!low) {
      const b = a.bubbles, step = Math.min(.05, dt || 0);
      if (b.length < 30 && Math.random() < step * 7) { const src = Math.random(); b.push({ x: src < .35 ? 585 + Math.random() * 30 : src < .55 ? 372 + Math.random() * 12 : Math.random() * 960, y: src < .55 ? 462 : 540, r: 2 + Math.random() * Math.random() * 7, v: 30 + Math.random() * 50, p: Math.random() * 6 }); }
      ctx.globalAlpha = A * .8;
      for (let i = b.length - 1; i >= 0; i--) { const q = b[i]; q.y -= q.v * step; if (q.y < 4) { b.splice(i, 1); continue; } const x = q.x + Math.sin(t * 2.4 + q.p) * 6, z = q.r / 10; ctx.drawImage(a.bubble.c, x - 12 * z, q.y - 12 * z, 24 * z, 24 * z); }
    }
    ctx.restore();
  }

  /* ánh sáng dưới nước: lưới nắng lay động phủ lên cá và đáy biển, bóng đổ mềm dưới bụng cá, bốn góc bể tối dần */
  let cau = null, vig = null, bong = null;
  function luoiNang() { // ô vuông 256 ghép liền mép: khoảng cách tới hai điểm gần nhất (kiểu tổ ong) → đường sáng mảnh
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), rnd = seeded(77), ps = Array.from({ length: 26 }, () => [rnd() * N, rnd() * N]);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let a = 1e9, b = 1e9; const ux = i + Math.sin(j / N * TAU * 2) * 7, uy = j + Math.sin(i / N * TAU * 2) * 7; for (const p of ps) { let dx = Math.abs(p[0] - ux) % N, dy = Math.abs(p[1] - uy) % N; if (dx > N / 2) dx = N - dx; if (dy > N / 2) dy = N - dy; const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d; } const v = Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) / 9), k = (j * N + i) * 4; im.data[k] = 205; im.data[k + 1] = 250; im.data[k + 2] = 255; im.data[k + 3] = v * v * 255; }
    x.putImageData(im, 0, 0); return c;
  }
  function anhNang(ctx, W, H, t) {
    if (!cau) cau = luoiNang(); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const [z, vx, vy, a, y0] of [[1.15, 9, 5, .085, 0], [1.7, -7, 6, .07, 0], [.8, 12, -3, .13, .8]]) { const p = ctx.createPattern(cau, 'repeat'); p.setTransform(new DOMMatrix([z, 0, 0, y0 ? z * .4 : z, t * vx % (256 * z), t * vy % (256 * z)])); ctx.globalAlpha = a; ctx.fillStyle = p; ctx.fillRect(0, H * y0, W, H * (1 - y0)); }
    ctx.restore();
  }
  function bongDo(ctx, x, y, r, a = .2) { if (!bong) bong = sprite(-100, -100, 100, 100, .5, (c) => fill(c, E(0, 0, 100), rad(c, 0, 0, 0, 100, 'rgba(0,14,34,1)', [.5, 'rgba(0,14,34,.55)'], [1, 'rgba(0,14,34,0)']))); const A = ctx.globalAlpha; ctx.globalAlpha = A * a; ctx.drawImage(bong.c, x - r * 1.35, y - r * .5, r * 2.7, r); ctx.globalAlpha = A; }
  function vienToi(ctx, W, H) { if (!vig) { vig = document.createElement('canvas'); vig.width = 480; vig.height = 270; const x = vig.getContext('2d'); x.scale(1, 270 / 480); x.fillStyle = rad(x, 240, 230, 150, 330, 'rgba(0,18,44,0)', [.6, 'rgba(0,18,44,.16)'], [1, 'rgba(0,10,30,.6)']); x.fillRect(0, 0, 480, 480); } ctx.drawImage(vig, 0, 0, W, H); }

  // trình duyệt có lúc xoá trắng các hình vẽ sẵn (card đồ hoạ khởi động lại, máy ngủ dậy): bỏ hết để vẽ lại
  function reset(ss) { if (ss) SS = ss; rigs.clear(); cau = vig = bong = null; guns.clear(); folks.clear(); flashS = null; amb = null; for (const k in glows) delete glows[k]; }
  return { draw, back, ambient, anhNang, bongDo, vienToi, cannon, hunter, reset, sceneName: (n) => (SCENES[n] || SCENES[0]).name, scene(n, name, paint) { SCENES[n] = { name, paint }; }, add(id, make) { MAKE[id] = make; }, has: (id) => !!MAKE[id],
    kit: { P, E, sprite, put, at, lin, rad, fill, stroke, shape, inner, gloss, vol, fin, scales, eye, blink, wave, bend, bez, taper, glow, sparkle, paddle, TAU, PI, branch, rock, anemone, seeded } };
})();
