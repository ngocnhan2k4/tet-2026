'use strict';
/* BẮN CÁ, PHẦN NĂM (v7.75): Thuồng Luồng ba đầu, trùm đứng giữa bể có thanh máu. Hệ đơn vị r = 100, gốc ở giữa thân.
   BancaArt.mau: phần máu còn lại (0..1); còn hai phần ba thì đầu trái gục, còn một phần ba thì đầu phải gục. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, vol, fin, scales, bez, taper, glow, sparkle, TAU, PI } = BancaArt.kit;
  BancaArt.mau = 1;
  BancaArt.add('thuongluong', (k) => {
    const e = 1.25 / k, ink = '#03221c';
    const veDau = (vua) => sprite(-66, -78, 92, 52, k * 1.2, (x) => { // đầu nhìn sang phải, cổ nối ở (-26, 16)
      for (const [a, b, l] of [[-34, -8, 30], [-38, 8, 26], [-30, 22, 22]]) fin(x, P(`M${a} ${b - 9} C${a - l * .6} ${b - 20} ${a - l} ${b - 16} ${a - l - 8} ${b - 8} C${a - l * .8} ${b} ${a - l * .6} ${b + 6} ${a} ${b + 9} Z`), [a, b], [a - l, b - 8], '#ff7a3a', '#ffd27a', [[a - l * .8, b - 12], [a - l * .7, b]], ink, e * 1.4); // vây má
      for (const [dx, c] of [[-10, '#a89a6a'], [2, '#f4e8b8']]) shape(x, P(`M${dx - 6} -30 C${dx - 18} -44 ${dx - 34} -50 ${dx - 44} -70 C${dx - 24} -66 ${dx - 6} -56 ${dx + 9} -34 Z`), lin(x, dx - 40, -70, dx, -30, '#fffbe0', c, '#7a6a3a'), ink, e * 1.5); // sừng
      shape(x, P('M-6 14 C10 12 40 14 62 16 C68 24 56 36 36 38 C14 40 -12 36 -22 24 Z'), lin(x, 0, 14, 0, 40, '#1f9a78', '#0a3a34'), ink, e * 1.7); // hàm dưới
      fill(x, P('M-2 12 L66 8 C68 18 52 28 34 28 C16 29 2 22 -2 12 Z'), '#4a0418'); shape(x, P('M8 23 C24 16 46 18 64 22 C78 26 84 20 90 26 C82 32 72 32 62 28 C44 26 24 30 8 23 Z'), '#ff4a6a', '#6a0a20', e); // lưỡi
      const p = P('M-36 2 C-40 -26 -14 -42 12 -34 C30 -30 46 -22 62 -20 C78 -18 84 -6 78 4 C70 12 44 12 22 13 C6 14 -8 24 -22 22 C-32 20 -36 12 -36 2 Z');
      vol(x, p, lin(x, 0, -38, 0, 24, '#5af0b8', [.4, '#16a884'], '#07483e'), { d: 11, edge: ink, ew: e * 2.1, rim: 'rgba(210,255,235,.95)', deco: () => scales(x, null, -40, 26, -36, 22, 11, 'rgba(0,60,50,.6)', 'rgba(190,255,225,.55)') });
      for (const [a, b, h] of [[14, 12, 9], [26, 11, 12], [40, 10, 9], [54, 9, 13], [66, 6, 9]]) shape(x, P(`M${a - 4.5} ${b - 1} L${a + 4.5} ${b - 1} L${a + 1} ${b + h} Z`), '#fffdf0', '#5a6a4a', e * .8); for (const [a, b, h] of [[20, 27, 8], [34, 28, 9], [48, 26, 8]]) shape(x, P(`M${a - 4} ${b} L${a + 4} ${b} L${a} ${b - h} Z`), '#f4f0da', '#5a6a4a', e * .8);
      shape(x, P('M52 -20 C60 -30 76 -26 80 -14 C76 -6 62 -6 54 -10 Z'), lin(x, 0, -28, 0, -6, '#8affd0', '#0f8a6c'), ink, e * 1.4); fill(x, E(70, -15, 4, 3), '#042a22'); // mũi
      const m = P('M2 -20 C12 -30 30 -24 34 -12 C26 -4 8 -5 2 -20 Z'); shape(x, m, '#fff6b0', ink, e * 1.7); x.save(); x.clip(m); fill(x, E(21, -14, 8, 9), rad(x, 21, -14, 0, 9, '#fff06a', '#ff7a10', '#c01a00')); fill(x, E(22, -14, 2.2, 9), '#160200'); fill(x, E(18, -18, 2.2), '#fff'); x.restore(); stroke(x, P('M-6 -20 C6 -38 30 -32 40 -14'), ink, e * 5); stroke(x, P('M-6 -21 C6 -38 30 -33 39 -16'), '#8affd0', e * 2);
      if (vua) { const c = P('M-24 -34 L-32 -62 L-16 -50 L-6 -72 L6 -50 L20 -66 L18 -32 C6 -38 -12 -38 -24 -34 Z'); shape(x, c, lin(x, 0, -72, 0, -32, '#fff8b0', '#ffc61a', '#b86e00'), '#6a3a00', e * 1.5); for (const [a, b, q] of [[-6, -44, '#ff2a50'], [-20, -42, '#2ad0ff'], [9, -43, '#2ad0ff']]) { fill(x, E(a, b, 4.2), q); fill(x, E(a - 1.4, b - 1.4, 1.4), '#fff'); } }
    });
    const dau = veDau(false), dauVua = veDau(true);
    const vay = sprite(-20, -34, 20, 6, k, (x) => fin(x, P('M-14 2 C-16 -12 -10 -26 4 -32 C6 -18 14 -8 14 2 Z'), [0, 0], [2, -30], '#ff7a3a', '#ffd27a', [[-6, -20], [4, -26]], ink, e * 1.4));
    const THAN = ['#5af0b8', '#16a884', '#07483e'];
    const than = sprite(-92, -52, 92, 52, k, (x) => { const p = P('M-84 4 C-80 -34 -40 -46 2 -46 C46 -46 82 -32 86 4 C80 38 40 46 0 46 C-42 46 -78 38 -84 4 Z'); vol(x, p, lin(x, 0, -46, 0, 46, '#4ae0b0', [.45, '#148c70'], '#052e28'), { d: 16, edge: ink, ew: e * 2.2, rim: 'rgba(200,255,235,.9)', deco: () => { scales(x, null, -86, 88, -46, 48, 19, 'rgba(0,55,46,.65)', 'rgba(170,255,220,.5)'); for (let i = -4; i <= 4; i++) shape(x, P(`M${i * 17 - 8} 20 Q${i * 17} 14 ${i * 17 + 8} 20 L${i * 17 + 7} 48 L${i * 17 - 7} 48 Z`), i % 2 ? '#ffe9a0' : '#f2c95a', 'rgba(120,80,10,.6)', e); } }); }); // khúc thân cuộn
    const ong = (g, c, w0, w1, n, toi) => { // thân rắn theo đường cong c: viền, thịt, bụng vàng có khía
      const f = taper(c, (u) => w0 + (w1 - w0) * u, 26), a = c(0), b = c(1); g.fillStyle = lin(g, Math.min(a[0], b[0]) - 30, 0, Math.max(a[0], b[0]) + 30, 0, ...(toi ? ['#0c5a4a', '#2a9a7c', '#063a32'] : THAN)); g.fill(f); g.strokeStyle = ink; g.lineWidth = 3; g.stroke(f);
      g.save(); g.clip(f); for (let i = 1; i < n; i++) { const u = i / n, p = c(u), q = c(Math.min(1, u + .02)), d = Math.atan2(q[1] - p[1], q[0] - p[0]), w = w0 + (w1 - w0) * u; g.save(); g.translate(p[0], p[1]); g.rotate(d); g.strokeStyle = 'rgba(0,50,42,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(-6, -w * .45, w * .5, -.9, .9); g.stroke(); g.beginPath(); g.arc(-6, w * .1, w * .5, -.9, .9); g.stroke(); g.fillStyle = i % 2 ? '#ffe9a0' : '#f2c95a'; g.beginPath(); g.ellipse(0, w * .82, w * .32, w * .42, 0, 0, TAU); g.fill(); g.restore(); } g.restore();
    };
    return (g, t) => {
      const mau = BancaArt.mau, guc = [mau < .667 ? 1 : 0, 0, mau < .334 ? 1 : 0], gian = mau < .334 ? 1.6 : 1; g.save(); glow(g, gian > 1 ? '255,70,40' : '40,255,190', 0, -10, 230, .4 + Math.sin(t * 3 * gian) * .1);
      for (const s of [-1, 1]) { const w = Math.sin(t * 1.8 + s) * 8, c = bez([s * 40, 92], [s * 110, 126 + w], [s * 168, 96 - w], [s * 176, 34 + w]); ong(g, c, 24, 5, 12, true); at(g, vay, s * 176, 32 + w, s * .5 + Math.sin(t * 2.4) * .2, 1.3); } // hai khúc đuôi
      const co = (i) => {
        const s = i - 1, sw = Math.sin(t * 1.7 * gian + i * 2.1), d = guc[i], hx = s ? s * (124 + sw * 9 + d * 26) : sw * 16, hy = s ? -44 + Math.cos(t * 1.9 * gian + i) * 9 + d * 100 : -92 + Math.cos(t * 2.1 * gian) * 8, c = s ? bez([s * 26, 74], [s * (54 - d * 10), 20 + d * 20], [s * (150 - d * 60), 36 - d * 60], [hx - s * 14, hy + 20 - d * 8]) : bez([0, 70], [-44 - sw * 8, 10], [40 + sw * 10, -30], [hx - 12, hy + 26]);
        if (d) g.globalAlpha = .78; for (const u of [.2, .4, .6, .8]) { const p = c(u), q = c(u + .03), a = Math.atan2(q[1] - p[1], q[0] - p[0]); at(g, vay, p[0] + Math.sin(a) * 15, p[1] - Math.cos(a) * 15, a, .72); } ong(g, c, 27, 17, 11, false);
        g.save(); g.translate(hx, hy); if (s < 0) g.scale(-1, 1); g.rotate(d ? 1.05 : Math.sin(t * 2.3 * gian + i) * .1); put(g, i === 1 ? dauVua : dau); if (d) { g.strokeStyle = '#1a0a0a'; g.lineWidth = 5; for (const z of [-1, 1]) { g.beginPath(); g.moveTo(10, -14 - z * 8); g.lineTo(28, -14 + z * 8); g.stroke(); } } g.restore(); g.globalAlpha = 1;
        if (!d) for (let q = 0; q < 2; q++) { const u = (t * .8 + q * .5 + i * .33) % 1, z = s < 0 ? -1 : 1; g.fillStyle = `rgba(190,255,235,${.5 * (1 - u)})`; g.beginPath(); g.arc(hx + z * (74 + u * 34), hy - 10 - u * 26, 3 + u * 6, 0, TAU); g.fill(); } // hơi thở
      };
      co(0); co(2);
      co(1); at(g, than, 0, 92, Math.sin(t * 1.4) * .03);
      for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(220,255,245,${.5 - i * .13})`; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 112 + i * 7, 96 + i * 34 + Math.sin(t * 2 + i) * 6, 15 + i * 4, 0, PI * .06, PI * .94); g.stroke(); } sparkle(g, t, 7, 190, 120, 12, '#c8fff0', 0, 0); g.restore();
    };
  });
})();
