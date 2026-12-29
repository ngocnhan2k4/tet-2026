'use strict';
/* BẮN CÁ, PHẦN SÁU (v7.76): bảy viên ngọc và Rồng Thần. Rồng bay lượn khắp bể, thân là chuỗi đốt chạy theo một đường cong; đầu vẽ sẵn, nhìn sang phải. */
const RongThan = (() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, vol, fin, scales, bez, taper, glow, sparkle, TAU, PI } = BancaArt.kit;
  const MAU = ['#ff4a5a', '#ff9a2a', '#ffe04a', '#5ade6a', '#3ad0ff', '#6a7aff', '#d86aff'], ink = '#4a2002';
  let S1 = null;
  function dung() {
    const k = 1.7, e = 1.25 / k;
    const dau = sprite(-74, -92, 104, 58, k, (x) => {
      for (let i = 0; i < 7; i++) { const a = -2.5 - i * .3, l = 46 - Math.abs(i - 2) * 4; x.save(); x.translate(-24, 0); x.rotate(-a + PI); shape(x, P(`M0 -8 C${l * .5} -14 ${l * .8} -6 ${l + 6} ${i % 2 ? 6 : -4} C${l * .7} 6 ${l * .4} 10 0 8 Z`), lin(x, 0, 0, l, 0, '#17a878', '#7affd0'), '#043a2a', e * 1.3); x.restore(); } // bờm ngọc
      for (const [dx, c] of [[-12, '#c8a45a'], [2, '#fff0c0']]) shape(x, P(`M${dx - 5} -30 C${dx - 12} -44 ${dx - 10} -54 ${dx - 24} -66 C${dx - 18} -66 ${dx - 12} -64 ${dx - 8} -60 C${dx - 10} -70 ${dx - 8} -80 ${dx - 2} -88 C${dx} -74 ${dx + 2} -66 ${dx} -58 C${dx + 4} -48 ${dx + 6} -40 ${dx + 8} -32 Z`), lin(x, 0, -88, 0, -30, '#fffbe6', c, '#8a5a1a'), ink, e * 1.5); // gạc nai
      shape(x, P('M-8 16 C12 14 44 14 66 16 C74 24 62 38 40 40 C16 44 -14 40 -24 26 Z'), lin(x, 0, 14, 0, 42, '#f0b42a', '#8a4a08'), ink, e * 1.7); fill(x, P('M-2 14 L72 9 C74 20 58 30 38 31 C18 32 2 25 -2 14 Z'), '#5a0414'); shape(x, P('M8 26 C26 18 50 20 70 21 C64 30 48 33 34 32 C22 32 14 30 8 26 Z'), '#ff5a72', '#7a0a20', e);
      shape(x, P('M20 40 C16 50 22 56 14 58 C30 60 38 50 42 40 Z'), lin(x, 0, 40, 0, 58, '#17a878', '#7affd0'), '#043a2a', e * 1.3); // râu cằm
      const p = P('M-38 4 C-42 -26 -14 -44 14 -36 C30 -32 44 -20 58 -20 C80 -22 94 -10 90 4 C84 14 56 13 26 15 C8 16 -8 26 -24 24 C-34 22 -38 14 -38 4 Z');
      vol(x, p, lin(x, 0, -40, 0, 26, '#fff2a0', [.4, '#ffc21e'], '#b8660a'), { d: 11, edge: ink, ew: e * 2.1, rim: 'rgba(255,255,230,.95)', deco: () => scales(x, null, -42, 26, -38, 24, 11, 'rgba(150,80,0,.55)', 'rgba(255,255,210,.7)') });
      for (const [a, b, h] of [[16, 14, 9], [30, 13, 12], [46, 12, 9], [62, 11, 14], [76, 8, 9]]) shape(x, P(`M${a - 4.5} ${b - 1} L${a + 4.5} ${b - 1} L${a + 1} ${b + h} Z`), '#fffdf4', '#8a6a3a', e * .8);
      shape(x, P('M58 -20 C64 -36 86 -34 92 -18 C88 -6 70 -4 60 -10 Z'), lin(x, 0, -32, 0, -6, '#fff6b8', '#e08a12'), ink, e * 1.5); fill(x, E(80, -16, 4.6, 3.4), '#6a2404'); // mũi
      const m = P('M4 -20 C14 -32 34 -26 38 -12 C28 -4 10 -5 4 -20 Z'); shape(x, m, '#ffffff', ink, e * 1.8); x.save(); x.clip(m); fill(x, E(24, -14, 9, 10), rad(x, 24, -14, 0, 10, '#ff9a7a', '#e01a1a', '#6a0000')); fill(x, E(25, -14, 4, 6), '#140000'); fill(x, E(21, -19, 2.8), '#fff'); x.restore(); stroke(x, P('M-6 -22 C8 -42 34 -36 46 -14'), '#0f8a62', e * 7); stroke(x, P('M-6 -23 C8 -42 34 -37 45 -16'), '#7affd0', e * 2.6); fill(x, E(4, 4, 9, 5), 'rgba(255,90,60,.4)');
    });
    const tay = sprite(-20, -10, 26, 44, k, (x) => { shape(x, P('M-10 -6 C4 -10 14 0 10 14 L6 26 L-6 24 C-4 14 -14 6 -10 -6 Z'), lin(x, 0, -8, 0, 26, '#ffe27a', '#d88a12'), ink, e * 1.5); for (const a of [-.7, -.2, .3, .8]) { x.save(); x.translate(0, 24); x.rotate(-a); shape(x, P('M-3 0 L3 0 L1 15 Z'), '#fff6da', ink, e); x.restore(); } });
    const vay = sprite(-13, -26, 13, 5, k, (x) => fin(x, P('M-9 2 C-12 -10 -8 -20 5 -24 C5 -14 9 -6 9 2 Z'), [0, 0], [3, -22], '#17a878', '#7affd0', [[-4, -14]], '#043a2a', e * 1.3));
    return { dau, tay, vay };
  }
  // đường bay: vòng quanh bể hai lượt rồi ngẩng đầu giữa bể
  const duong = (u) => { const a = u * TAU * 1.5 - .6, w = 1 - Math.max(0, u - .82) * 1.1; return [480 + Math.cos(a) * 340 * w, 262 + Math.sin(a * 1.6 + .4) * 150 * w]; };
  function draw(g, s, t, low) { // s: giây kể từ lúc hiện
    if (!S1) S1 = dung(); const N = low ? 44 : 84, vao = Math.min(1, s / 3.4), ra = Math.max(0, s - 3.9) / .7, dau = vao * .98 + .02, a0 = ra > 0 ? Math.max(0, 1 - ra) : 1; g.save(); g.globalAlpha = a0;
    const pts = []; for (let i = 0; i <= N; i++) { const u = dau - i * .43 / N; pts.push([...duong(u), u]); }
    for (let i = N; i > 0; i--) { // từ đuôi lên cổ
      const [x, y] = pts[i], q = pts[i - 1], a = Math.atan2(q[1] - y, q[0] - x), z = i / N, r = 29 * Math.pow(1 - z, .45) * (i < 8 ? .8 + i * .025 : 1) + 3; if (i % 3 === 0) at(g, S1.vay, x + Math.sin(a) * r * .8, y - Math.cos(a) * r * .8, a, r / 24);
      const m = g.createLinearGradient(x + Math.sin(a) * r, y - Math.cos(a) * r, x - Math.sin(a) * r, y + Math.cos(a) * r); m.addColorStop(0, '#fff2a0'); m.addColorStop(.4, '#ffbe1e'); m.addColorStop(.72, '#c2700c'); m.addColorStop(.73, '#fff6d0'); m.addColorStop(1, '#e8b45a'); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,60,0,.55)'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, r, a - 1.3, a + 1.3); g.stroke(); g.beginPath(); g.arc(x - Math.cos(a) * r * .2, y - Math.sin(a) * r * .2, r * .55, a - 1, a + 1); g.stroke();
    }
    for (const i of [Math.round(N * .22), Math.round(N * .58)]) for (const z of [-1, 1]) { const [x, y] = pts[i], q = pts[i - 1], a = Math.atan2(q[1] - y, q[0] - x); at(g, S1.tay, x + Math.sin(a) * -12, y + Math.cos(a) * 12, a + z * .5 + Math.sin(t * 6 + i) * .3, 1); }
    const [hx, hy] = pts[0], q = pts[2], a = Math.atan2(hy - q[1], hx - q[0]), lat = Math.cos(a) < 0; g.save(); g.translate(hx, hy); glow(g, '255,220,110', 0, 0, 170, .6); g.rotate(a * .55 + (lat ? (a > 0 ? 1 : -1) * PI * .45 : 0)); if (lat) g.scale(1, -1); g.scale(1.15, 1.15); put(g, S1.dau);
    for (const z of [0, 1]) { const w = Math.sin(t * 5 + z * 2) * 14, f = taper(bez([84, -10 + z * 6], [120, -34 + z * 40 + w], [96, -70 + z * 110], [50 - z * 20, -84 + z * 140 + w]), (u) => 3.6 * (1 - u) + .6, 18); g.fillStyle = '#fff0a0'; g.fill(f); g.strokeStyle = ink; g.lineWidth = .9; g.stroke(f); } g.restore();
    sparkle(g, t, low ? 6 : 18, 420, 230, 15, '#fff2b0', 480, 250); g.restore();
  }
  function ngoc(g, x, y, r, i, co, t) { // một viên ngọc; co: đã có chưa
    g.save(); g.translate(x, y); if (!co) { g.fillStyle = 'rgba(6,30,46,.62)'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 1.5; g.stroke(); g.restore(); return; }
    const m = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r); m.addColorStop(0, '#ffffff'); m.addColorStop(.35, MAU[i]); m.addColorStop(1, 'rgba(30,10,40,.95)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = MAU[i] + '55'; g.beginPath(); g.arc(0, 0, r * (1.45 + Math.sin(t * 3 + i) * .12), 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = '#fff6d0'; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `900 ${r * 1.15}px "Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 0, r * .08); g.restore();
  }
  return { draw, ngoc, MAU };
})();
