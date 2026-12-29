'use strict';
/* BẮN CÁ, PHẦN HAI (v7.56): sáu nhân vật mới và bốn cảnh bể. Dùng chung đồ nghề vẽ với banca-art.js (BancaArt.kit), hệ đơn vị r = 100, mặt quay về +X. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, inner, gloss, vol, fin, scales, eye, blink, wave, bend, bez, taper, glow, sparkle, paddle, TAU, PI, branch, rock, anemone, seeded } = BancaArt.kit;

  /* ---------- cá heo ---------- */
  BancaArt.add('caheo', (k) => {
    const e = 1.3 / k, edge = '#0c2c50', B = P('M150 2 C146 -4 128 -8 112 -12 C98 -44 50 -58 4 -52 C-46 -46 -86 -20 -124 -8 L-124 8 C-80 18 -40 40 10 42 C60 44 92 30 112 14 C130 14 146 10 150 2 Z');
    const s = sprite(-186, -112, 158, 76, k, (x) => {
      fin(x, P('M-112 -6 C-134 -26 -152 -48 -178 -50 C-172 -30 -156 -14 -142 0 C-156 14 -172 30 -178 50 C-152 48 -134 26 -112 6 Z'), [-112, 0], [-176, 0], '#3f8fd0', '#1a4f8c', [[-172, -44], [-150, 0], [-172, 44]], edge, e * 1.2);
      fin(x, P('M18 -48 C6 -76 -12 -98 -40 -106 C-34 -82 -34 -62 -44 -42 Z'), [-6, -46], [-36, -102], '#3f8fd0', '#1a4f8c', [[-36, -100], [-22, -86]], edge, e * 1.2);
      vol(x, B, lin(x, 0, -54, 0, 44, '#2166b0', [.4, '#5aa8e6'], [.62, '#a8dcff'], '#ffffff'), { d: 22, edge, ew: e * 1.5, deco: () => { fill(x, P('M156 4 C120 16 84 12 40 10 C-10 8 -60 14 -128 2 L-128 70 L156 70 Z'), lin(x, 0, 8, 0, 46, '#ffffff', '#c4dcf0')); } });
      gloss(x, B, 20, -34, 74, 12, .85, -.02); stroke(x, P('M148 3 C132 10 116 10 98 4 q-6 -3 -8 -8'), edge, e * 1.4);
      fill(x, E(78, 6, 13, 8), 'rgba(255,130,160,.4)'); eye(x, 82, -13, 13, '#1d5fc0', '#9ae4ff'); stroke(x, P('M68 -28 Q80 -34 92 -27'), edge, e * 1.4);
    });
    const fl = sprite(-60, -12, 20, 62, k, (x) => fin(x, P('M12 -6 C-2 20 -26 46 -54 56 C-40 32 -38 14 -30 -6 Z'), [0, -4], [-48, 52], '#4a98d8', '#1a4f8c', [[-50, 52], [-38, 28]], edge, e));
    return (g, t) => { g.save(); g.rotate(Math.sin(t * 2.2) * .1); wave(g, s, t, 26, 5, 30, 2.4, 12); at(g, fl, 34, 26, Math.sin(t * 5) * .25); blink(g, t, 82, -13, 13, '#4a98d8'); g.restore(); };
  });

  /* ---------- cá rồng vàng (kim long) ---------- */
  BancaArt.add('kimlong', (k) => {
    const e = 1.3 / k, edge = '#6a2c00', B = P('M136 -22 C108 -44 40 -48 -20 -42 C-64 -38 -96 -22 -118 -12 L-118 14 C-96 26 -60 44 -10 48 C50 52 100 38 128 6 C134 -2 140 -14 136 -22 Z');
    const s = sprite(-196, -92, 150, 96, k, (x) => {
      const f = (d, a, b, r) => fin(x, P(d), a, b, '#ff7a1a', '#ffd94a', r, edge, e * 1.2);
      f('M-108 -10 C-132 -34 -166 -44 -186 -36 C-192 -12 -192 14 -186 38 C-164 46 -132 36 -108 12 Z', [-108, 0], [-186, 0], [[-184, -30], [-190, -8], [-190, 12], [-184, 32]]);
      f('M-22 -40 C-44 -72 -86 -84 -112 -66 C-104 -48 -100 -34 -96 -20 Z', [-50, -36], [-100, -68], [[-104, -62], [-80, -74], [-56, -66]]); f('M-6 46 C-34 76 -80 84 -108 66 C-100 48 -98 34 -94 22 Z', [-40, 40], [-96, 68], [[-100, 62], [-76, 74], [-46, 66]]);
      vol(x, B, lin(x, 0, -46, 0, 50, '#a84a00', [.3, '#ffae1c'], [.6, '#ffe05a'], '#fff4b8'), { d: 20, edge, ew: e * 1.5, deco: () => scales(x, null, -110, 78, -40, 44, 30, 'rgba(150,60,0,.6)', 'rgba(255,255,220,.95)') });
      shape(x, P('M136 -22 C108 -42 88 -42 74 -40 C62 -14 66 20 82 34 C104 28 124 12 130 2 Z'), lin(x, 0, -42, 0, 34, '#d87a08', '#ffd040', '#fff0a8'), 'rgba(110,44,0,.7)', e); gloss(x, B, 20, -28, 80, 9, .9, .02);
      stroke(x, P('M136 -20 C126 -8 116 0 100 6'), edge, e * 1.5); eye(x, 104, -18, 13, '#d3202c', '#ffb060');
    });
    const fl = paddle(k, 64, 18, '#ff8a1a', '#ffe27a', edge);
    return (g, t) => { glow(g, '255,200,60', 0, 0, 170, .35 + Math.sin(t * 3) * .1); wave(g, s, t, 30, 4.4, 30, 3.2, 13); at(g, fl, 62, 22, -.3 + Math.sin(t * 5) * .35);
      g.lineCap = 'round'; g.strokeStyle = '#c86a08'; g.lineWidth = 3.4; for (const q of [0, 1]) { g.beginPath(); g.moveTo(130, -4 + q * 4); g.quadraticCurveTo(152, 6 + q * 8 + Math.sin(t * 4 + q) * 5, 164, 22 + q * 12 + Math.sin(t * 4 + q + 1) * 9); g.stroke(); } sparkle(g, t, 4, 110, 44, 12); };
  });

  /* ---------- trùm: cá đèn lồng vực thẳm ---------- */
  BancaArt.add('denlong', (k) => {
    const e = 1.2 / k, edge = '#0a0418';
    const B = P('M88 -46 C50 -92 -30 -90 -74 -46 C-94 -28 -108 -18 -124 -10 L-124 12 C-106 24 -92 38 -72 56 C-34 92 40 88 74 54 L40 26 L96 -20 Z');
    const s = sprite(-178, -118, 112, 104, k, (x) => {
      const f = (d, a, b, r) => fin(x, P(d), a, b, '#4a2a8a', '#c050c0', r, edge, e * 1.4, 'rgba(255,170,255,.45)');
      f('M-114 -10 C-136 -34 -158 -46 -172 -42 L-158 -18 L-174 -2 L-158 16 L-172 44 C-150 44 -134 30 -114 12 Z', [-114, 0], [-172, 0], [[-168, -38], [-158, -16], [-172, 0], [-168, 38]]);
      f('M-10 -78 L-26 -112 L-40 -84 L-60 -104 L-66 -72 L-90 -78 L-82 -44 Z', [-30, -64], [-60, -104], [[-26, -108], [-60, -100], [-88, -76]]);
      vol(x, B, lin(x, 0, -84, 0, 84, '#2c1a5c', [.45, '#4a3a98'], '#7a3a8a'), { d: 28, rim: 'rgba(170,150,255,.75)', shade: 'rgba(4,0,24,.7)', edge, ew: e * 1.8, deco: () => {
        for (const [a, b, r] of [[-60, -20, 9], [-36, -46, 7], [-80, 8, 6], [-22, 60, 8], [6, -62, 6], [-50, 34, 7], [-10, -26, 5]]) { fill(x, E(a, b, r * 2.2), rad(x, a, b, 0, r * 2.2, 'rgba(90,255,230,.85)', 'rgba(60,200,220,0)')); fill(x, E(a, b, r * .6), '#d8fffa'); }
        for (const [a, b] of [[-90, -6], [-40, 6], [-66, 48], [24, 66], [30, -70]]) fill(x, E(a, b, 6, 4), 'rgba(20,6,50,.5)'); } });
      // họng
      shape(x, P('M94 -34 C56 -30 22 -10 16 14 C22 42 48 60 78 52 C60 30 64 -8 94 -34 Z'), rad(x, 46, 14, 4, 60, '#ff5a7a', '#8a0c3a', '#1c0214'), edge, e * 1.6);
      stroke(x, P('M96 -40 C54 -36 16 -14 10 14'), '#8a78d8', e * 3); gloss(x, B, -10, -58, 48, 12, .55, .1); eye(x, 40, -48, 22, '#ffe000', '#fffbd0'); stroke(x, P('M16 -72 Q42 -76 66 -58'), edge, e * 4);
      for (let i = 0; i < 8; i++) { const u = i / 7, a = 90 - u * 70, b = -34 + u * u * 44 + u * 4, l = 24 - Math.abs(u - .4) * 16; shape(x, P(`M${a} ${b} L${a - 3} ${b + l} L${a - 9} ${b + 4} Z`), '#f4fff0', '#58506a', e * .7); }
    });
    const jaw = sprite(-16, -40, 92, 52, k, (x) => {
      const J = P('M-10 -10 C-4 20 40 38 84 0 C84 26 48 50 10 44 C-10 38 -16 12 -10 -10 Z'); for (let i = 0; i < 8; i++) { const u = i / 7, a = 4 + u * 74, b = 14 + Math.sin(u * PI) * 9 - u * 6, l = 28 - Math.abs(u - .55) * 18; shape(x, P(`M${a - 4} ${b + 4} L${a + 1} ${b - l} L${a + 7} ${b + 3} Z`), '#f4fff0', '#58506a', e * .7); }
      vol(x, J, lin(x, 0, 0, 0, 46, '#5a3a9a', '#2c1650'), { d: 12, edge, ew: e * 1.6, rim: 'rgba(170,150,255,.8)' });
    });
    const fl = paddle(k, 54, 26, '#5a34a0', '#d060c8', edge);
    return (g, t) => {
      const o = .05 + Math.max(0, Math.sin(t * 1.7)) * .3, lx = 118 + Math.sin(t * 1.6) * 8, ly = -112 + Math.sin(t * 2.3) * 9; glow(g, '120,80,255', 0, 0, 180, .5);
      g.lineCap = 'round'; for (const [c, w] of [[edge, 9], ['#6a4ab8', 5.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(4, -82); g.bezierCurveTo(10, -156, 84, -170, lx, ly); g.stroke(); }
      wave(g, s, t, 22, 4, 10, 2.6, 11); at(g, jaw, 14, 26, o); at(g, fl, -22, 30, -.4 + Math.sin(t * 4) * .4); blink(g, t, 40, -48, 22, '#4a3a98');
      glow(g, '255,230,120', lx, ly, 100 + Math.sin(t * 5) * 14, 1); g.fillStyle = '#fff8c8'; g.strokeStyle = '#d89a20'; g.lineWidth = 3; g.beginPath(); g.ellipse(lx, ly + 6, 16, 19, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#d3202c'; g.fillRect(lx - 9, ly - 16, 18, 6); g.fillRect(lx - 9, ly + 22, 18, 5);
    };
  });

  /* ---------- trùm: Cua Hoàng Đế ---------- */
  BancaArt.add('cuavua', (k) => {
    const e = 1.2 / k, edge = '#4a0610', RED = (x, a, b) => lin(x, 0, a, 0, b, '#ff8a4a', [.4, '#e8242e'], '#7a0a1e');
    const claw = sprite(-22, -74, 104, 62, k, (x) => { const top = P('M-14 -10 C-16 -52 30 -76 92 -56 C74 -46 62 -34 56 -20 C46 -12 30 -10 16 -12 L10 14 Z'), body = P('M-16 -14 C10 -26 40 -14 56 4 C70 14 86 16 96 12 C88 44 40 60 8 46 C-14 36 -24 8 -16 -14 Z');
      vol(x, body, RED(x, -20, 56), { d: 15, edge, ew: e * 1.8 }); vol(x, top, RED(x, -74, 14), { d: 13, edge, ew: e * 1.8 }); for (let i = 0; i < 5; i++) { shape(x, E(26 + i * 12, -10 + i * -5 + (i > 2 ? -4 : 0), 5, 4), '#fff2d8', '#a8704a', e * .7); shape(x, E(34 + i * 11, 4 + i * 2, 5, 4), '#fff2d8', '#a8704a', e * .7); }
      for (const [a, b] of [[4, -44], [26, -62], [54, -64], [2, 40], [34, 50]]) shape(x, P(`M${a - 7} ${b + 6} L${a} ${b - 12} L${a + 8} ${b + 5} Z`), '#ffd23f', '#8a4a00', e); gloss(x, body, 14, 0, 22, 7, .8, .3); });
    const s = sprite(-104, -96, 104, 74, k, (x) => {
      const B = P('M-92 0 C-96 -48 -46 -72 0 -72 C46 -72 96 -48 92 0 C88 44 44 66 0 66 C-44 66 -88 44 -92 0 Z'); for (let i = 0; i < 9; i++) { const a = PI + (i + .5) / 9 * PI, cx = Math.cos(a) * 88, cy = Math.sin(a) * 66; shape(x, P(`M${cx - 9} ${cy + 8} L${cx * 1.17} ${cy * 1.26} L${cx + 9} ${cy + 8} Z`), lin(x, 0, cy - 16, 0, cy + 8, '#fff0a0', '#e89a10'), '#8a4a00', e); }
      vol(x, B, rad(x, -10, -30, 6, 120, '#ff9a5a', '#e8242e', '#86091e'), { d: 26, edge, ew: e * 2, deco: () => { for (const [a, b, r] of [[-58, -20, 9], [58, -20, 9], [-34, -48, 7], [34, -48, 7], [0, -54, 8], [-70, 8, 6], [70, 8, 6]]) fill(x, E(a, b, r, r * .8), rad(x, a - 2, b - 2, 0, r, '#ffe27a', 'rgba(255,150,60,.2)')); fill(x, P('M-100 26 C-50 44 50 44 100 26 L100 90 L-100 90 Z'), 'rgba(255,220,180,.85)'); } });
      gloss(x, B, -18, -50, 52, 11, .8); stroke(x, P('M-26 34 Q0 50 26 34'), edge, e * 3); for (const a of [-1, 1]) { fill(x, E(a * 44, 24, 12, 7), 'rgba(255,120,120,.55)'); shape(x, P(`M${a * 12} 39 l${a * 4} 12 l${a * 6} -14 Z`), '#fff', edge, e); }
    });
    const crown = sprite(-46, -52, 46, 12, k, (x) => { const C = P('M-38 6 L-44 -30 L-22 -14 L0 -46 L22 -14 L44 -30 L38 6 Z'); vol(x, C, lin(x, 0, -46, 0, 8, '#fff6a0', '#ffc21a', '#b06a00'), { d: 8, edge: '#7a4600', ew: e * 1.6 }); for (const [a, b, c] of [[-20, -3, '#38d0ff'], [0, -5, '#ff3a5a'], [20, -3, '#38d0ff'], [-44, -31, '#fff'], [0, -47, '#fff'], [44, -31, '#fff']]) shape(x, E(a, b, 5.4), rad(x, a - 1.5, b - 1.5, 0, 6, '#fff', c), '#7a4600', e * .8); });
    return (g, t) => {
      glow(g, '255,90,50', 0, 0, 175, .4); g.lineCap = g.lineJoin = 'round'; const bob = Math.sin(t * 3) * 4;
      for (const m of [-1, 1]) for (let i = 0; i < 4; i++) { const q = Math.sin(t * 7 + i * 1.6 + (m > 0 ? 1.5 : 0)), ax = m * (62 + i * 6), ay = 8 + i * 14 + bob, bx = m * (104 + i * 6), by = -8 + i * 22 + q * 8, cx = m * (126 - i * 5) + q * 4, cy = 46 + i * 14; for (const [c, w] of [[edge, 15 - i], ['#e8323a', 10 - i]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(cx, cy); g.stroke(); } }
      for (const m of [-1, 1]) { const q = Math.sin(t * 2.4 + m), ax = m * 78, ay = -14 + bob, bx = m * 116, by = -40 + q * 6; for (const [c, w] of [[edge, 28], ['#e8323a', 21]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } g.save(); g.translate(bx, by); g.scale(m * .92, .92); g.rotate(-1.15 + q * .16); put(g, claw); g.restore(); }
      g.save(); g.translate(0, bob); for (const m of [-1, 1]) { const ex = m * 30 + Math.sin(t * 2) * 3; g.strokeStyle = edge; g.lineWidth = 12; g.beginPath(); g.moveTo(m * 26, -52); g.lineTo(ex, -82); g.stroke(); g.strokeStyle = '#e8323a'; g.lineWidth = 7.5; g.stroke(); }
      put(g, s); at(g, crown, 0, -66, Math.sin(t * 1.8) * .04); for (const m of [-1, 1]) { const ex = m * 34 + Math.sin(t * 2) * 3, ey = -84 + (m > 0 ? 2 : 0); g.fillStyle = '#fff'; g.strokeStyle = edge; g.lineWidth = 3; g.beginPath(); g.arc(ex, ey, 15, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1a0408'; g.beginPath(); g.arc(ex + 4 + Math.sin(t) * 3, ey + 1, 7.5, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 7, ey - 3, 2.8, 0, TAU); g.fill(); g.strokeStyle = edge; g.lineWidth = 5; g.beginPath(); g.moveTo(ex - m * 15, ey - 11); g.lineTo(ex + m * 14, ey - 19); g.stroke(); }
      g.restore(); sparkle(g, t, 5, 110, 80, 13, '#ffe27a', 0, -20);
    };
  });

  /* ---------- trùm: Thần Kim Quy ngậm gươm ---------- */
  BancaArt.add('kimquy', (k) => {
    const e = 1.2 / k, edge = '#3c2400', skin = (x, a, b) => lin(x, 0, a, 0, b, '#f4e88a', '#9cc04a', '#4a7a28');
    const shell = sprite(-104, -88, 92, 50, k, (x) => { const B = P('M-96 24 C-94 -46 -44 -82 2 -80 C48 -78 82 -40 84 18 C60 36 -60 42 -96 24 Z'); vol(x, B, rad(x, -14, -46, 6, 120, '#fff6a8', '#ffc21a', '#a85a00'), { d: 24, edge, ew: e * 2, deco: () => { const hex = (cx, cy, r) => { const p = new Path2D(); for (let i = 0; i < 6; i++) p[i ? 'lineTo' : 'moveTo'](cx + Math.cos(i * TAU / 6) * r, cy + Math.sin(i * TAU / 6) * r * .82); p.closePath(); shape(x, p, rad(x, cx - 4, cy - 6, 2, r, 'rgba(255,250,190,.95)', 'rgba(224,130,10,.45)'), '#8a4a00', e * 1.6); }; for (const [a, b, r] of [[-4, -40, 26], [-48, -26, 24], [40, -26, 24], [-74, 8, 20], [-28, 6, 24], [18, 6, 24], [62, 8, 20]]) hex(a, b, r); } });
      shape(x, P('M-100 22 C-60 42 50 40 88 16 C88 30 74 38 40 44 C-10 50 -76 46 -100 34 Z'), lin(x, 0, 18, 0, 48, '#ffe27a', '#b06a08'), edge, e * 1.6); gloss(x, B, -20, -62, 44, 10, .95, -.05); });
    const head = sprite(-62, -52, 66, 56, k, (x) => { const H = P('M-56 28 C-44 -4 -30 -40 8 -44 C40 -46 60 -24 58 -4 C56 16 36 24 12 26 C-8 30 -22 44 -36 50 Z'); vol(x, H, skin(x, -46, 48), { d: 14, edge, ew: e * 1.8, deco: () => { for (const [a, b, r] of [[-28, 14, 6], [-16, 30, 5], [-38, 34, 5], [-10, -30, 5]]) fill(x, E(a, b, r), 'rgba(60,110,30,.4)'); } }); stroke(x, P('M58 4 C44 12 30 12 16 6'), edge, e * 2); eye(x, 24, -18, 12.5, '#7a4a08', '#ffe27a'); stroke(x, P('M4 -32 Q22 -44 42 -32'), '#fff', e * 6); fill(x, E(4, 4, 8, 5), 'rgba(255,120,90,.45)'); fill(x, E(52, -14, 2), edge); });
    const leg = sprite(-64, -16, 26, 40, k, (x) => vol(x, P('M18 -10 C-6 -16 -40 -4 -58 22 C-52 34 -36 36 -22 28 C-4 26 16 20 20 6 Z'), skin(x, -14, 36), { d: 9, edge, ew: e * 1.6, deco: () => { for (const [a, b] of [[-30, 8], [-14, 2], [-10, 14], [2, 4]]) fill(x, E(a, b, 4.5), 'rgba(60,110,30,.45)'); } }));
    const sword = sprite(-40, -16, 132, 16, k, (x) => { shape(x, P('M8 -6 L112 -5 L126 0 L112 5 L8 6 Z'), lin(x, 0, -6, 0, 6, '#ffffff', '#bfe8ff', '#6aa0c8'), '#1c4468', e * 1.2); stroke(x, P('M12 0 H110'), 'rgba(40,90,140,.6)', e); shape(x, P('M2 -14 L10 -10 L10 10 L2 14 Z'), '#ffc21a', '#7a4600', e); shape(x, P('M-28 -4 L2 -5 L2 5 L-28 4 Z'), '#c1272d', '#4a0610', e); shape(x, E(-31, 0, 6), '#ffc21a', '#7a4600', e); });
    return (g, t) => {
      const q = Math.sin(t * 2.6), bob = Math.sin(t * 1.6) * 5; glow(g, '255,215,90', 0, 0, 185, .5 + Math.sin(t * 2) * .1); g.save(); g.translate(-6, bob);
      at(g, leg, -58, 26, -.5 - q * .4, .85); at(g, leg, 46, 28, -.2 + q * .5, .9); g.fillStyle = '#8aa83c'; g.strokeStyle = edge; g.lineWidth = 3; g.beginPath(); g.moveTo(-90, 20); g.quadraticCurveTo(-116, 18 + q * 6, -126, 34 + q * 8); g.quadraticCurveTo(-104, 36, -86, 32); g.fill(); g.stroke();
      const hx = 92, hy = -20 + q * 4; g.save(); g.translate(hx, hy); g.rotate(-.08 + q * .05); at(g, sword, 44, 12, -.42, .92); put(g, head); g.strokeStyle = '#f6fbff'; g.lineWidth = 4.4; g.lineCap = 'round'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(14 + i * 7, 22 - i); g.quadraticCurveTo(8 + i * 6 + q * 4, 44, -4 + i * 7 + Math.sin(t * 2.6 - 1 + i * .3) * 9, 62 - i * 3); g.stroke(); } blink(g, t, 24, -18, 12.5, '#c8d870'); g.restore();
      put(g, shell); at(g, leg, -40, 34, -.3 + q * .45, 1.05); at(g, leg, 60, 32, .1 - q * .55, 1.1); sparkle(g, t, 6, 120, 80, 14, '#fff6c0'); g.restore();
    };
  });

  /* ---------- trùm: Công chúa Thuỷ Cung ngồi vỏ trai ---------- */
  BancaArt.add('congchua', (k) => {
    const e = 1.2 / k, edge = '#6a1450';
    const fan = sprite(-108, -128, 108, 30, k, (x) => { // nửa vỏ trai dựng sau lưng
      const p = new Path2D(), N = 9; p.moveTo(-30, 20); for (let i = 0; i <= N; i++) { const a = PI + i / N * PI, b = PI + (i + .5) / N * PI, X = Math.cos(a) * 98, Y = 6 + Math.sin(a) * 112; if (!i) p.lineTo(X, Y); else { const c = PI + (i - .5) / N * PI; p.quadraticCurveTo(Math.cos(c) * 112, 6 + Math.sin(c) * 128, X, Y); } } p.lineTo(30, 20); p.closePath();
      vol(x, p, rad(x, 0, 16, 10, 130, '#fffaf0', '#ffd0e0', '#ff8ab8', '#c84a90'), { d: 14, edge, ew: e * 2, deco: () => { for (let i = 1; i < N; i++) { const a = PI + i / N * PI; stroke(x, P(`M${Math.cos(a) * 12} 14 L${Math.cos(a) * 98} ${6 + Math.sin(a) * 112}`), 'rgba(190,50,120,.5)', e * 2.4); stroke(x, P(`M${Math.cos(a) * 12 + 3} 14 L${Math.cos(a) * 98 + 4} ${6 + Math.sin(a) * 112}`), 'rgba(255,255,255,.75)', e * 1.4); } } }); });
    const bowl = sprite(-112, -22, 112, 66, k, (x) => { const p = P('M-104 -8 C-96 -16 -80 -4 -66 -12 C-50 -4 -36 -14 -20 -6 C-6 -14 8 -14 20 -6 C36 -14 50 -4 66 -12 C80 -4 96 -16 104 -8 C98 38 50 60 0 60 C-50 60 -98 38 -104 -8 Z'); vol(x, p, lin(x, 0, -14, 0, 60, '#fff0f6', '#ffa8cc', '#c04a94'), { d: 15, edge, ew: e * 2, deco: () => { for (let i = -3; i <= 3; i++) stroke(x, P(`M${i * 27} -10 Q${i * 21} 30 ${i * 7} 62`), 'rgba(180,50,120,.45)', e * 2.2); } }); gloss(x, p, -40, 6, 30, 7, .85, .2); });
    const body = sprite(-52, -50, 52, 56, k, (x) => { // áo nhật bình
      const p = P('M-16 -42 C-6 -46 8 -46 18 -42 C36 -36 44 -16 48 10 L38 16 C46 30 50 42 46 50 C16 58 -16 58 -46 50 C-50 40 -46 28 -38 16 L-48 10 C-44 -16 -34 -36 -16 -42 Z');
      vol(x, p, lin(x, 0, -44, 0, 54, '#ff6a5a', '#e0203c', '#96123a'), { d: 12, edge: '#5a0620', ew: e * 1.8, deco: () => { for (const [a, b] of [[-26, -8], [26, -8], [-28, 34], [28, 34], [0, 42]]) { fill(x, E(a, b, 9), 'rgba(255,215,90,.95)'); fill(x, E(a, b, 5.4), '#e0203c'); fill(x, E(a, b, 2.6), '#ffe9a0'); } } });
      shape(x, P('M-12 -44 L14 -44 L14 6 L-12 6 Z'), lin(x, -12, 0, 14, 0, '#2a9ad0', '#8ae4ff', '#2a9ad0'), '#ffd23f', e * 2.4); for (const [c, w] of [['#ffd23f', 6], ['#3fc08a', 3]]) stroke(x, P('M-46 12 Q-40 18 -34 18 M46 12 Q40 18 34 18'), c, e * w); shape(x, E(1, -14, 6), rad(x, -1, -16, 0, 7, '#fff', '#ffb0d8'), '#b07010', e); });
    const head = sprite(-54, -64, 54, 40, k * 1.4, (x) => {
      const hair = P('M-34 26 C-50 -8 -40 -44 0 -46 C40 -44 50 -8 34 26 C22 34 -22 34 -34 26 Z'); vol(x, hair, lin(x, 0, -46, 0, 30, '#3c2030', '#140810'), { d: 7, edge: '#0c0408', ew: e * 1.4 });
      const man = P('M-46 -14 C-46 -52 -22 -62 0 -62 C22 -62 46 -52 46 -14 C36 -34 20 -38 0 -38 C-20 -38 -36 -34 -46 -14 Z'); vol(x, man, lin(x, 0, -62, 0, -14, '#ffe98a', '#f0a818', '#b86a00'), { d: 7, edge: '#7a4600', ew: e * 1.4, deco: () => { for (const r of [30, 38, 46]) stroke(x, E(0, -10, r, r + 4), 'rgba(190,40,30,.75)', e * 1.6); } });
      for (const [a, b] of [[-36, -34], [-20, -48], [0, -53], [20, -48], [36, -34]]) shape(x, E(a, b, 4), rad(x, a - 1, b - 1, 0, 5, '#fff', '#5ad8ff'), '#7a4600', e * .7);
      const face = P('M-28 -6 C-30 -30 30 -30 28 -6 C28 12 14 28 0 28 C-14 28 -28 12 -28 -6 Z'); vol(x, face, rad(x, 4, -6, 4, 42, '#fff4ea', '#ffdcc4', '#f2ae8e'), { d: 7, shade: 'rgba(205,90,70,.22)', rim: 'rgba(255,255,245,.5)', edge: '#6a2030', ew: e * 1.3 });
      for (const m of [-1, 1]) { const cx = m * 12 + 1; fill(x, E(m * 19, 12, 7, 4.6), 'rgba(255,90,120,.5)'); const w = E(cx, 0, 8.6, 10); fill(x, w, '#fff'); x.save(); x.clip(w); fill(x, E(cx + 1, 1, 7, 8.6), lin(x, 0, -10, 0, 10, '#1a0c10', '#7a3a28', '#e8a060')); fill(x, E(cx + 1, 0, 3.4, 4.4), '#0c0408'); fill(x, E(cx + 3.6, -3.6, 2.6), '#fff'); x.restore(); stroke(x, P(`M${cx - 9} -1 C${cx - 6} -12 ${cx + 6} -12 ${cx + 9} -2`), '#1a0810', e * 2.4); stroke(x, P(`M${cx - 7} -15 Q${cx} -19 ${cx + 7} -15`), '#3a1a20', e * 1.4); }
      stroke(x, P('M-1 7 q2 2 4 0'), 'rgba(180,80,65,.7)', e); fill(x, P('M-6 15 Q1 13 8 15 Q1 23 -6 15 Z'), '#e0304a'); shape(x, E(1, -24, 3.2), '#ffd23f', '#a86a00', e * .7);
      for (const m of [-1, 1]) for (let i = 0; i < 4; i++) shape(x, E(m * 38, 0 + i * 8, 3.2), rad(x, m * 38 - 1, i * 8 - 1, 0, 4, '#fff', '#ffb0d8'), '#a84a80', e * .6); });
    const pearl = sprite(-24, -24, 24, 24, k, (x) => { fill(x, E(0, 0, 20), rad(x, -6, -7, 0, 28, '#ffffff', '#ffe0f4', '#b88ae0')); gloss(x, null, -7, -8, 8, 6, 1); stroke(x, E(0, 0, 20), '#8a5ab0', e); });
    return (g, t) => {
      const q = Math.sin(t * 1.8), bob = Math.sin(t * 1.4) * 6; g.save(); g.translate(0, 26 + bob); glow(g, '255,170,220', 0, -30, 190, .55 + Math.sin(t * 2.2) * .1); g.save(); g.rotate(q * .015); put(g, fan); g.restore();
      for (const m of [-1, 1]) { const f = taper(bez([m * 30, -14], [m * 90, -70 + q * 10], [m * 112, 20 + q * 14], [m * 150, -28 + Math.sin(t * 1.8 - 1.4) * 22]), (u) => 9 * (1 - u) + 2.4, 18); g.fillStyle = m > 0 ? 'rgba(120,230,255,.85)' : 'rgba(255,230,130,.85)'; g.strokeStyle = 'rgba(120,40,120,.5)'; g.lineWidth = 2; g.fill(f); g.stroke(f); } // dải lụa
      at(g, body, 0, -6, 0, .98); g.save(); g.translate(0, -68); g.rotate(q * .05); g.scale(1.18, 1.18); put(g, head); if (t * .8 % 3.4 < .12) for (const m of [-1, 1]) { g.fillStyle = '#ffdfc8'; g.beginPath(); g.ellipse(m * 12 + 1, 0, 10, 11, 0, 0, TAU); g.fill(); g.strokeStyle = '#24101a'; g.lineWidth = 2; g.beginPath(); g.arc(m * 12 + 1, -2, 7, .3, PI - .3); g.stroke(); } g.restore();
      put(g, bowl); g.strokeStyle = '#b4604a'; g.lineWidth = 11; g.lineCap = 'round'; for (const m of [-1, 1]) { g.strokeStyle = '#96123a'; g.lineWidth = 17; g.beginPath(); g.moveTo(m * 36, -26); g.quadraticCurveTo(m * 46, -2, m * 24, 2 + q * 2); g.stroke(); g.strokeStyle = '#f0344a'; g.lineWidth = 13; g.stroke(); g.fillStyle = '#ffdcc4'; g.beginPath(); g.arc(m * 21, 2 + q * 2, 7, 0, TAU); g.fill(); }
      glow(g, '255,240,255', 0, -2 + q * 3, 58 + Math.sin(t * 4) * 7, .9); at(g, pearl, 0, -4 + q * 3, 0, .95); sparkle(g, t, 6, 116, 100, 14, '#fff5ff', 0, -30); g.restore();
    };
  });

  /* ================= bốn cảnh bể mới ================= */
  const base = (c, W, H, seed, cols, ray, rays = 9) => { c.save(); c.lineCap = c.lineJoin = 'round'; c.scale(W / 960, H / 540); const rnd = seeded(seed); c.fillStyle = lin(c, 0, 0, 0, 540, ...cols); c.fillRect(0, 0, 960, 540); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < rays; i++) { const top = 180 + i * 70 + rnd() * 40, w = 12 + rnd() * 34, end = top + (top - 480) * (1 + rnd() * .5); c.fillStyle = lin(c, 0, 0, 0, 430, `rgba(${ray},${.07 + rnd() * .08})`, `rgba(${ray},0)`); c.beginPath(); c.moveTo(top, -10); c.lineTo(top + w, -10); c.lineTo(end + w * 3, 440); c.lineTo(end - w, 440); c.fill(); } c.globalCompositeOperation = 'source-over'; return rnd; };
  const hills = (c, rnd, base0, amp, col, side = 90, spiky = 0) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 540); let y = base0 - side; c.lineTo(0, y); for (let x = 24; x <= 984; x += 24) { const d = Math.abs(x - 480) / 480; y = base0 - d * d * side - Math.abs(Math.sin(x * .021 + base0)) * amp - rnd() * amp * .5; if (spiky && rnd() < .4) { c.lineTo(x - 12, y - spiky * (.4 + rnd())); c.lineTo(x, y); } else c.quadraticCurveTo(x - 12, y - rnd() * 20, x, y); } c.lineTo(984, 540); c.fill(); };
  const floor = (c, rnd, a, b, d, dots) => { const p = P('M0 474 C90 458 170 480 260 470 C360 458 420 478 500 472 C600 462 680 452 770 468 C850 480 900 460 960 466 L960 540 L0 540 Z'); fill(c, p, lin(c, 0, 455, 0, 540, a, b, d)); c.save(); c.clip(p); for (let i = 0; i < 240; i++) { c.fillStyle = dots[i % dots.length]; c.beginPath(); c.arc(rnd() * 960, 466 + rnd() * 74, .7 + rnd() * 2, 0, TAU); c.fill(); } c.restore(); };
  const dark = (c, a = .5, rgb = '2,10,30') => { c.fillStyle = rad(c, 480, 240, 260, 660, `rgba(${rgb},0)`, `rgba(${rgb},${a})`); c.fillRect(0, 0, 960, 540); c.restore(); };
  Object.assign(BancaArt.kit, { base, hills, floor, dark, branch, rock, anemone });
  const star = (c, x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); };

  BancaArt.scene(1, 'Xác tàu đắm', (c, W, H) => {
    const rnd = base(c, W, H, 71, ['#3fb8a8', [.25, '#1b8a8a'], [.6, '#0d5260'], [1, '#062a38']], '190,255,220'); hills(c, rnd, 410, 34, 'rgba(16,92,100,.6)', 150); hills(c, rnd, 456, 22, 'rgba(8,58,70,.8)', 110);
    c.save(); c.translate(500, 392); c.rotate(-.13); c.globalAlpha = .93; const wood = (a, b) => lin(c, 0, a, 0, b, '#7a5a3a', '#4a3222', '#241610'), ed = '#140c08';
    for (const [x, h, w] of [[-110, 250, 10], [40, 290, 12], [168, 190, 8]]) { shape(c, P(`M${x - w} 0 L${x - w * .6} ${-h} L${x + w * .6} ${-h} L${x + w} 0 Z`), lin(c, x - w, 0, x + w, 0, '#8a6844', '#3a2618'), ed, 2); for (const u of [.55, .86]) { stroke(c, P(`M${x - 66} ${-h * u + 6} L${x + 66} ${-h * u - 6}`), '#3a2618', 8); shape(c, P(`M${x - 60} ${-h * u + 8} Q${x - 30} ${-h * u + 40} ${x - 46} ${-h * u + 66} L${x - 18} ${-h * u + 52} L${x + 4} ${-h * u + 74} L${x + 26} ${-h * u + 48} L${x + 52} ${-h * u + 58} Q${x + 44} ${-h * u + 26} ${x + 60} ${-h * u - 2} Z`), 'rgba(214,206,170,.5)', 'rgba(40,40,30,.6)', 1.5); } }
    for (const [a, b, d, f] of [[-110, -250, -240, -20], [40, -290, -110, -140], [40, -290, 168, -150], [168, -190, 260, -30]]) stroke(c, P(`M${a} ${b} L${d} ${f}`), 'rgba(30,20,12,.7)', 2);
    const hull = P('M-262 -36 C-250 -20 -200 -14 -120 -14 L190 -14 C230 -18 262 -40 286 -72 C290 -10 250 62 190 84 L-170 84 C-226 66 -256 10 -262 -36 Z'); vol(c, hull, wood(-60, 84), { d: 18, edge: ed, ew: 3, rim: 'rgba(170,220,190,.5)', deco: () => { for (let i = 0; i < 6; i++) stroke(c, P(`M-270 ${-6 + i * 17} Q0 ${10 + i * 16} 290 ${-24 + i * 18}`), 'rgba(16,8,4,.6)', 2); for (let i = 0; i < 7; i++) { shape(c, E(-160 + i * 52, 22, 13, 11), '#0a0c10', '#a87a2a', 4); } } });
    shape(c, P('M-60 40 L-20 28 L6 50 L30 38 L24 72 L-10 84 L-48 74 Z'), '#07090c', ed, 2); shape(c, P('M-262 -36 L-250 -92 L-150 -80 L-148 -14 Z'), wood(-90, -10), ed, 2.4); for (const x of [-232, -202, -174]) shape(c, P(`M${x} -72 h16 v22 h-16 Z`), '#ffcf6a', ed, 2); for (let i = 0; i < 34; i++) fill(c, E(-250 + rnd() * 520, 60 - rnd() * 80, 6 + rnd() * 14, 4 + rnd() * 6), 'rgba(60,140,80,.42)'); c.restore();
    floor(c, rnd, '#c8c088', '#7a7a54', '#2c3a34', ['rgba(60,60,30,.4)', 'rgba(240,240,190,.5)']); rock(c, 20, 470, 92, 70, '#4a7a80', '#12303a', 'rgba(60,150,100,.6)'); rock(c, 942, 462, 86, 84, '#4a7a80', '#12303a', 'rgba(60,150,100,.6)');
    c.save(); c.translate(262, 500); c.rotate(-.4); stroke(c, P('M0 -52 V24 M-22 -34 H22 M-34 4 C-30 26 -10 32 0 24 C10 32 30 26 34 4'), '#1c1a18', 13); stroke(c, P('M0 -52 V24 M-22 -34 H22 M-34 4 C-30 26 -10 32 0 24 C10 32 30 26 34 4'), '#8a7a5a', 8); stroke(c, E(0, -62, 9), '#8a7a5a', 6); c.restore(); // mỏ neo
    for (const [x, y] of [[690, 506], [716, 516], [742, 508]]) shape(c, E(x, y, 20, 7, -.2), lin(c, 0, y - 8, 0, y + 8, '#7a7a80', '#2a2a30'), '#101014', 1.6); for (let i = 0; i < 26; i++) shape(c, E(770 + rnd() * 90, 506 + rnd() * 22, 6, 4, rnd()), '#ffc820', '#7a4600', 1);
    branch(c, rnd, 70, 500, -PI / 2, 30, 10, '#2f9a7a', '#a0ffd0', 3); branch(c, rnd, 890, 500, -PI / 2 + .1, 32, 10, '#c86a3a', '#ffd0a0', 3); dark(c, .55, '0,18,24'); });

  BancaArt.scene(2, 'San hô phát sáng', (c, W, H) => {
    const rnd = base(c, W, H, 97, ['#3a2a9a', [.3, '#2a1a78'], [.65, '#180e50'], [1, '#0a0630']], '170,140,255', 6); for (let i = 0; i < 130; i++) star(c, rnd() * 960, rnd() * 420, .6 + rnd() * 1.5, `rgba(${['140,255,240', '255,160,250', '200,190,255'][i % 3]},${.25 + rnd() * .5})`);
    hills(c, rnd, 402, 38, 'rgba(70,40,150,.5)', 170); hills(c, rnd, 452, 26, 'rgba(40,18,100,.85)', 130); floor(c, rnd, '#5a3aa0', '#331c70', '#140a3a', ['rgba(120,255,240,.55)', 'rgba(255,150,240,.45)', 'rgba(20,6,50,.5)']);
    const g0 = (x, y, r, rgb, a = .8) => { c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, x, y, 0, r, `rgba(${rgb},${a})`, `rgba(${rgb},0)`); c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; };
    for (const [x, y, s, c0, c1, rgb] of [[80, 512, 1.5, '#ff3ab0', '#ffc0f0', '255,80,200'], [190, 520, 1, '#20d8c8', '#c0fff4', '60,240,220'], [760, 516, 1.1, '#8a5aff', '#e0d0ff', '150,110,255'], [880, 508, 1.6, '#20b8ff', '#c8f4ff', '60,190,255'], [330, 526, .7, '#ffb020', '#fff0b0', '255,190,60'], [640, 528, .7, '#ff5a7a', '#ffd0d8', '255,100,140']]) { g0(x, y - 40 * s, 110 * s, rgb, .55); branch(c, rnd, x, y, -PI / 2, 32 * s, 9 * s, c0, c1, 3); branch(c, rnd, x + 16 * s, y, -PI / 2 + .4, 22 * s, 7 * s, c0, c1, 2); }
    for (const [x, h, r, rgb, col] of [[260, 92, 30, '90,255,220', '#4affd8'], [300, 58, 20, '90,255,220', '#4affd8'], [700, 104, 34, '255,140,250', '#ff9af8'], [664, 62, 20, '255,140,250', '#ff9af8'], [470, 44, 17, '140,190,255', '#a0c8ff'], [506, 66, 22, '140,190,255', '#a0c8ff']]) { const y = 506; g0(x, y - h, r * 3.2, rgb, .6); shape(c, P(`M${x - r * .22} ${y} Q${x - r * .1} ${y - h * .5} ${x - r * .2} ${y - h} L${x + r * .2} ${y - h} Q${x + r * .1} ${y - h * .5} ${x + r * .26} ${y} Z`), lin(c, 0, y - h, 0, y, '#f0e8ff', '#6a50b0'), 'rgba(20,6,50,.7)', 1.4); const cap = P(`M${x - r} ${y - h + 4} C${x - r} ${y - h - r * 1.3} ${x + r} ${y - h - r * 1.3} ${x + r} ${y - h + 4} Q${x} ${y - h + r * .5} ${x - r} ${y - h + 4} Z`); vol(c, cap, rad(c, x, y - h - r * .4, 2, r * 1.3, '#ffffff', col, '#4a2a9a'), { d: r * .3, edge: 'rgba(20,6,50,.8)', ew: 1.4 }); for (const [a, b, q] of [[-.4, -.5, .13], [.3, -.6, .16], [0, -.25, .1]]) star(c, x + r * a, y - h + r * b, r * q, 'rgba(255,255,255,.9)'); } // nấm biển
    anemone(c, 400, 516, 30, '#ff6af0', '#9a20b0', '#ffe0ff'); anemone(c, 590, 518, 26, '#50ffe0', '#108a9a', '#e0fff8'); for (const [x, y, s] of [[180, 150, 1], [780, 120, 1.2], [560, 210, .7]]) { g0(x, y, 60 * s, '180,150,255', .5); shape(c, P(`M${x - 22 * s} ${y} C${x - 22 * s} ${y - 32 * s} ${x + 22 * s} ${y - 32 * s} ${x + 22 * s} ${y} Q${x} ${y + 8 * s} ${x - 22 * s} ${y} Z`), 'rgba(210,190,255,.45)', 'rgba(240,230,255,.55)', 1.2); for (let i = -2; i <= 2; i++) stroke(c, P(`M${x + i * 8 * s} ${y + 2} q${6 * s} ${18 * s} 0 ${34 * s}`), 'rgba(220,200,255,.35)', 1.6); } dark(c, .5, '6,2,30'); });

  BancaArt.scene(3, 'Biển băng', (c, W, H) => {
    const rnd = base(c, W, H, 131, ['#d8f6ff', [.18, '#8ad4f0'], [.55, '#3a8ac0'], [1, '#164a80']], '255,255,255', 11);
    for (const [x, w, d] of [[90, 190, 150], [330, 130, 90], [560, 210, 170], [800, 170, 120], [950, 120, 160]]) { const p = P(`M${x - w / 2} -10 L${x + w / 2} -10 L${x + w * .36} ${d * .45} L${x + w * .18} ${d * .6} L${x + w * .04} ${d} L${x - w * .14} ${d * .68} L${x - w * .34} ${d * .4} Z`); vol(c, p, lin(c, x - w / 2, 0, x + w / 2, d, '#ffffff', '#b8e8fa', '#5aa8d8'), { d: 14, edge: 'rgba(60,130,180,.6)', ew: 1.8, shade: 'rgba(20,80,150,.45)', deco: () => { stroke(c, P(`M${x} -10 L${x - w * .1} ${d * .5} M${x + w * .2} -10 L${x + w * .1} ${d * .5} M${x - w * .3} 0 L${x - w * .1} ${d * .55}`), 'rgba(255,255,255,.75)', 2.4); } }); }
    hills(c, rnd, 412, 26, 'rgba(120,190,224,.55)', 150, 46); hills(c, rnd, 458, 20, 'rgba(60,130,180,.75)', 110, 34); floor(c, rnd, '#f4fcff', '#b0d8ec', '#4a86b0', ['rgba(255,255,255,.9)', 'rgba(110,170,210,.5)']);
    const cry = (x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); const p = P(`M${-9 * s} 0 L${-11 * s} ${-44 * s} L0 ${-64 * s} L${11 * s} ${-44 * s} L${9 * s} 0 Z`); shape(c, p, lin(c, -10 * s, 0, 10 * s, 0, '#e8fbff', '#8ad8f8', '#3a90d0'), 'rgba(30,90,150,.8)', 1.6); fill(c, P(`M${-11 * s} ${-44 * s} L0 ${-64 * s} L${1 * s} ${-40 * s} L0 0 L${-9 * s} 0 Z`), 'rgba(255,255,255,.5)'); c.restore(); };
    for (const [x, y, s] of [[70, 512, 1.6], [230, 520, .9], [720, 518, 1], [884, 510, 1.7], [470, 526, .6]]) for (const [dx, a, q] of [[-26, -.5, .7], [24, .5, .75], [-10, -.2, .9], [8, .14, 1.15]]) cry(x + dx * s, y, s * q, a);
    for (const [x, m] of [[590, 1], [634, -1]]) { c.save(); c.translate(x, 498); c.scale(m, 1); vol(c, P('M-15 26 C-22 -4 -16 -30 0 -32 C16 -30 22 -4 15 26 Z'), lin(c, 0, -30, 0, 26, '#3a4a68', '#141c30'), { d: 5, edge: '#0a1020', ew: 1.4 }); fill(c, P('M-9 25 C-12 2 -8 -12 2 -12 C12 -12 14 4 11 25 Z'), '#fff'); fill(c, E(-4, -20, 4.4), '#fff'); fill(c, E(6, -20, 4.4), '#fff'); fill(c, E(-3, -20, 2.2), '#111'); fill(c, E(7, -20, 2.2), '#111'); fill(c, P('M-2 -15 L10 -13 L-1 -10 Z'), '#ffa020'); fill(c, E(-7, 27, 8, 3), '#ffa020'); fill(c, E(8, 27, 8, 3), '#ffa020'); c.restore(); } // chim cánh cụt
    rock(c, 330, 520, 40, 24, '#d8f0fa', '#5a90b8', 'rgba(255,255,255,.8)'); dark(c, .4, '6,40,90'); });

  BancaArt.scene(4, 'Núi lửa ngầm', (c, W, H) => {
    const rnd = base(c, W, H, 173, ['#6a2436', [.3, '#4a1430'], [.65, '#2c0a26'], [1, '#150414']], '255,150,90', 6); c.fillStyle = rad(c, 480, 300, 10, 420, 'rgba(255,120,40,.65)', [.4, 'rgba(230,50,30,.3)'], 'rgba(200,20,30,0)'); c.fillRect(0, 0, 960, 540);
    for (let i = 0; i < 9; i++) star(c, 480 + (rnd() - .5) * 90, 90 + i * 16, 26 + rnd() * 30, `rgba(${60 + i * 6},${24 + i * 2},36,.32)`); hills(c, rnd, 420, 34, 'rgba(90,24,44,.7)', 170, 40);
    const mt = P('M190 500 C290 440 370 330 420 238 L446 226 L476 236 L508 224 L540 240 C590 330 680 440 790 500 Z'); vol(c, mt, lin(c, 0, 226, 0, 500, '#7a3a3a', '#3c161e', '#180810'), { d: 22, edge: '#12040a', ew: 3, rim: 'rgba(255,170,90,.7)', deco: () => { for (const d of ['M470 226 C450 290 500 330 470 390 C450 440 500 470 480 510', 'M440 230 C420 300 380 340 384 400 C380 440 340 470 330 510', 'M516 232 C540 300 580 330 576 400 C590 440 640 470 650 510']) { stroke(c, P(d), 'rgba(255,80,20,.55)', 26); stroke(c, P(d), '#ff7a1a', 13); stroke(c, P(d), '#ffe27a', 5); } } });
    shape(c, E(480, 236, 58, 12), '#ffd84a', '#ff5a1a', 5); c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, 480, 226, 4, 130, 'rgba(255,210,90,.9)', 'rgba(255,90,20,0)'); c.fillRect(340, 90, 280, 240); for (let i = 0; i < 60; i++) star(c, 480 + (rnd() - .5) * 380, 40 + rnd() * 260, .8 + rnd() * 2.2, `rgba(255,${120 + rnd() * 110 | 0},60,${.4 + rnd() * .5})`); c.globalCompositeOperation = 'source-over';
    hills(c, rnd, 474, 18, 'rgba(36,10,22,.95)', 120, 30); floor(c, rnd, '#5a2a30', '#331420', '#12060c', ['rgba(255,130,50,.5)', 'rgba(20,4,10,.6)']); for (const d of ['M120 540 Q170 500 230 516 T340 500', 'M860 540 Q800 506 740 518 T620 502', 'M430 540 Q470 510 520 526']) { stroke(c, P(d), 'rgba(255,70,20,.5)', 14); stroke(c, P(d), '#ff8a2a', 6); stroke(c, P(d), '#fff0a0', 2); }
    rock(c, 24, 470, 100, 90, '#6a3a40', '#1c0810', 'rgba(255,110,40,.4)'); rock(c, 940, 462, 96, 100, '#6a3a40', '#1c0810', 'rgba(255,110,40,.4)'); for (const [x, y, s] of [[160, 512, 1], [800, 516, 1.1]]) for (const [dx, h] of [[-16, 40], [0, 62], [16, 34]]) { shape(c, P(`M${x + dx * s - 8} ${y} L${x + dx * s - 5} ${y - h * s} L${x + dx * s + 5} ${y - h * s} L${x + dx * s + 8} ${y} Z`), lin(c, 0, y - h * s, 0, y, '#8a4a40', '#2c1018'), '#12040a', 1.6); star(c, x + dx * s, y - h * s, 5, '#ffb04a'); } // ống khói nước nóng
    branch(c, rnd, 70, 520, -PI / 2 + .2, 26, 9, '#ff4a2a', '#ffd080', 3); branch(c, rnd, 890, 520, -PI / 2 - .2, 28, 9, '#ff8a1a', '#fff0a0', 3); dark(c, .5, '16,0,8'); });
})();
// Ốc xoáy nước: hạ được thì tạo xoáy hút cả đám cá nhỏ quanh nó
BancaArt.add('ocxoay', () => {
  const { P, E, sprite, put, lin, rad, fill, stroke, shape, vol, gloss, eye, TAU } = BancaArt.kit;
  const shell = sprite(-100, -92, 84, 92, 1, (x) => {
    const p = P('M62 22 C64 -48 8 -88 -40 -70 C-92 -50 -104 18 -66 56 C-32 88 26 78 44 44 Z');
    vol(x, p, lin(x, -80, -80, 50, 80, '#fff4e0', '#ffd9b0', '#e08a5a'), { d: 20, edge: '#5a2410', ew: 4 });
    x.save(); x.clip(p); for (let i = 0; i < 9; i++) { const a = -2.9 + i * .52; stroke(x, P(`M-14 6 Q${-14 + Math.cos(a) * 46 + 14 * Math.sin(a)} ${6 + Math.sin(a) * 46 - 14 * Math.cos(a)} ${-14 + Math.cos(a) * 118} ${6 + Math.sin(a) * 118}`), i % 2 ? '#c8432a' : '#e8703a', 15 - i * .5); } x.restore();
    let d = 'M-14 6'; for (let i = 0; i < 46; i++) { const a = i * .3, r = 2 + i * 1.12; d += ` L${(-14 + Math.cos(a) * r).toFixed(1)} ${(6 + Math.sin(a) * r).toFixed(1)}`; } stroke(x, P(d), '#5a2410', 4.5); stroke(x, P(d), 'rgba(255,240,220,.5)', 1.6);
    stroke(x, p, '#5a2410', 4); gloss(x, p, -34, -44, 32, 15, .85, -.5);
  });
  const face = sprite(18, -40, 100, 60, 1, (x) => {
    const p = P('M34 -18 C58 -34 88 -20 90 4 C92 30 66 48 40 42 C28 30 26 4 34 -18 Z'); vol(x, p, rad(x, 62, 0, 4, 50, '#ffd0c0', '#f0866a', '#b84a3a'), { d: 9, edge: '#5a1a14', ew: 3.4 });
    eye(x, 66, -2, 12.5, '#2a9ad8', '#c8f4ff'); stroke(x, P('M60 24 Q70 30 78 22'), '#5a1a14', 3.4); gloss(x, p, 56, -20, 14, 5, .7, -.2);
  });
  return (g, t) => {
    g.save(); g.rotate(-t * 2.6); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); for (let k = 0; k <= 18; k++) { const a = k * .11, r = 104 - k * 1.6; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = 'rgba(190,240,255,.75)'; g.lineWidth = 8; g.stroke(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2.6; g.stroke(); } g.restore();
    g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const y = 10 + i * 7, w = Math.sin(t * 5 + i) * 8; g.beginPath(); g.moveTo(80 - i * 5, y); g.quadraticCurveTo(100, y + 8 + w, 112 - i * 5, y + 18 - w); g.strokeStyle = '#5a1a14'; g.lineWidth = 11 - i; g.stroke(); g.strokeStyle = '#f0967a'; g.lineWidth = 7 - i; g.stroke(); }
    put(g, face); put(g, shell);
  };
});
