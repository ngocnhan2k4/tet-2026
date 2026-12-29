'use strict';
/* BẮN CÁ, PHẦN BA (v7.64): ba trùm từ chuyện xưa, vẽ mới hoàn toàn: Tề Thiên Đại Thánh, Thuỷ Tinh, Chằn Tinh. Hệ đơn vị r = 100 như banca-bien.js. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, scales, bez, taper, glow, sparkle, TAU, PI } = BancaArt.kit;
  const arm = (g, pts, w, edge, col, ew = 4) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.strokeStyle = edge; g.lineWidth = w + ew; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }; // cánh tay: vai, khuỷu, cổ tay
  const ribbon = (g, a, b, c, d, w, col, edge) => { const f = taper(bez(a, b, c, d), w, 20); g.fillStyle = col; g.fill(f); g.strokeStyle = edge; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke(f); };
  function eyes(x, e, dx, y, rx, ry, iris, lash, slit) { // cặp mắt to nhìn thẳng
    for (const m of [-1, 1]) { const c = m * dx, w = E(c, y, rx, ry); fill(x, w, '#fff'); x.save(); x.clip(w); fill(x, E(c + 1, y + 1, rx * .8, ry * .86), lin(x, 0, y - ry, 0, y + ry, ...iris)); fill(x, slit ? E(c + 1, y, rx * .2, ry * .72) : E(c + 1, y, rx * .4, ry * .46), '#0c0408'); fill(x, E(c + rx * .36, y - ry * .36, rx * .28), '#fff'); x.restore(); stroke(x, w, lash, e * 1.8); }
  }

  /* ---------- Tề Thiên Đại Thánh cưỡi cân đẩu vân ---------- */
  BancaArt.add('ngokhong', (k) => {
    const e = 1.25 / k, ink = '#3a1204', gold = (x, a, b) => lin(x, 0, a, 0, b, '#fff6b0', '#ffc21e', '#a85a00');
    const cloud = sprite(-138, 34, 138, 112, k, (x) => {
      const p = P('M-126 82 C-140 62 -112 48 -96 56 C-92 38 -58 34 -46 50 C-32 36 0 36 12 50 C28 36 62 38 68 54 C88 42 118 54 112 70 C136 74 130 98 106 94 C92 110 58 106 44 98 C24 110 -14 110 -32 98 C-52 110 -84 106 -92 94 C-108 100 -124 96 -126 82 Z');
      vol(x, p, lin(x, 0, 40, 0, 106, '#ffffff', '#ffeec0', '#f0a84a'), { d: 14, edge: '#a8641a', ew: e * 1.8, rim: 'rgba(255,255,255,.95)' });
      for (const [a, b, r] of [[-92, 74, 13], [-40, 72, 16], [22, 72, 17], [82, 74, 13]]) stroke(x, P(`M${a - r} ${b} a${r} ${r} 0 1 1 ${r * 1.7} ${r * .7} a${r * .5} ${r * .5} 0 1 1 -${r * .8} -${r * .5}`), 'rgba(214,120,30,.7)', e * 2.6);
    });
    const legs = sprite(-46, 20, 48, 76, k, (x) => {
      for (const m of [-1, 1]) { shape(x, P(`M${m * 4} 26 L${m * 34} 26 C${m * 40} 42 ${m * 34} 54 ${m * 30} 58 L${m * 10} 58 Z`), lin(x, 0, 26, 0, 58, '#ff5a3a', '#b0101c'), ink, e * 1.6); shape(x, P(`M${m * 9} 54 L${m * 31} 54 L${m * 40} 70 Q${m * 24} 76 ${m * 8} 71 Z`), lin(x, 0, 54, 0, 74, '#3a4a9a', '#141a48'), ink, e * 1.6); }
      const s = P('M-36 18 C-14 26 16 26 38 18 L42 46 L28 38 L16 52 L2 40 L-12 52 L-26 38 L-40 46 Z'); vol(x, s, lin(x, 0, 18, 0, 50, '#ffd25a', '#f09018'), { d: 8, edge: ink, ew: e * 1.6, deco: () => { for (const [a, b] of [[-28, 28], [-14, 34], [2, 28], [17, 36], [31, 28], [-34, 38], [9, 44]]) stroke(x, P(`M${a - 5} ${b} l5 6 l5 -5`), '#5a2404', e * 3); } }); // khố da hổ
    });
    const body = sprite(-52, -48, 54, 34, k, (x) => {
      const p = P('M-40 -32 C-18 -44 22 -44 42 -32 C48 -12 40 10 38 26 C14 34 -14 34 -36 26 C-38 8 -46 -14 -40 -32 Z'); vol(x, p, gold(x, -42, 30), { d: 14, edge: ink, ew: e * 2, deco: () => scales(x, null, -44, 46, -42, 32, 17, 'rgba(150,66,0,.75)', 'rgba(255,255,220,.85)') });
      shape(x, P('M-22 -42 L24 -42 L14 -18 L0 -8 L-12 -18 Z'), lin(x, 0, -42, 0, -8, '#ff5a3a', '#b0101c'), ink, e * 1.5); shape(x, P('M-38 14 C-12 24 16 24 40 14 L39 27 C16 36 -12 36 -37 27 Z'), lin(x, 0, 14, 0, 34, '#ff5a3a', '#9a0c18'), ink, e * 1.5);
      shape(x, E(1, 24, 11, 10), rad(x, -2, 20, 0, 13, '#d8fff0', '#10c088', '#035838'), '#ffe27a', e * 2.2); for (const m of [-1, 1]) shape(x, P(`M${m * 26} -40 C${m * 46} -48 ${m * 54} -30 ${m * 50} -12 C${m * 40} -20 ${m * 30} -24 ${m * 22} -26 Z`), gold(x, -46, -12), ink, e * 1.7);
    });
    const head = sprite(-62, -74, 62, 40, k * 1.4, (x) => {
      for (const m of [-1, 1]) { shape(x, E(m * 41, -4, 13, 15), lin(x, 0, -20, 0, 12, '#b86a28', '#6a3008'), ink, e * 1.5); fill(x, E(m * 42, -3, 7, 9), '#ffb890'); }
      const fur = P('M-38 6 C-48 -34 -26 -52 0 -52 C26 -52 48 -34 38 6 C42 14 36 20 32 20 C24 36 10 36 0 36 C-10 36 -24 36 -32 20 C-36 20 -42 14 -38 6 Z'); vol(x, fur, lin(x, 0, -52, 0, 36, '#e09a48', '#a85a1c', '#6a3008'), { d: 10, edge: ink, ew: e * 1.8 }); for (let i = 0; i < 9; i++) stroke(x, P(`M${-32 + i * 8} ${-44 + Math.abs(i - 4) * 4} l${(i - 4) * 1.4} -7`), '#6a3008', e * 1.8);
      const face = P('M0 -18 C-8 -34 -34 -32 -32 -8 C-31 6 -22 10 -20 16 C-16 32 16 32 20 16 C22 10 31 6 32 -8 C34 -32 8 -34 0 -18 Z'); vol(x, face, rad(x, 0, -4, 4, 40, '#fff0dc', '#ffd0a4', '#f09a6a'), { d: 6, shade: 'rgba(200,80,40,.25)', edge: '#8a3a10', ew: e * 1.3 });
      eyes(x, e, 14, -7, 9, 10, ['#a83a00', '#ff9a10', '#ffe85a'], '#2a0c04'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 5} -20 L${m * 25} -24`), '#5a2404', e * 4); fill(x, E(m * 24, 8, 6, 4), 'rgba(255,90,80,.5)'); fill(x, E(m * 3, 7, 1.8, 1.4), '#7a2c10'); }
      const mouth = P('M-13 14 Q0 18 13 14 Q9 27 0 27 Q-9 27 -13 14 Z'); shape(x, mouth, '#8a1420', '#5a1408', e * 1.3); x.save(); x.clip(mouth); fill(x, P('M-14 12 L14 12 L14 18 L-14 18 Z'), '#fff'); fill(x, E(0, 28, 8, 5), '#ff7a80'); x.restore();
      const cap = P('M-42 -22 C-26 -34 26 -34 42 -22 L38 -34 C44 -44 40 -54 34 -60 L20 -50 L0 -72 L-20 -50 L-34 -60 C-40 -54 -44 -44 -38 -34 Z'); vol(x, cap, gold(x, -72, -22), { d: 7, edge: ink, ew: e * 1.7, rim: 'rgba(255,255,230,.95)' }); shape(x, E(0, -45, 8, 8), rad(x, -2, -48, 0, 11, '#ffd0dc', '#ff1844', '#700018'), '#fff0a0', e * 1.6); for (const m of [-1, 1]) shape(x, E(m * 24, -40, 4), '#4ad8ff', ink, e);
    });
    const staff = sprite(-10, -150, 10, 150, k, (x) => { shape(x, P('M-5 -146 H5 V146 H-5 Z'), lin(x, -5, 0, 5, 0, '#8a1010', '#ff6a4a', '#7a0c0c'), ink, e * 1.4); for (const y of [-148, 104]) shape(x, P(`M-8 ${y} h16 v44 h-16 Z`), lin(x, -8, 0, 8, 0, '#a86000', '#fff6b0', '#a86000'), ink, e * 1.5); });
    return (g, t) => {
      const q = Math.sin(t * 2.2), bob = Math.sin(t * 1.7) * 6, turn = t % 5, spin = turn < 1.1 ? turn / 1.1 * TAU * 2 : 0; g.save(); g.translate(0, bob - 4); glow(g, '255,214,90', 0, -10, 185, .5 + q * .08);
      for (const m of [-1, 1]) ribbon(g, [m * 24, -34], [m * 70, -10 + q * 8], [m * 74, 40 - q * 10], [m * 104 - 20, 74 + Math.sin(t * 2.2 - 1) * 12], (u) => 13 + u * 17, '#d8182c', '#5a0410'); // khăn choàng
      put(g, legs); put(g, cloud); arm(g, [[-38, -26], [-68, -14], [-60, 12 + q * 3]], 17, ink, '#e8402c'); put(g, body);
      for (const m of [-1, 1]) ribbon(g, [m * 14, -112], [m * 34, -190], [m * 96, -186 + q * 12], [m * 122, -128 + Math.sin(t * 2.2 - .9) * 16], (u) => 3 + Math.sin(u * PI) * 5 + (u > .8 ? 2 : 0), m > 0 ? '#ff7a2a' : '#e8402c', ink); // lông trĩ
      g.save(); g.translate(0, -66); g.rotate(q * .05); g.scale(1.12, 1.12); put(g, head); g.restore();
      const hx = 72, hy = -30 + q * 4; g.save(); g.translate(hx, hy); g.rotate(.45 + spin); if (spin) { g.globalAlpha = .28; for (const a of [-.5, -.25]) at(g, staff, 0, 0, a, .92); g.globalAlpha = 1; } at(g, staff, 0, 0, 0, .92); g.restore();
      arm(g, [[38, -26], [58, -4], [hx, hy]], 17, ink, '#e8402c'); for (const [a, b] of [[hx, hy], [-60, 14 + q * 3]]) { g.fillStyle = '#c87a34'; g.strokeStyle = ink; g.lineWidth = 2.6; g.beginPath(); g.arc(a, b, 11, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#ffd0a4'; g.beginPath(); g.arc(a, b, 5.4, 0, TAU); g.fill(); }
      sparkle(g, t, 6, 120, 100, 13, '#fff2a8', 0, -20); g.restore();
    };
  });

  /* ---------- Thuỷ Tinh dâng nước ---------- */
  BancaArt.add('thuytinh', (k) => {
    const e = 1.25 / k, ink = '#04203c', skin = ['#e8fbff', '#a8e0f4', '#5aa8d8'];
    const wave = sprite(-150, -20, 150, 112, k, (x) => {
      const p = P('M-144 62 C-150 14 -118 -14 -88 -6 C-68 2 -70 26 -88 24 C-78 38 -56 36 -44 26 C-20 8 18 8 42 26 C56 36 78 38 88 24 C70 26 68 2 88 -6 C118 -14 150 14 144 62 C132 96 70 106 0 106 C-70 106 -132 96 -144 62 Z');
      vol(x, p, lin(x, 0, -14, 0, 106, '#b8f4ff', '#3ab0ec', '#0c4a9c'), { d: 18, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.95)', deco: () => { for (let i = 0; i < 4; i++) stroke(x, P(`M-140 ${48 + i * 15} C-90 ${66 + i * 14} -46 ${34 + i * 18} 0 ${44 + i * 18} C46 ${34 + i * 18} 90 ${66 + i * 14} 140 ${48 + i * 15}`), 'rgba(255,255,255,.5)', e * 2.6); } });
      for (const m of [-1, 1]) for (const [a, b, r] of [[90, -8, 7], [106, -9, 9], [122, 0, 9], [135, 15, 8], [142, 32, 7], [80, 4, 6]]) shape(x, E(m * a, b, r), rad(x, m * a - 2, b - 3, 0, r * 1.3, '#fff', '#d8f8ff'), 'rgba(30,110,170,.55)', e);
    });
    const body = sprite(-54, -48, 56, 50, k, (x) => {
      const p = P('M-42 -34 C-18 -46 20 -46 44 -34 C50 -12 38 8 38 24 C40 34 44 40 48 46 L-46 46 C-42 40 -38 34 -36 24 C-36 8 -48 -12 -42 -34 Z'); vol(x, p, lin(x, 0, -44, 0, 46, '#7af0e8', '#1a9ac0', '#0a4a8a'), { d: 15, edge: ink, ew: e * 2, deco: () => scales(x, null, -48, 50, -44, 48, 20, 'rgba(4,50,100,.7)', 'rgba(220,255,255,.85)') });
      shape(x, P('M-20 -42 L22 -42 L1 4 Z'), lin(x, 0, -42, 0, 4, ...skin), ink, e * 1.5); shape(x, P('M-37 14 C-12 26 14 26 39 14 L39 28 C14 40 -12 40 -36 28 Z'), lin(x, 0, 14, 0, 36, '#fff0a0', '#e8a020', '#8a4a00'), ink, e * 1.5); shape(x, E(1, 25, 11, 10), rad(x, -2, 21, 0, 14, '#fff', '#8ae8ff', '#1060c0'), '#fff0a0', e * 2);
      for (const m of [-1, 1]) fin(x, P(`M${m * 26} -36 C${m * 38} -52 ${m * 50} -48 ${m * 55} -40 C${m * 50} -32 ${m * 54} -22 ${m * 50} -12 C${m * 42} -14 ${m * 32} -20 ${m * 24} -24 Z`), [m * 26, -30], [m * 54, -30], '#ff7a5a', '#ffd0a0', [[m * 53, -40], [m * 50, -16]], ink, e * 1.5);
    });
    const head = sprite(-60, -92, 60, 40, k * 1.4, (x) => {
      const back = P('M-38 30 C-52 -14 -36 -52 0 -52 C36 -52 52 -14 38 30 Z'); vol(x, back, lin(x, 0, -52, 0, 30, '#2a6ae0', '#0c2a7a'), { d: 8, edge: ink, ew: e * 1.6 });
      for (const m of [-1, 1]) fin(x, P(`M${m * 26} -10 C${m * 40} -26 ${m * 54} -24 ${m * 58} -18 C${m * 48} -8 ${m * 52} 2 ${m * 54} 10 C${m * 42} 12 ${m * 32} 8 ${m * 26} 4 Z`), [m * 26, -2], [m * 56, -4], '#1ac0c0', '#b0fff0', [[m * 56, -16], [m * 52, 6]], ink, e * 1.4);
      const face = P('M-29 -10 C-31 -34 31 -34 29 -10 C30 10 14 28 0 34 C-14 28 -30 10 -29 -10 Z'); vol(x, face, rad(x, 0, -8, 4, 44, ...skin), { d: 7, shade: 'rgba(10,70,140,.28)', edge: ink, ew: e * 1.5 });
      eyes(x, e, 13, -4, 8.6, 8, ['#042a6a', '#1a8af0', '#a0f4ff'], '#04183a'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 4} -13 Q${m * 14} -20 ${m * 25} -20`), '#0c2a7a', e * 4.4); fill(x, E(m * 20, 9, 6, 3.6), 'rgba(80,140,255,.4)'); }
      stroke(x, P('M-2 5 q3 3 6 0'), 'rgba(10,60,120,.7)', e * 1.2); stroke(x, P('M-10 16 Q2 21 12 13'), '#0c2a5a', e * 2.4); fill(x, P('M-4 27 Q0 24 4 27 L0 42 Z'), '#1a4ab8'); for (const [a, b] of [[-20, -28], [-7, -24], [8, -26], [21, -29]]) shape(x, P(`M${a - 9} -46 Q${a + 2} -38 ${a} ${b + 8} Q${a + 9} -36 ${a + 10} -46 Z`), '#1f55cc', ink, e * 1.1);
      const crown = P('M-36 -36 C-14 -46 14 -46 36 -36 L40 -62 L28 -54 L24 -78 L10 -58 L0 -90 L-10 -58 L-24 -78 L-28 -54 L-40 -62 Z'); vol(x, crown, lin(x, 0, -90, 0, -36, '#ffd0b0', '#ff6a4a', '#b81c2c'), { d: 7, edge: ink, ew: e * 1.7 }); for (const [a, b, r] of [[0, -54, 7], [-22, -49, 4.6], [22, -49, 4.6]]) shape(x, E(a, b, r), rad(x, a - 2, b - 2, 0, r * 1.3, '#fff', '#c8f4ff', '#5aa8e0'), ink, e);
    });
    const orb = (g, x, y, t, d) => { glow(g, '140,230,255', x, y, 44, .9); g.save(); g.translate(x, y); g.rotate(t * 5 * d); g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); g.beginPath(); for (let a = 0; a < 12; a++) { const r = 2 + a * 2.1, u = a * .28; g.lineTo(Math.cos(u) * r, Math.sin(u) * r); } g.strokeStyle = 'rgba(10,70,150,.7)'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#d8f8ff'; g.lineWidth = 4.6; g.stroke(); } g.restore(); };
    return (g, t) => {
      const q = Math.sin(t * 1.9), bob = Math.sin(t * 1.5) * 7; g.save(); g.translate(0, bob); glow(g, '90,200,255', 0, -20, 190, .55 + q * .08);
      for (const m of [-1, 1]) { ribbon(g, [m * 24, -36], [m * 80, -40 + q * 10], [m * 70, 30], [m * 118, 44 + Math.sin(t * 1.9 - 1) * 12], (u) => 14 + u * 16, 'rgba(70,180,240,.72)', 'rgba(8,60,130,.8)'); for (const j of [0, 1, 2]) ribbon(g, [m * (18 + j * 6), -96 + j * 10], [m * (58 + j * 8), -116 + j * 24 + q * 8], [m * (52 + j * 16), -60 + j * 14], [m * (86 + j * 7), -52 + j * 22 + Math.sin(t * 2.4 - j) * 12], (u) => 11 * (1 - u) + 2, ['#2a6ae0', '#1c4cc0', '#3f8af4'][j], ink); } // áo choàng nước, tóc bay
      put(g, body); const hy = -58 + q * 7; for (const m of [-1, 1]) { arm(g, [[m * 40, -26], [m * 74, -12], [m * 82, hy]], 16, ink, '#1a9ac0'); g.fillStyle = '#a8e0f4'; g.strokeStyle = ink; g.lineWidth = 2.6; g.beginPath(); g.arc(m * 82, hy, 10, 0, TAU); g.fill(); g.stroke(); orb(g, m * 86, hy - 24, t, m); }
      g.save(); g.translate(0, -68); g.rotate(q * .045); g.scale(1.1, 1.1); put(g, head); g.restore(); at(g, wave, 0, 6 - q * 3, q * .025);
      g.fillStyle = 'rgba(220,250,255,.9)'; for (let i = 0; i < 9; i++) { const u = (t * .55 + i * .37) % 1, m = i % 2 ? 1 : -1; g.globalAlpha = 1 - u; g.beginPath(); g.arc(m * (96 + (i * 23) % 46) + m * u * 14, -4 - u * 70 + u * u * 60, 5 - u * 3, 0, TAU); g.fill(); } g.globalAlpha = 1; g.restore();
    };
  });

  /* ---------- Chằn Tinh ---------- */
  BancaArt.add('chantinh', (k) => {
    const e = 1.25 / k, ink = '#0c2408', green = (x, a, b) => lin(x, 0, a, 0, b, '#c8f05a', '#5ab02a', '#1c5a1c');
    const coil = sprite(-128, 20, 128, 114, k, (x) => {
      for (const [cy, rx, ry] of [[86, 120, 25], [60, 92, 23], [40, 62, 18]]) { const p = E(0, cy, rx, ry); vol(x, p, green(x, cy - ry, cy + ry), { d: 11, edge: ink, ew: e * 2, deco: () => { scales(x, null, -rx, rx, cy - ry, cy + ry, 22, 'rgba(10,60,10,.6)', 'rgba(230,255,160,.75)'); for (let i = -4; i <= 4; i++) fill(x, P(`M${i * 26 - 8} ${cy - ry} l8 12 l8 -12 Z`), 'rgba(232,120,20,.85)'); } }); gloss(x, p, -rx * .3, cy - ry * .5, rx * .4, 4, .7); }
    });
    const body = sprite(-66, -56, 66, 44, k, (x) => {
      const p = P('M-54 -34 C-24 -56 24 -56 54 -34 C62 -8 44 14 42 38 C14 46 -14 46 -42 38 C-44 14 -62 -8 -54 -34 Z'); vol(x, p, green(x, -52, 42), { d: 17, edge: ink, ew: e * 2 }); const b = P('M-28 -30 C-10 -38 10 -38 28 -30 C34 -6 28 20 24 40 L-24 40 C-28 20 -34 -6 -28 -30 Z'); fill(x, b, lin(x, 0, -34, 0, 40, '#fff8c0', '#d8d060')); for (let i = 0; i < 5; i++) stroke(x, P(`M-30 ${-20 + i * 13} Q0 ${-12 + i * 13} 30 ${-20 + i * 13}`), 'rgba(120,120,20,.55)', e * 2); stroke(x, b, 'rgba(60,90,10,.6)', e * 1.4);
      for (let i = -2; i <= 2; i++) { const a = i * 19, c = -26 + 12 - i * i * 3.6; shape(x, E(a, c, 9, 8.6), rad(x, a - 2, c - 3, 0, 12, '#fff', '#f0e4c0'), ink, e * 1.2); for (const m of [-1, 1]) fill(x, E(a + m * 3.4, c, 2.3, 2.8), '#20140a'); stroke(x, P(`M${a - 3} ${c + 5.6} h6`), '#20140a', e * 1.4); } // chuỗi sọ
    });
    const head = sprite(-90, -98, 90, 58, k * 1.3, (x) => {
      for (const m of [-1, 1]) { shape(x, P(`M${m * 30} -42 C${m * 46} -62 ${m * 44} -78 ${m * 34} -92 C${m * 62} -90 ${m * 76} -62 ${m * 54} -28 Z`), lin(x, 0, -92, 0, -30, '#fff8d8', '#e0b860', '#7a4a10'), ink, e * 1.8); for (const y of [-70, -56, -44]) stroke(x, P(`M${m * 48} ${y} q${m * 8} 4 ${m * 15} 1`), 'rgba(110,60,10,.55)', e * 1.6); shape(x, P(`M${m * 50} -12 L${m * 86} -34 L${m * 74} -4 L${m * 84} 10 L${m * 52} 12 Z`), green(x, -34, 12), ink, e * 1.7); }
      for (let i = -4; i <= 4; i++) shape(x, P(`M${i * 11 - 10} -36 L${i * 13} ${-84 + Math.abs(i) * 7} L${i * 11 + 10} -36 Z`), lin(x, 0, -84, 0, -36, '#ffb020', '#f03a14', '#8a0c14'), '#4a0808', e * 1.4);
      const p = P('M-56 -14 C-60 -54 60 -54 56 -14 C66 10 54 40 32 50 C12 56 -12 56 -32 50 C-54 40 -66 10 -56 -14 Z'); vol(x, p, green(x, -48, 54), { d: 14, edge: ink, ew: e * 2 }); for (const [a, b, r] of [[-44, 4, 4], [-38, 14, 3], [44, 6, 4], [38, -34, 3.4], [-30, -36, 3]]) fill(x, E(a, b, r), 'rgba(24,90,20,.55)');
      eyes(x, e, 22, -16, 14, 13, ['#c81410', '#ff9a10', '#fff060'], ink, true); for (const m of [-1, 1]) { shape(x, P(`M${m * 4} -22 L${m * 40} -42 L${m * 44} -32 L${m * 8} -14 Z`), '#e8380f', '#4a0808', e * 1.3); fill(x, E(m * 6, 3, 3.4, 2.6), '#123c10'); }
      const mo = P('M-42 10 Q0 22 42 10 C40 36 20 46 0 46 C-20 46 -40 36 -42 10 Z'); shape(x, mo, '#5a0814', ink, e * 1.8); x.save(); x.clip(mo); fill(x, E(4, 46, 22, 13), '#ff5a6a'); stroke(x, P('M4 36 v12'), '#b01c34', e * 1.6); for (let i = -3; i <= 3; i++) if (i) shape(x, P(`M${i * 11 - 5} 8 L${i * 11} ${24 - Math.abs(i)} L${i * 11 + 5} 8 Z`), '#fffbe8', '#8a8a5a', e * .8); x.restore();
      for (const m of [-1, 1]) shape(x, P(`M${m * 25} 40 C${m * 24} 24 ${m * 30} 14 ${m * 37} 4 C${m * 43} 18 ${m * 42} 32 ${m * 36} 41 Z`), lin(x, 0, 4, 0, 42, '#fff', '#f0e0a8'), ink, e * 1.4); // răng nanh
    });
    const club = sprite(-34, -120, 34, 34, k, (x) => { shape(x, P('M-7 30 L7 30 L9 -30 L-9 -30 Z'), lin(x, -9, 0, 9, 0, '#5a3210', '#c88a48', '#4a260a'), ink, e * 1.5); const p = P('M-12 -26 C-28 -60 -28 -104 0 -114 C28 -104 28 -60 12 -26 Z'); for (const [a, b, m] of [[-24, -84, -1], [-22, -56, -1], [24, -84, 1], [22, -56, 1]]) shape(x, P(`M${a - m * 4} ${b - 8} L${a + m * 11} ${b} L${a - m * 4} ${b + 8} Z`), '#e8eef4', ink, e * 1.2); vol(x, p, lin(x, -26, 0, 26, 0, '#6a3c14', '#c88a48', '#5a2e0c'), { d: 10, edge: ink, ew: e * 1.8 }); for (const [a, b] of [[-8, -92], [9, -76], [-7, -58], [5, -42]]) shape(x, E(a, b, 5), rad(x, a - 1, b - 2, 0, 7, '#fff', '#a8b4c4'), ink, e); });
    return (g, t) => {
      const q = Math.sin(t * 2), bob = Math.sin(t * 1.6) * 5, hit = Math.max(0, Math.sin(t * 1.3)) ** 3; g.save(); g.translate(0, bob); glow(g, '150,255,90', 0, 0, 185, .42 + q * .08);
      ribbon(g, [92, 84], [150, 92], [120, 30 + q * 10], [150 + q * 5, 4 + Math.sin(t * 2 - 1) * 10], (u) => 17 * (1 - u) + 3, '#5ab02a', ink); put(g, coil);
      const hx = 88, hy = -18 - hit * 34; g.save(); g.translate(hx, hy); g.rotate(.5 - hit * .75); put(g, club); g.restore();
      arm(g, [[-50, -28], [-98, -14], [-86, 26 + q * 5]], 27, ink, '#6cc030', 5); put(g, body); arm(g, [[50, -28], [88, 14], [hx, hy]], 27, ink, '#6cc030', 5);
      for (const [a, b, m] of [[hx, hy, 1], [-86, 30 + q * 5, -1]]) { g.fillStyle = '#7ed038'; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 16, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fffbe0'; for (const c of [-9, 0, 9]) { g.beginPath(); g.moveTo(a + c - 3.6, b + 10); g.lineTo(a + c + m, b + 21); g.lineTo(a + c + 3.6, b + 10); g.closePath(); g.fill(); g.stroke(); } }
      g.save(); g.translate(0, -66); g.rotate(q * .06); g.scale(1.04, 1.04 + Math.sin(t * 3) * .015); put(g, head); if (t * .7 % 3 < .12) { g.fillStyle = '#5ab02a'; for (const m of [-1, 1]) { g.beginPath(); g.ellipse(m * 22, -16, 15, 14, 0, 0, TAU); g.fill(); } } g.restore(); g.restore();
    };
  });
})();
