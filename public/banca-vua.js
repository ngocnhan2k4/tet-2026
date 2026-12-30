'use strict';
/* BẮN CÁ, PHẦN MƯỜI LĂM (v8.26): tám trùm mới. Sứa Nữ Hoàng, Rồng Băng, Khủng Long Biển, Tàu Ngầm Hải Tặc, Cá Mập Máy,
   Dê Vàng Đinh Mùi, Cá Quỷ Núi Lửa, Cá Voi Pháo Hoa. Hình tự vẽ, đơn vị r = 100, đầu quay phải, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, scales, eye, blink, wave, bend, bez, taper, glow, sparkle, paddle, eyes, TAU, PI } = BancaArt.kit;
  const S2 = Math.sin, C2 = Math.cos;

  /* ---------- Sứa Nữ Hoàng: vương miện ngọc, tà váy phát sáng ---------- */
  BancaArt.add('suanu', (k) => {
    const e = 1.25 / k, ink = '#3a1266';
    const chuong = sprite(-100, -104, 100, 34, k, (x) => {
      const p = P('M-90 6 C-96 -58 -56 -96 0 -96 C56 -96 96 -58 90 6 C84 20 74 20 66 8 C58 24 44 24 36 10 C26 28 8 28 0 12 C-8 28 -26 28 -36 10 C-44 24 -58 24 -66 8 C-74 20 -84 20 -90 6 Z');
      vol(x, p, rad(x, -18, -56, 6, 130, '#ffe6ff', [.3, '#ff9af0'], [.62, '#b45cf0'], '#4a28b8'), { d: 20, edge: ink, ew: e * 2.6, rim: 'rgba(255,240,255,.95)', shade: 'rgba(50,10,120,.55)', deco: () => {
        for (const a of [-62, -34, 0, 34, 62]) stroke(x, P(`M${a * .3} -94 Q${a * 1.3} -50 ${a * 1.12} 14`), 'rgba(255,225,255,.4)', e * 3);
        for (let i = 0; i < 16; i++) { const a = -76 + (i * 47) % 152, b = -70 + (i * 31) % 62; fill(x, E(a, b, 2.4 + i % 3 * 1.4), 'rgba(255,255,255,.55)'); } } });
      gloss(x, p, -38, -66, 26, 13, .95, -.6); gloss(x, p, 44, -40, 9, 18, .5, -.4);
    });
    const mien = sprite(-46, -42, 46, 18, k, (x) => {
      shape(x, P('M-38 10 L-42 -20 L-23 -4 L-14 -32 L0 -8 L14 -32 L23 -4 L42 -20 L38 10 Q0 18 -38 10 Z'), lin(x, 0, -34, 0, 14, '#fffbd0', '#ffd23f', '#d98a10'), '#7a4200', e * 2);
      for (const [a, b, r, c] of [[-42, -22, 4, '#7af0ff'], [-14, -34, 5, '#ff7ac8'], [14, -34, 5, '#ff7ac8'], [42, -22, 4, '#7af0ff'], [0, 4, 6, '#ff3a6a'], [-20, 5, 3.6, '#8affc0'], [20, 5, 3.6, '#8affc0']]) { shape(x, E(a, b, r), rad(x, a - r * .3, b - r * .4, 0, r * 1.4, '#fff', c), '#7a4200', e); }
    });
    return (g, t) => {
      const q = S2(t * 2.6), sy = 1 + q * .07; glow(g, '230,130,255', 0, -20, 190, .62 + q * .14);
      g.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 9; i++) { // xúc tu
        const a = -72 + i * 18, dai = 108 + (i % 3) * 22, col = ['#ff8ae8', '#8ad8ff', '#c89aff'][i % 3]; g.strokeStyle = pass ? col : ink; g.lineWidth = (i % 2 ? 6 : 9) + (pass ? 0 : 3.4); g.beginPath(); g.moveTo(a, 0);
        for (let j = 1; j <= 7; j++) { const u = j / 7; g.lineTo(a * (1 - u * .25) + S2(t * 3 - u * 4.4 + i * .8) * 17 * u, u * dai * (1 - q * .06)); } g.stroke(); }
      for (let i = 0; i < 9; i++) { const a = -72 + i * 18, dai = 108 + (i % 3) * 22, u = 1; glow(g, i % 3 === 1 ? '120,220,255' : '255,150,240', a * .75 + S2(t * 3 - 4.4 + i * .8) * 17 * u, dai, 15, .9); }
      for (const [m, w] of [[-1, 30], [1, 30]]) { const f = (u) => [m * 22 + S2(t * 2.2 - u * 3 + m) * 16 * u, 6 + u * 118]; const p = taper(f, (u) => w * .5 * (1 - u * .6) * (1 + .22 * S2(u * 15 - t * 5)), 12); g.fillStyle = 'rgba(255,205,250,.8)'; g.fill(p); g.strokeStyle = ink; g.lineWidth = 1.8; g.stroke(p); }
      g.save(); g.scale(1 / sy, sy); put(g, chuong); at(g, mien, 0, -96, S2(t * 1.3) * .03); g.restore();
      for (const m of [-1, 1]) { const ex = 10 + m * 25; g.fillStyle = '#2a0a4a'; g.beginPath(); g.ellipse(ex, -34, 9.5, (t * .8) % 3.6 < .12 ? 1.5 : 13, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 3, -40, 4, 0, TAU); g.arc(ex - 3, -29, 2, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,90,150,.45)'; g.beginPath(); g.ellipse(ex + m * 13, -19, 9, 5, 0, 0, TAU); g.fill(); g.strokeStyle = '#2a0a4a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(ex + m * 7, -46); g.lineTo(ex + m * 15, -51); g.stroke(); }
      g.strokeStyle = '#2a0a4a'; g.lineWidth = 3; g.beginPath(); g.arc(10, -20, 7, .3, PI - .3); g.stroke(); sparkle(g, t, 10, 104, 110, 11, '#ffd8ff', 0, 10);
    };
  });

  /* ---------- Rồng Băng: vảy băng xanh, sừng pha lê, thở ra gió tuyết ---------- */
  BancaArt.add('rongbang', (k) => {
    const e = 1.3 / k, edge = '#0c3a78', bg = (x, x0, y0, x1, y1) => lin(x, x0, y0, x1, y1, '#ffffff', [.45, '#a8ecff'], '#3a9cf0');
    const tinh = (x, d, a) => shape(x, P(d), bg(x, ...a), edge, e * 1.1);
    const strip = sprite(0, -66, 236, 92, k, (x) => {
      for (let i = 0; i < 10; i++) { const a = 4 + i * 22, h = 40 - i * 3; tinh(x, `M${a} ${h - 12} L${a + 9} ${h + 34 - i * 1.6} L${a + 17} ${h + 8} L${a + 25} ${h + 22 - i} L${a + 29} ${h - 14} Z`, [a, h + 34, a + 20, h - 10]); }
      const B = P('M0 -40 C70 -46 140 -28 234 -7 L234 7 C140 28 70 46 0 40 Z');
      vol(x, B, lin(x, 0, -42, 0, 42, '#f4feff', [.3, '#9adcff'], [.65, '#2f86e6'], '#0e3f9e'), { d: 16, shade: 'rgba(220,250,255,.75)', rim: 'rgba(8,40,120,.6)', edge, ew: e * 1.5, deco: () => { scales(x, null, 0, 238, -18, 46, 26, 'rgba(10,50,140,.7)', 'rgba(235,252,255,.9)'); fill(x, P('M0 -42 C70 -48 140 -30 234 -9 L234 -1 C140 -11 70 -20 0 -18 Z'), lin(x, 0, -42, 0, -16, '#ffffff', '#c8f0ff')); for (let i = 0; i < 18; i++) stroke(x, P(`M${6 + i * 13} -44 q9 12 1 25`), 'rgba(50,120,200,.55)', e * 1.3); } });
      gloss(x, B, 80, 22, 92, 8, .85, -.1);
    });
    const head = sprite(-108, -128, 130, 66, k, (x) => {
      for (const [d, a] of [['M-2 -36 L-84 -92 L-58 -52 L-104 -48 L-52 -22 Z', [-90, -90, 0, -20]], ['M-14 -8 L-104 4 L-60 14 L-90 44 L-16 22 Z', [-100, 0, 0, 20]], ['M-6 18 L-52 62 L-18 50 L8 60 L14 28 Z', [-40, 60, 0, 20]]]) tinh(x, d, a);
      tinh(x, 'M12 -44 L-34 -120 L-22 -78 L-58 -84 L-16 -52 L-8 -38 Z', [-34, -120, 10, -44]); tinh(x, 'M36 -44 L14 -124 L16 -84 L-10 -98 L14 -46 Z', [14, -124, 30, -44]);
      const H = P('M-34 -26 C-14 -58 38 -60 60 -36 C78 -42 104 -34 114 -16 C124 -8 120 8 104 9 C88 8 68 4 46 8 C30 12 14 16 2 30 C-12 36 -30 30 -36 20 C-44 4 -44 -12 -34 -26 Z');
      vol(x, H, lin(x, 0, -56, 0, 34, '#f2feff', '#7accff', '#1e62cc'), { d: 18, shade: 'rgba(4,40,130,.55)', rim: 'rgba(255,255,255,.98)', edge, ew: e * 1.6, deco: () => scales(x, null, -40, 8, -26, 30, 20, 'rgba(14,60,150,.6)', 'rgba(240,252,255,.9)') });
      gloss(x, H, 34, -43, 34, 9, .95, .1); gloss(x, H, 92, -24, 20, 7, .9, .25); stroke(x, P('M4 -30 C-12 -6 -6 18 8 26'), edge, e * 1.6); fill(x, E(106, -15, 4, 3.2), '#0a2a5a');
      for (let i = 0; i < 5; i++) { const a = 46 + i * 13; shape(x, P(`M${a} 7 L${a + 4} ${i === 4 ? 30 : 20} L${a + 9} 7 Z`), '#ffffff', edge, e * .7); }
      eye(x, 38, -24, 17, '#22d8ff', '#e8ffff'); tinh(x, 'M14 -40 L34 -62 L42 -46 L66 -52 L62 -34 C48 -46 32 -46 14 -40 Z', [20, -60, 60, -36]);
    });
    const jaw = sprite(-16, -22, 104, 46, k, (x) => { const J = P('M-6 -6 C16 4 50 6 84 0 C100 2 94 18 76 24 C50 36 20 38 0 28 C-12 18 -12 2 -6 -6 Z'); for (let i = 0; i < 5; i++) { const a = 34 + i * 11; shape(x, P(`M${a} 6 L${a + 4} ${-10 - (i === 4 ? 5 : 0)} L${a + 8} 5 Z`), '#ffffff', edge, e * .7); } vol(x, J, lin(x, 0, 0, 0, 36, '#7accff', '#e8fbff', '#3a86d8'), { d: 10, edge, ew: e * 1.4 }); });
    const tail = sprite(-110, -80, 14, 80, k, (x) => { for (const [a, b, c, d] of [[-104, 0, 16, 1], [-92, -46, 15, 1], [-92, 46, 15, 1], [-66, -72, 12, 1], [-66, 72, 12, 1]]) { const an = Math.atan2(b, a), n = [-S2(an) * c, C2(an) * c]; tinh(x, `M4 0 L${a * .55 + n[0]} ${b * .55 + n[1]} L${a} ${b} L${a * .55 - n[0]} ${b * .55 - n[1]} Z`, [a, b, 0, 0]); } });
    const canh = sprite(-92, -14, 16, 78, k, (x) => { fin(x, P('M8 -8 C-30 -16 -66 -8 -88 14 L-70 20 L-78 42 L-54 38 L-54 64 L-32 48 L-22 70 C-8 48 6 26 10 6 Z'), [4, 0], [-80, 50], '#e8fbff', '#3a8ae8', [[-84, 14], [-74, 40], [-52, 60], [-22, 66]], edge, e * 1.5, 'rgba(255,255,255,.85)'); });
    return (g, t) => {
      glow(g, '120,210,255', 0, 0, 185, .6 + S2(t * 3) * .12); const spine = (u) => [48 - u * 205, S2(t * 3.6 - u * 5.4) * 36 * Math.min(1, u * 1.6)], h0 = spine(0), h1 = spine(1), h9 = spine(.95), can = S2(t * 4.4);
      at(g, tail, h1[0] + 4, h1[1], Math.atan2(h9[1] - h1[1], h9[0] - h1[0])); const c1 = spine(.3); at(g, canh, c1[0] + 6, c1[1] - 8, .95 + can * .4, .92, -.92);
      g.save(); g.scale(1, -1); bend(g, strip, (u) => { const p = spine(u); return [p[0], -p[1]]; }, 20); g.restore();
      at(g, canh, c1[0], c1[1] + 10, can * .4, 1, 1); g.save(); g.translate(h0[0], h0[1]); g.rotate(S2(t * 3.6) * .1); const mo = .12 + Math.max(0, S2(t * 1.7)) * .32; at(g, jaw, 6, 14, mo); put(g, head); blink(g, t, 38, -24, 17, '#7accff');
      if (mo > .24) { for (let i = 0; i < 9; i++) { const u = (t * 1.5 + i / 9) % 1; glow(g, '200,240,255', 104 + u * 92, 14 + (i % 3 - 1) * 24 * u + u * 10, 10 + u * 20, (1 - u) * .8); } } g.restore();
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.8; for (let i = 0; i < 8; i++) { const u = (t * .3 + i / 8) % 1, a = -110 + (i * 67) % 230 + S2(t + i) * 10, b = -90 + u * 180, r = 6 * S2(u * PI); g.beginPath(); for (let j = 0; j < 3; j++) { const an = j * PI / 3 + t; g.moveTo(a - C2(an) * r, b - S2(an) * r); g.lineTo(a + C2(an) * r, b + S2(an) * r); } g.stroke(); }
    };
  });

  /* ---------- Khủng Long Biển: cổ dài, bốn chèo, lưng có sọc ---------- */
  BancaArt.add('khunglong', (k) => {
    const e = 1.3 / k, ink = '#0e3230', c = ['#c8f5a0', '#4cb58a', '#14605e'];
    const than = sprite(-150, -66, 66, 66, k, (x) => { const p = P('M52 -14 C30 -50 -28 -62 -66 -40 C-94 -26 -118 -12 -146 -8 C-120 6 -96 24 -66 38 C-26 56 30 50 52 22 C60 8 60 -4 52 -14 Z');
      vol(x, p, lin(x, 0, -58, 0, 50, ...c), { d: 20, edge: ink, ew: e * 2, rim: 'rgba(245,255,215,.95)', deco: () => { fill(x, P('M56 14 C20 30 -40 34 -120 0 C-90 40 -30 70 40 48 Z'), 'rgba(255,248,205,.85)'); for (let i = 0; i < 7; i++) { const a = 34 - i * 22; fill(x, P(`M${a} -66 C${a - 4} -36 ${a - 12} -24 ${a - 18} -8 C${a - 18} -30 ${a - 16} -46 ${a - 14} -66 Z`), 'rgba(8,62,72,.62)'); } for (let i = 0; i < 18; i++) fill(x, E(-90 + (i * 37) % 130, -40 + (i * 23) % 50, 2.4 + i % 3), 'rgba(235,255,200,.4)'); } }); gloss(x, p, 0, -40, 40, 8, .85, .08); });
    const co = sprite(0, -28, 138, 28, k, (x) => { const p = P('M0 -26 C40 -22 90 -15 136 -12 L136 12 C90 15 40 22 0 26 Z'); vol(x, p, lin(x, 0, -24, 0, 24, ...c), { d: 9, edge: ink, ew: e * 1.6, rim: 'rgba(245,255,215,.9)', deco: () => { fill(x, P('M0 8 L136 3 L136 14 L0 28 Z'), 'rgba(255,248,205,.8)'); for (let i = 0; i < 8; i++) fill(x, P(`M${8 + i * 16} -30 L${20 + i * 16} -30 L${13 + i * 16} -2 Z`), 'rgba(8,62,72,.62)'); } }); });
    const dau = sprite(-34, -40, 76, 24, k, (x) => { for (let i = 0; i < 3; i++) shape(x, P(`M${-20 + i * 13} -20 L${-26 + i * 13} -38 L${-6 + i * 13} -26 Z`), '#ff9a3c', ink, e * 1.2); const p = P('M-28 -10 C-20 -30 14 -32 30 -20 C48 -20 68 -14 70 -4 C70 6 40 8 14 8 C-6 12 -26 10 -28 -10 Z'); vol(x, p, lin(x, 0, -30, 0, 10, ...c), { d: 9, edge: ink, ew: e * 1.8, rim: 'rgba(245,255,215,.95)' }); for (let i = 0; i < 5; i++) shape(x, P(`M${26 + i * 8} 4 L${29 + i * 8} 14 L${33 + i * 8} 3 Z`), '#fff', ink, e * .7); fill(x, E(62, -10, 3, 2.2), ink); gloss(x, p, 14, -22, 20, 5, .9); eye(x, 12, -13, 10, '#ffb020', '#fff2a0'); });
    const ham = sprite(-8, -10, 62, 22, k, (x) => { vol(x, P('M-4 -4 C16 2 38 2 56 -2 C60 6 44 14 22 16 C6 18 -6 8 -4 -4 Z'), lin(x, 0, -4, 0, 16, '#fff4c8', '#c8b880'), { d: 4, edge: ink, ew: e * 1.6 }); for (let i = 0; i < 4; i++) shape(x, P(`M${22 + i * 8} 1 L${25 + i * 8} -8 L${29 + i * 8} 1 Z`), '#fff', ink, e * .7); });
    const cheo = paddle(k, 84, 25, '#7ad8a0', '#1a7068', ink);
    return (g, t) => {
      const s = S2(t * 2.2); glow(g, '130,255,190', -10, 0, 175, .4); const v = (x, y, a, q) => at(g, cheo, x, y, a, q, q);
      v(20, -4, .9 + s * .5, .8); v(-72, -2, .7 - s * .4, .66); g.save(); g.translate(0, s * 4); wave(g, than, t, 20, 3, 20, 2.6, 12);
      const cx = 112 + S2(t * 1.1) * 12, cy = -84 + S2(t * 1.6) * 16, f = bez([34, 2], [78, 8], [54, -70], [cx, cy]); bend(g, co, f, 12); const mo = Math.max(0, S2(t * 2.4)) * .42;
      g.save(); g.translate(cx - 2, cy); g.rotate(.12 + S2(t * 1.6) * .1); at(g, ham, 8, 6, mo); put(g, dau); blink(g, t, 12, -13, 10, '#4cb58a'); g.restore(); g.restore(); v(30, 28, -.5 - s * .55, 1); v(-58, 26, -.4 + s * .45, .84); sparkle(g, t, 6, 120, 80, 9, '#eaffd0');
    };
  });

  /* ---------- Tàu Ngầm Hải Tặc: vỏ đồng, miệng cá mập, đèn pha, cờ đầu lâu ---------- */
  BancaArt.add('taungam', (k) => {
    const e = 1.3 / k, ink = '#2c1606';
    const vo = sprite(-112, -96, 118, 70, k, (x) => {
      shape(x, P('M-26 -44 L-18 -78 L34 -78 L42 -44 Z'), lin(x, -26, 0, 42, 0, '#8a4a18', '#f0b050', '#7a3c10'), ink, e * 2); shape(x, P('M-24 -84 L40 -84 L40 -76 L-24 -76 Z'), '#ffd97a', ink, e * 1.6);
      shape(x, P('M20 -84 L20 -92 L32 -92 C40 -92 42 -84 42 -80 L34 -80 C34 -84 32 -84 30 -84 Z'), '#c0803a', ink, e * 1.4);
      const p = P('M-104 4 C-104 -34 -58 -52 0 -52 C62 -52 110 -34 112 4 C110 44 62 60 0 60 C-58 60 -104 42 -104 4 Z');
      vol(x, p, lin(x, 0, -52, 0, 60, '#ffe0a0', [.35, '#e89a3a'], [.7, '#a8561a'], '#5a2608'), { d: 20, edge: ink, ew: e * 2.4, rim: 'rgba(255,250,215,.95)', deco: () => {
        for (const a of [-64, -20, 26, 70]) stroke(x, P(`M${a} -60 Q${a + 8} 4 ${a} 66`), 'rgba(70,30,6,.6)', e * 2.2); for (const a of [-64, -20, 26, 70]) for (let j = -4; j <= 4; j++) fill(x, E(a + 8 - j * j * .36, j * 12 + 4, 2.1), '#ffe9b8');
        fill(x, P('M-110 40 C-40 26 50 26 116 40 L116 70 L-110 70 Z'), 'rgba(196,30,40,.72)'); } }); gloss(x, p, -20, -38, 66, 7, .95);
      shape(x, P('M112 10 C92 6 70 12 54 26 C70 36 92 36 106 28 Z'), '#5a0a10', ink, e * 2); for (let i = 0; i < 6; i++) { const a = 58 + i * 9; shape(x, P(`M${a} ${24 - i * 2.4} L${a + 5} ${33 - i * 1.4} L${a + 9} ${22 - i * 2.2} Z`), '#fff', ink, e * .8); shape(x, P(`M${a} ${28 + i * .6} L${a + 4} ${21} L${a + 9} ${30} Z`), '#fff', ink, e * .8); }
      eye(x, 82, -16, 12, '#ff4a2a', '#ffe08a'); stroke(x, P('M66 -32 L98 -24'), ink, e * 5);
      for (const a of [-42, 0, 42]) { shape(x, E(a, -6, 17), lin(x, 0, -24, 0, 12, '#fff0c0', '#b8762a'), ink, e * 1.8); shape(x, E(a, -6, 11.5), rad(x, a - 4, -10, 1, 16, '#ffffff', '#ffe87a', '#e89020'), ink, e * 1.4); }
      shape(x, P('M-92 -6 L-112 -40 L-84 -34 L-66 -26 Z'), '#c1272d', ink, e * 1.8); shape(x, P('M-92 14 L-112 50 L-84 44 L-66 36 Z'), '#c1272d', ink, e * 1.8);
    });
    const co = sprite(-52, -18, 4, 20, k, (x) => { shape(x, P('M2 -16 C-14 -10 -30 -20 -50 -14 L-46 2 L-50 18 C-30 12 -14 20 2 14 Z'), '#17171d', ink, e * 1.4); fill(x, E(-24, -3, 8, 7.4), '#fff'); fill(x, P('M-29 2 h10 v5 h-10 Z'), '#fff'); for (const m of [-1, 1]) fill(x, E(-24 + m * 3.2, -3, 2.2, 2.6), '#17171d'); });
    return (g, t) => {
      const s = S2(t * 1.8); g.save(); g.rotate(s * .04); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(100, 0, 260, 0); q.addColorStop(0, 'rgba(255,240,160,.5)'); q.addColorStop(1, 'rgba(255,240,160,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(98, -22); g.lineTo(262, -72 + s * 14); g.lineTo(262, 26 + s * 14); g.lineTo(98, -8); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over';
      for (let i = 0; i < 4; i++) { const c = C2(t * 16 + i * PI / 2); g.fillStyle = i % 2 ? '#ffd97a' : '#c0803a'; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.ellipse(-110, 4 + c * 21, 6, Math.abs(c) * 19 + 3, 0, 0, TAU); g.fill(); g.stroke(); }
      for (let i = 0; i < 7; i++) { const u = (t * .9 + i / 7) % 1; g.globalAlpha = .7 * (1 - u); g.fillStyle = '#e8fbff'; g.beginPath(); g.arc(-118 - u * 70, 4 + S2(i * 3 + t * 4) * 14 * (1 + u), 3 + u * 6, 0, TAU); g.fill(); } g.globalAlpha = 1;
      g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, -80); g.lineTo(-14, -128); g.stroke(); at(g, co, -14, -112, S2(t * 5) * .08, 1, 1 + S2(t * 7) * .08); put(g, vo); for (const a of [-42, 0, 42]) glow(g, '255,220,110', a, -6, 30, .55 + S2(t * 3 + a) * .2); g.restore();
    };
  });

  /* ---------- Cá Mập Máy: giáp thép, mắt đỏ, động cơ phản lực ---------- */
  BancaArt.add('mapmay', (k) => {
    const e = 1.3 / k, ink = '#0a1424', th = (x, y0, y1) => lin(x, 0, y0, 0, y1, '#f4faff', [.3, '#a8bdd4'], [.62, '#5a7492'], '#1f3048');
    const than = sprite(-120, -96, 118, 72, k, (x) => {
      shape(x, P('M-20 -36 L-44 -92 L-8 -76 L28 -40 Z'), lin(x, -44, -92, 20, -36, '#ff6a3c', '#b81a2a'), ink, e * 2); stroke(x, P('M-34 -80 L-4 -42 M-22 -80 L12 -44'), 'rgba(255,220,180,.6)', e * 1.6);
      const p = P('M-112 -6 C-84 -26 -46 -44 4 -46 C54 -48 100 -30 112 -8 C104 0 92 4 78 6 L36 22 C0 42 -54 36 -112 12 Z');
      vol(x, p, th(x, -46, 38), { d: 18, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.98)', deco: () => { fill(x, P('M-120 10 C-60 16 0 14 80 4 L80 50 L-120 50 Z'), 'rgba(225,238,250,.65)'); for (const a of [-82, -46, -8, 34]) { stroke(x, P(`M${a} -60 L${a + 12} -6 L${a} 50`), 'rgba(8,20,40,.75)', e * 2.4); stroke(x, P(`M${a + 3} -60 L${a + 15} -6 L${a + 3} 50`), 'rgba(255,255,255,.55)', e * 1.4); } for (const a of [-64, -28, 14]) for (const b of [-24, 8]) { fill(x, E(a, b, 3.4), '#0f1e34'); fill(x, E(a - .8, b - .8, 2.2), '#dce8f4'); } } });
      gloss(x, p, 20, -36, 60, 7, .95, .06); for (let i = 0; i < 3; i++) shape(x, P(`M${20 - i * 11} -18 L${15 - i * 11} 10 L${20 - i * 11} 10 L${25 - i * 11} -18 Z`), '#ff5a2a', ink, e);
      shape(x, P('M58 -30 L92 -26 L88 -12 L62 -14 Z'), '#0a0f1c', ink, e * 1.8); for (let i = 0; i < 7; i++) { const a = 38 + i * 9; shape(x, P(`M${a} ${20 - i * 2.4} L${a + 5} ${33 - i * 3} L${a + 9} ${17 - i * 2.3} Z`), '#f4faff', ink, e * .9); }
    });
    const ham = sprite(-10, -16, 78, 30, k, (x) => { for (let i = 0; i < 6; i++) { const a = 8 + i * 10; shape(x, P(`M${a} 2 L${a + 5} ${-12} L${a + 9} 1 Z`), '#f4faff', ink, e * .9); } vol(x, P('M-6 -4 C16 6 44 4 72 -4 C74 8 50 22 22 24 C2 26 -8 12 -6 -4 Z'), th(x, -4, 26), { d: 7, edge: ink, ew: e * 2 }); for (const a of [10, 30, 50]) fill(x, E(a, 12 - a * .06, 2.4), '#0f1e34'); });
    const duoi = sprite(-66, -76, 12, 66, k, (x) => { shape(x, P('M6 -10 L-54 -72 L-38 -22 L-46 0 L-38 20 L-54 60 L6 12 Z'), lin(x, -50, -60, 0, 0, '#ff7a4a', '#a81426'), ink, e * 2.2); stroke(x, P('M-46 -58 L-14 -6 M-46 48 L-14 6'), 'rgba(255,225,190,.7)', e * 2); shape(x, E(-4, 0, 11, 14), '#8aa2bc', ink, e * 1.8); });
    const vay = sprite(-64, -14, 14, 52, k, (x) => { shape(x, P('M8 -8 L-14 -10 L-60 44 L-26 38 L12 12 Z'), lin(x, 0, -10, -50, 44, '#e8f2fc', '#4a6482'), ink, e * 2); shape(x, P('M-30 20 L-60 44 L-26 38 Z'), '#ff5a2a', ink, e * 1.4); });
    return (g, t) => {
      const s = S2(t * 5), rung = S2(t * 38) * .8; glow(g, '90,180,255', 0, 0, 170, .42); g.save(); g.translate(0, rung);
      for (const b of [-2, 14]) { const d = 46 + S2(t * 31 + b) * 12; glow(g, '90,200,255', -122 - d * .3, b, 36, .9); g.fillStyle = 'rgba(120,225,255,.85)'; g.beginPath(); g.moveTo(-110, b - 8); g.quadraticCurveTo(-120 - d * .5, b - 6, -118 - d, b); g.quadraticCurveTo(-120 - d * .5, b + 6, -110, b + 8); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-116, b, 13, 4, 0, 0, TAU); g.fill(); }
      at(g, duoi, -104, 4, s * .2, 1, 1); const mo = .1 + Math.abs(S2(t * 2.6)) * .4; at(g, vay, 14, 16, -.15 + s * .1, .8, .8); g.fillStyle = '#5a0a10'; g.beginPath(); g.moveTo(32, 20); g.lineTo(84, 6); g.lineTo(80 - mo * 30, 14 + mo * 62); g.lineTo(36, 32); g.fill(); at(g, ham, 32, 24, mo); put(g, than); at(g, vay, -8, 26, .12 - s * .14);
      const l = 66 + (S2(t * 3) + 1) * 9; glow(g, '255,40,30', l, -21, 26, 1); g.fillStyle = '#ff3a2a'; g.beginPath(); g.ellipse(l, -21, 6, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#ffe8d0'; g.beginPath(); g.arc(l, -21, 2, 0, TAU); g.fill(); g.restore();
    };
  });

  /* ---------- Dê Vàng Đinh Mùi: linh vật năm mới, cưỡi mây ngũ sắc, cổ đeo chuông ---------- */
  BancaArt.add('dedinhmui', (k) => {
    const e = 1.25 / k, ink = '#6a3200', long = ['#fffef0', '#ffe48a', '#e8a020'];
    const may = sprite(-104, -34, 104, 40, k, (x) => { for (const [a, b, r, c] of [[-70, 8, 28, '#ff9ac0'], [70, 8, 28, '#8ad4ff'], [-36, 14, 32, '#ffd27a'], [38, 14, 32, '#b8f09a'], [0, 6, 38, '#ffffff']]) { vol(x, E(a, b, r, r * .72), rad(x, a - 6, b - 12, 2, r * 1.3, '#ffffff', c), { d: 8, edge: ink, ew: e * 1.6, rim: 'rgba(255,255,255,.95)', shade: 'rgba(160,80,140,.28)' }); stroke(x, P(`M${a + r * .4} ${b} a${r * .4} ${r * .3} 0 1 1 ${-r * .5} ${-r * .24}`), 'rgba(190,110,40,.5)', e * 2.4); } });
    const than = sprite(-74, -46, 62, 62, k, (x) => {
      for (const a of [-44, -22, 22, 40]) { shape(x, P(`M${a - 7} 20 L${a - 6} 52 L${a + 7} 52 L${a + 8} 20 Z`), lin(x, 0, 20, 0, 52, long[1], long[2]), ink, e * 1.8); shape(x, P(`M${a - 8} 48 L${a + 9} 48 L${a + 10} 58 L${a - 9} 58 Z`), '#7a4210', ink, e * 1.6); }
      let d = 'M-58 -6'; const n = 16; for (let i = 1; i <= n; i++) { const an = PI + i / n * TAU, X = -4 + C2(an) * 56, Y = -2 + S2(an) * 31, a0 = PI + (i - .5) / n * TAU, X0 = -4 + C2(a0) * 72, Y0 = -2 + S2(a0) * 44; d += ` Q${X0} ${Y0} ${X} ${Y}`; } const p = P(d + ' Z');
      vol(x, p, rad(x, -14, -22, 6, 84, ...long), { d: 12, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.98)', shade: 'rgba(190,100,0,.4)' }); for (let i = 0; i < 13; i++) { const a = -44 + (i * 31) % 84, b = -20 + (i * 17) % 38; stroke(x, P(`M${a} ${b} a6 6 0 1 1 7 6`), 'rgba(190,120,20,.6)', e * 2); }
      shape(x, P('M-66 -14 C-82 -30 -70 -40 -56 -26 Z'), long[1], ink, e * 1.8);
    });
    const dau = sprite(-64, -78, 64, 70, k, (x) => {
      for (const m of [-1, 1]) { const f = (u) => { const a = -1.9 + u * 5; return [m * (22 + C2(a) * 24 * (1 - u * .42) + 8), -34 + S2(a) * 24 * (1 - u * .42)]; }, q = taper(f, (u) => 11 * (1 - u * .72) + 1.4, 26); vol(x, q, lin(x, 0, -64, 0, -8, '#ffe9a8', '#d8861a', '#8a4a08'), { d: 4, edge: ink, ew: e * 1.7, rim: 'rgba(255,255,230,.95)' }); for (let i = 1; i < 12; i++) { const u = i / 13, c = f(u), b = f(u + .02), an = Math.atan2(b[1] - c[1], b[0] - c[0]) + PI / 2, w = 9 * (1 - u * .72); stroke(x, P(`M${c[0] - C2(an) * w} ${c[1] - S2(an) * w} L${c[0] + C2(an) * w} ${c[1] + S2(an) * w}`), 'rgba(110,56,0,.6)', e * 1.5); }
        shape(x, P(`M${m * 28} -4 C${m * 46} -10 ${m * 60} -2 ${m * 60} 10 C${m * 48} 14 ${m * 34} 10 ${m * 26} 6 Z`), lin(x, m * 28, 0, m * 60, 8, long[1], '#ffb0a0'), ink, e * 1.7); }
      const p = P('M-30 -16 C-28 -38 28 -38 30 -16 C32 6 24 34 14 42 C6 48 -6 48 -14 42 C-24 34 -32 6 -30 -16 Z'); shape(x, P('M-9 42 C-10 56 -4 66 0 68 C4 66 10 56 9 42 Z'), '#fffef0', ink, e * 1.7); vol(x, p, rad(x, -4, -14, 4, 62, '#ffffff', '#fff0b8', '#f0b440'), { d: 8, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.98)', shade: 'rgba(200,110,10,.35)' });
      for (const [a, b, r] of [[-14, -32, 11], [2, -37, 13], [17, -31, 11]]) vol(x, E(a, b, r), rad(x, a - 3, b - 4, 1, r * 1.3, ...long), { d: 4, edge: ink, ew: e * 1.6 }); eyes(x, e, 14, -8, 8.6, 10, ['#3a1a00', '#a86a10', '#ffe08a'], '#1a0a00'); for (const m of [-1, 1]) { fill(x, E(m * 20, 8, 7, 4.4), 'rgba(255,110,90,.5)'); fill(x, E(m * 5, 24, 2.6, 2), '#a8502a'); } shape(x, P('M-6 20 Q0 26 6 20 Q4 16 0 16 Q-4 16 -6 20 Z'), '#ff8a7a', ink, e * 1.2); stroke(x, P('M0 26 L0 30 M-10 31 Q0 40 10 31'), ink, e * 2);
    });
    const khan = sprite(-34, -14, 34, 40, k, (x) => { shape(x, P('M-30 -8 C-12 2 12 2 30 -8 L30 4 C12 14 -12 14 -30 4 Z'), lin(x, 0, -8, 0, 12, '#ff4a3a', '#b8101e'), ink, e * 1.8); vol(x, E(0, 20, 13), rad(x, -4, 15, 1, 18, '#fffbd0', '#ffd23f', '#c07a08'), { d: 4, edge: ink, ew: e * 1.6 }); stroke(x, P('M-12 22 L12 22'), ink, e * 1.8); fill(x, E(0, 27, 2.6), ink); });
    return (g, t) => {
      const s = S2(t * 2.4), n = Math.abs(S2(t * 2.4)) * 9; glow(g, '255,220,90', 0, -10, 185, .7 + s * .12); at(g, may, 0, 66, 0, 1 + s * .02, 1 - s * .03); g.save(); g.translate(-10, 6 - n); g.rotate(s * .03); put(g, than); g.restore(); g.save(); g.translate(36, -34 - n * 1.1); g.rotate(S2(t * 2.4 + .6) * .07); g.save(); g.translate(0, 0); at(g, khan, 0, 42, s * .06, .95, .95); put(g, dau); blink(g, t, 14, -8, 8.6, '#fff0b8'); blink(g, t, -14, -8, 8.6, '#fff0b8'); g.restore(); g.restore();
      for (let i = 0; i < 8; i++) { const u = (t * .42 + i / 8) % 1, a = -96 + (i * 53) % 200, b = -112 + u * 190, c = Math.abs(C2(t * 5 + i)); g.globalAlpha = Math.min(1, 4 * u, 4 * (1 - u)); g.fillStyle = '#ffd23f'; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.ellipse(a, b, 7 * c + 1, 7, 0, 0, TAU); g.fill(); g.stroke(); } g.globalAlpha = 1; sparkle(g, t, 9, 110, 96, 12, '#fffbd0', 0, -10);
    };
  });

  /* ---------- Cá Quỷ Núi Lửa: da đá nứt dung nham, mồi lửa trên đầu ---------- */
  BancaArt.add('quylua', (k) => {
    const e = 1.35 / k, ink = '#1a0604', nut = ['M-70 -20 L-46 -8 L-52 14 L-30 22 L-24 44', 'M-46 -8 L-20 -26 L-26 -48', 'M-20 -26 L6 -18 L16 -44 L34 -52', 'M6 -18 L0 6 L-30 22', 'M0 6 L18 18'];
    const than = sprite(-104, -92, 92, 74, k, (x) => {
      for (const [a, b, c, d] of [[-60, -40, -74, -78], [-36, -54, -40, -92], [-6, -62, 2, -96], [22, -62, 38, -88]]) shape(x, P(`M${a - 13} ${b + 10} L${c} ${d} L${a + 14} ${b + 4} Z`), lin(x, c, d, a, b + 8, '#ffe07a', '#ff5a14', '#4a1208'), ink, e * 2);
      const p = P('M-92 0 C-88 -42 -40 -68 8 -64 C52 -60 84 -40 86 -16 C70 -14 50 -8 38 6 C30 18 34 34 48 44 C20 66 -34 66 -64 42 C-82 30 -92 16 -92 0 Z');
      vol(x, p, rad(x, -8, -26, 8, 118, '#8a5a50', '#4a2622', '#170806'), { d: 20, edge: ink, ew: e * 2.4, rim: 'rgba(255,170,110,.9)', shade: 'rgba(10,0,0,.6)', deco: () => { for (let i = 0; i < 22; i++) { const a = -84 + (i * 41) % 158, b = -56 + (i * 29) % 108; fill(x, P(`M${a} ${b} l12 -5 l9 8 l-6 11 l-13 -2 Z`), i % 2 ? 'rgba(255,190,150,.1)' : 'rgba(0,0,0,.2)'); } for (const d of nut) { stroke(x, P(d), 'rgba(255,70,0,.55)', e * 9); stroke(x, P(d), '#ff8a1a', e * 5); stroke(x, P(d), '#fff0a0', e * 2); } } });
      shape(x, P('M86 -16 C70 -14 50 -8 38 6 C30 18 34 34 48 44 C46 24 58 6 86 -2 Z'), '#5a0a04', ink, e * 1.4); for (let i = 0; i < 6; i++) { const u = i / 5, a = 80 - u * 42, b = -14 + u * u * 22 + u * 2; shape(x, P(`M${a + 5} ${b - 3} L${a + 1} ${b + 22 - (i % 2) * 7} L${a - 5} ${b + 1} Z`), '#fff4d8', ink, e); }
      eye(x, 34, -30, 16, '#ff3a00', '#fff08a'); shape(x, P('M14 -48 L56 -40 L52 -32 L16 -36 Z'), '#2a100c', ink, e * 1.4);
    });
    const ham = sprite(-26, -34, 72, 50, k, (x) => { for (let i = 0; i < 6; i++) { const a = 2 + i * 11; shape(x, P(`M${a} 6 L${a + 4} ${-26 + (i % 2) * 9} L${a + 10} 5 Z`), '#fff4d8', ink, e); } const p = P('M-20 -6 C4 4 40 10 64 -4 C76 8 58 36 24 44 C-4 48 -24 20 -20 -6 Z'); vol(x, p, lin(x, 0, 0, 0, 44, '#7a4a40', '#2a100c'), { d: 10, edge: ink, ew: e * 2.2, rim: 'rgba(255,160,100,.85)', deco: () => { for (const d of ['M-8 20 L14 24 L22 40', 'M14 24 L36 16 L52 20']) { stroke(x, P(d), '#ff7a14', e * 5); stroke(x, P(d), '#fff0a0', e * 1.8); } } }); });
    const duoi = sprite(-72, -52, 12, 52, k, (x) => { fin(x, P('M8 -10 C-20 -18 -40 -48 -68 -46 L-54 -22 L-66 0 L-54 22 L-68 46 C-40 48 -20 18 8 10 Z'), [6, 0], [-64, 0], '#ff7a1a', '#7a1204', [[-64, -42], [-60, 0], [-64, 42]], ink, e * 2, 'rgba(255,235,140,.85)'); }), vay = paddle(k, 46, 24, '#ff8a2a', '#5a1006', ink);
    return (g, t) => {
      const s = S2(t * 3), h = .75 + S2(t * 4.3) * .25; glow(g, '255,90,20', -4, 0, 180, .72 * h + .1); at(g, duoi, -84, 4, s * .32); const mx = 92 + S2(t * 1.7) * 8, my = -88 + S2(t * 2.3) * 8; g.lineCap = 'round'; for (const [c, w] of [[ink, 9], ['#7a3a28', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(18, -58); g.bezierCurveTo(26, -110, 70, -122, mx, my); g.stroke(); }
      glow(g, '255,170,40', mx, my, 62, 1); for (let i = 0; i < 3; i++) { const z = 1 - i * .28, l = S2(t * 9 + i) * 3; g.fillStyle = ['#ff4a0a', '#ffb020', '#fffbd0'][i]; g.beginPath(); g.moveTo(mx - 13 * z, my + 6); g.quadraticCurveTo(mx - 11 * z, my - 10 * z, mx + l, my - 27 * z); g.quadraticCurveTo(mx + 12 * z, my - 8 * z, mx + 13 * z, my + 6); g.quadraticCurveTo(mx, my + 20 * z, mx - 13 * z, my + 6); g.fill(); }
      const mo = .06 + Math.max(0, S2(t * 2.1)) * .42; g.fillStyle = '#4a0804'; g.beginPath(); g.moveTo(30, 6); g.lineTo(82, -8); g.lineTo(76, 34 + mo * 40); g.lineTo(34, 46); g.fill(); if (mo > .2) glow(g, '255,120,20', 62, 22, 34, mo * 2); at(g, ham, 22, 34, mo); put(g, than); blink(g, t, 34, -30, 16, '#4a2622'); at(g, vay, -14, 26, .4 + s * .4);
      for (let i = 0; i < 10; i++) { const u = (t * .7 + i / 10) % 1, a = -70 + (i * 47) % 140; g.globalAlpha = 1 - u; g.fillStyle = i % 2 ? '#ffd23f' : '#ff6a1a'; g.beginPath(); g.arc(a + S2(t * 3 + i) * 8, -40 - u * 86, 3.6 * (1 - u) + 1, 0, TAU); g.fill(); } g.globalAlpha = 1;
    };
  });

  /* ---------- Cá Voi Pháo Hoa: lưng thắp đèn, vòi phun pháo hoa mừng năm 2027 ---------- */
  BancaArt.add('voiphao', (k) => {
    const e = 1.3 / k, ink = '#0a1a4a';
    const than = sprite(-132, -66, 112, 68, k, (x) => { const p = P('M104 0 C104 -36 58 -58 6 -56 C-44 -54 -86 -26 -126 -10 C-122 0 -118 4 -112 6 C-72 24 -40 52 14 58 C66 62 104 36 104 0 Z');
      vol(x, p, lin(x, 0, -56, 0, 60, '#8ab8ff', [.4, '#3a66d8'], '#16287a'), { d: 20, edge: ink, ew: e * 2.2, rim: 'rgba(235,245,255,.98)', deco: () => { fill(x, P('M112 10 C70 22 10 22 -50 26 C-10 60 60 74 112 40 Z'), lin(x, 0, 12, 0, 60, '#ffffff', '#b8d4f8')); for (let i = 0; i < 7; i++) stroke(x, P(`M${98 - i * 4} ${20 + i * 5} C50 ${30 + i * 5} 10 ${30 + i * 4.4} ${-34 + i * 8} ${28 + i * 4}`), 'rgba(50,90,170,.45)', e * 2); for (let i = 0; i < 16; i++) fill(x, P(`M${-96 + (i * 43) % 170} ${-40 + (i * 19) % 44} l2 -5 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 Z`), 'rgba(255,240,150,.65)'); } });
      gloss(x, p, 24, -44, 50, 8, .95, .06); eye(x, 66, -10, 11, '#3a8aff', '#d8f0ff'); fill(x, E(56, 8, 9, 5), 'rgba(255,120,150,.55)'); stroke(x, P('M102 8 C86 20 72 18 62 10'), ink, e * 3);
      shape(x, P('M22 -56 L-6 -55 C-14 -20 -14 26 -4 56 L22 58 C12 26 12 -20 22 -56 Z'), lin(x, -10, 0, 20, 0, '#b8101e', '#ff4a3a', '#b8101e'), '#5a0408', e * 1.8); x.font = '900 25px "Segoe UI",Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(6, 0); x.rotate(-PI / 2); x.lineWidth = 5; x.strokeStyle = '#5a0408'; x.strokeText('2027', 0, 0); x.fillStyle = '#ffe27a'; x.fillText('2027', 0, 0); x.restore(); });
    const duoi = sprite(-66, -60, 14, 60, k, (x) => { vol(x, P('M10 -9 C-10 -12 -22 -50 -60 -54 C-52 -30 -44 -14 -34 0 C-44 14 -52 30 -60 54 C-22 50 -10 12 10 9 Z'), lin(x, 0, 0, -60, 0, '#3a66d8', '#16287a'), { d: 7, edge: ink, ew: e * 2 }); }), vay = paddle(k, 66, 26, '#5a8af0', '#16287a', ink);
    const nong = sprite(-22, -30, 22, 10, k, (x) => { shape(x, P('M-15 6 L-12 -26 L12 -26 L15 6 Z'), lin(x, -15, 0, 15, 0, '#d8901a', '#fff0a0', '#c07a08'), '#5a2a00', e * 1.8); shape(x, P('M-15 -28 h30 v7 h-30 Z'), '#ff4a3a', '#5a2a00', e * 1.6); });
    const MAU = ['255,90,110', '255,220,80', '110,230,255', '150,255,130', '225,130,255'];
    return (g, t) => {
      const s = S2(t * 2.4); glow(g, '110,150,255', 0, 0, 180, .42);
      for (let i = 0; i < 4; i++) { const c = t * .62 + i / 4, u = c % 1, j = Math.floor(c) + i * 3, x0 = 40, tx = 40 + ((j * 53) % 170 - 95), ty = -118 - (j * 37) % 56, m = MAU[j % 5]; if (u < .35) { const q = u / .35; g.fillStyle = `rgba(${m},.95)`; g.beginPath(); g.arc(x0 + (tx - x0) * q, -66 + (ty + 66) * q, 3.6, 0, TAU); g.fill(); glow(g, m, x0 + (tx - x0) * q, -66 + (ty + 66) * q, 16, .8); } else { const q = (u - .35) / .65, r = 40 * (1 - (1 - q) * (1 - q)); glow(g, m, tx, ty, 34 * (1 - q) + 6, 1 - q); g.globalAlpha = 1 - q; g.fillStyle = `rgb(${m})`; for (let n = 0; n < 14; n++) { const a = n / 14 * TAU + j; g.beginPath(); g.arc(tx + C2(a) * r, ty + S2(a) * r + q * q * 14, 3.4 * (1 - q * .6), 0, TAU); g.fill(); } g.globalAlpha = 1; } }
      at(g, duoi, -122, -4 + s * 10, s * .3, 1, .72 + Math.abs(s) * .3); at(g, vay, 34, 24, .7 + s * .3, .8, .8); at(g, nong, 40, -48, .05); wave(g, than, t, 18, 2.4, 30, 2.4, 12); blink(g, t, 66, -10, 11, '#3a66d8'); at(g, vay, 24, 36, -.1 - s * .4);
      g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.moveTo(92, -34); g.quadraticCurveTo(10, -94, -96, -26); g.stroke(); for (let i = 0; i < 7; i++) { const u = (i + .5) / 7, v = 1 - u, a = 92 * v * v + 20 * v * u - 96 * u * u, b = -34 * v * v - 188 * v * u - 26 * u * u; g.fillStyle = `rgb(${MAU[i % 5]})`; g.beginPath(); g.arc(a, b + 5, 5, 0, TAU); g.fill(); glow(g, MAU[i % 5], a, b + 5, 17, .5 + S2(t * 5 + i * 1.7) * .4); }
    };
  });
})();
