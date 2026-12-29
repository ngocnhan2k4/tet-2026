'use strict';
/* BẮN CÁ, PHẦN BA (v7.64): ba trùm từ chuyện xưa, vẽ mới hoàn toàn: Tề Thiên Đại Thánh, Thuỷ Tinh, Chằn Tinh; rồi Kình Ngư nhả ngọc, cá tiếp đạn, mực ống, cá mặt trăng (v7.66). Hệ đơn vị r = 100 như banca-bien.js. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, scales, eye, bez, taper, glow, sparkle, TAU, PI } = BancaArt.kit;
  const arm = (g, pts, w, edge, col, ew = 4) => { g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]); g.quadraticCurveTo(...pts[1], ...pts[2]); g.strokeStyle = edge; g.lineWidth = w + ew; g.stroke(); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }; // cánh tay: vai, khuỷu, cổ tay
  const ribbon = (g, a, b, c, d, w, col, edge) => { const f = taper(bez(a, b, c, d), w, 20); g.fillStyle = col; g.fill(f); g.strokeStyle = edge; g.lineWidth = 2.4; g.lineJoin = 'round'; g.stroke(f); };
  function eyes(x, e, dx, y, rx, ry, iris, lash, slit) { // cặp mắt to nhìn thẳng
    for (const m of [-1, 1]) { const c = m * dx, w = E(c, y, rx, ry); fill(x, w, '#fff'); x.save(); x.clip(w); fill(x, E(c + 1, y + 1, rx * .8, ry * .86), lin(x, 0, y - ry, 0, y + ry, ...iris)); fill(x, slit ? E(c + 1, y, rx * .2, ry * .72) : E(c + 1, y, rx * .4, ry * .46), '#0c0408'); fill(x, E(c + rx * .36, y - ry * .36, rx * .28), '#fff'); x.restore(); stroke(x, w, lash, e * 1.8); }
  }

  Object.assign(BancaArt.kit, { arm, ribbon, eyes }); // banca-tao.js dùng lại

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
  /* ---------- Kình Ngư nhả ngọc: cá voi vua mình khảm vàng, há miệng phun ngọc ---------- */
  BancaArt.add('kinhngu', (k) => {
    const e = 1.25 / k, ink = '#0a1440', gold = (x, a, b) => lin(x, 0, a, 0, b, '#fff6b0', '#ffc21e', '#a85a00');
    const tail = sprite(-92, -64, 16, 64, k, (x) => fin(x, P('M10 -12 C-14 -18 -34 -50 -84 -58 C-74 -34 -58 -14 -48 0 C-58 14 -74 34 -84 58 C-34 50 -14 18 10 12 Z'), [6, 0], [-82, 0], '#3a5ae0', '#8ad8ff', [[-78, -52], [-52, -8], [-52, 8], [-78, 52]], ink, e * 1.8));
    const body = sprite(-122, -92, 132, 88, k, (x) => {
      const p = P('M-118 -8 C-86 -58 -34 -84 26 -80 C86 -76 124 -44 126 -10 C118 -6 104 0 92 4 C104 12 116 18 120 26 C104 62 56 82 4 78 C-50 74 -92 36 -118 10 Z');
      vol(x, p, lin(x, 0, -84, 0, 80, '#7aa8ff', [.35, '#3450d8'], '#1a1f86'), { d: 26, edge: ink, ew: e * 2.2, rim: 'rgba(200,235,255,.95)', deco: () => { const b = P('M124 26 C92 8 40 14 -10 24 C-50 32 -90 20 -126 4 L-126 96 L136 96 Z'); fill(x, b, lin(x, 0, 10, 0, 80, '#ffffff', '#bfe0ff', '#7aa8e8')); for (let i = 0; i < 7; i++) stroke(x, P(`M${110 - i * 6} ${30 + i * 7} C60 ${26 + i * 9} 0 ${34 + i * 8} ${-70 + i * 8} ${28 + i * 7}`), 'rgba(50,90,190,.38)', e * 2); for (const [a, b, r] of [[-70, -26, 9], [-44, -48, 7], [-88, -8, 5], [-22, -30, 6]]) fill(x, E(a, b, r), 'rgba(170,215,255,.5)'); } });
      shape(x, P('M126 -10 C118 -6 104 0 92 4 C104 12 116 18 120 26 C100 24 78 14 70 4 C84 -6 106 -12 126 -10 Z'), rad(x, 84, 6, 2, 46, '#ff6a7a', '#8a1030'), ink, e * 1.7);
      shape(x, P('M-34 -76 C-22 -54 -22 40 -34 72 L-18 76 C-6 40 -6 -52 -16 -80 Z'), gold(x, -78, 74), '#7a4600', e * 1.4); for (const y of [-52, -18, 18, 50]) shape(x, E(-20 - Math.abs(y) * .06, y, 7, 8), rad(x, -22, y - 3, 0, 10, '#ffd0dc', '#ff1844', '#700018'), '#fff0a0', e * 1.2); // đai vàng khảm ngọc
      gloss(x, p, 20, -58, 56, 10, .9, -.04); fill(x, E(64, 0, 12, 7), 'rgba(255,120,170,.42)'); eye(x, 66, -24, 15, '#e08a10', '#fff0a0'); stroke(x, P('M46 -44 Q66 -56 84 -42'), ink, e * 4);
    });
    const flip = sprite(-60, -12, 24, 60, k, (x) => fin(x, P('M14 -6 C0 22 -24 46 -54 54 C-46 30 -40 12 -28 -6 Z'), [0, -4], [-48, 50], '#5a7cf0', '#1f2c9a', [[-50, 50], [-36, 26]], ink, e * 1.6));
    const crown = sprite(-34, -44, 34, 14, k, (x) => { const p = P('M-28 8 C-10 2 10 2 28 8 L32 -20 L16 -10 L0 -40 L-16 -10 L-32 -20 Z'); vol(x, p, gold(x, -40, 8), { d: 6, edge: '#7a4600', ew: e * 1.6 }); shape(x, E(0, -10, 6, 7), rad(x, -2, -12, 0, 9, '#d8fff0', '#10c088', '#035838'), '#fff0a0', e * 1.2); for (const [a, b] of [[0, -40], [-32, -21], [32, -21]]) shape(x, E(a, b, 3.6), '#fff', '#7a4600', e * .8); });
    return (g, t) => {
      const q = Math.sin(t * 2.4), bob = Math.sin(t * 1.6) * 5; g.save(); g.translate(-4, bob); glow(g, '110,160,255', 0, 0, 190, .5 + q * .08); at(g, tail, -110, 0, q * .22, .82 + Math.cos(t * 2.4) * .18, 1); at(g, body, 0, 0, q * .02); at(g, flip, -6, 40, .1 + q * .28, 1.05); at(g, crown, 28, -78, -.03, 1.1);
      for (let i = 0; i < 5; i++) { const u = (t * .7 + i * .2) % 1, a = -.5 + i * .27, x = 96 + Math.cos(a) * u * 76, y = 8 + Math.sin(a) * u * 60 + u * u * 24, r = 8 - u * 3; g.globalAlpha = 1 - u * u; g.fillStyle = ['#ffffff', '#ffd23f', '#8affd0', '#ff9ac0', '#9adcff'][i]; g.strokeStyle = 'rgba(20,30,90,.7)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - r * .3, y - r * .35, r * .3, 0, TAU); g.fill(); } g.globalAlpha = 1; // ngọc phun ra từ miệng
      sparkle(g, t, 5, 120, 80, 13, '#fff6c0'); g.restore();
    };
  });

  /* ---------- Cá tiếp đạn: cá tròn đội mũ cối, quàng dây đạn vàng ---------- */
  BancaArt.add('tiepdan', (k) => {
    const e = 1.4 / k, ink = '#4a1604';
    const tail = sprite(-66, -52, 14, 52, k, (x) => fin(x, P('M8 -12 C-12 -20 -32 -46 -60 -46 C-52 -24 -50 -10 -46 0 C-50 10 -52 24 -60 46 C-32 46 -12 20 8 12 Z'), [4, 0], [-58, 0], '#ff8a1e', '#ffe07a', [[-56, -40], [-46, 0], [-56, 40]], ink, e * 1.8));
    const body = sprite(-98, -98, 100, 92, k, (x) => {
      fin(x, P('M-40 62 C-50 78 -62 86 -74 88 C-62 70 -58 58 -56 48 Z'), [-46, 60], [-70, 84], '#ff8a1e', '#ffe07a', [[-68, 82]], ink, e * 1.4);
      const p = P('M-92 0 C-88 -52 -44 -78 8 -78 C60 -78 94 -44 94 0 C94 44 60 80 8 80 C-44 80 -88 52 -92 0 Z'); vol(x, p, rad(x, 18, -30, 8, 120, '#fff0a0', '#ffa62a', '#e0560c'), { d: 24, edge: ink, ew: e * 2.2, deco: () => { fill(x, E(26, 58, 78, 44), 'rgba(255,248,214,.85)'); } });
      x.save(); x.clip(p); stroke(x, P('M-96 -34 C-40 -20 10 20 40 90'), '#5a3210', e * 20); stroke(x, P('M-96 -34 C-40 -20 10 20 40 90'), '#8a5420', e * 14);
      for (let i = 0; i < 8; i++) { const u = i / 7, a = bez([-88, -32], [-40, -20], [10, 20], [36, 78])(u); x.save(); x.translate(a[0], a[1]); x.rotate(.35 + u * .8 - .8); shape(x, P('M-5 15 L-5 -8 Q0 -22 5 -8 L5 15 Z'), lin(x, -5, 0, 5, 0, '#b86a00', '#fff2a0', '#b86a00'), '#5a2e00', e * 1.1); stroke(x, P('M-5 9 h10'), '#7a4600', e * 1.4); x.restore(); } x.restore();
      gloss(x, p, 10, -56, 42, 9, .8, -.05); eye(x, 46, -14, 17, '#1f7a3c', '#c8ff9a'); stroke(x, P('M28 -38 L64 -32'), ink, e * 5); fill(x, E(56, 14, 11, 7), 'rgba(255,90,60,.45)'); stroke(x, P('M66 26 Q80 28 88 18'), ink, e * 3.4);
      const hat = P('M-50 -62 C-46 -98 52 -104 66 -58 C84 -54 90 -48 88 -42 C40 -56 -20 -58 -66 -46 C-70 -54 -62 -60 -50 -62 Z'); vol(x, hat, lin(x, 0, -98, 0, -44, '#a8c85a', '#5a8a2a', '#2c5210'), { d: 9, edge: '#1c3408', ew: e * 1.9 }); const s = new Path2D(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4.6 : 11, a = -PI / 2 + i * PI / 5; s[i ? 'lineTo' : 'moveTo'](14 + Math.cos(a) * r, -74 + Math.sin(a) * r); } s.closePath(); shape(x, s, '#ffd23f', '#a83a00', e * 1.1);
    });
    const side = sprite(-46, -14, 16, 32, k, (x) => fin(x, P('M10 -8 C-10 -10 -34 -2 -42 14 C-28 26 -8 24 8 12 Z'), [6, 0], [-38, 14], '#ffb83a', '#fff0a0', [[-36, 12], [-20, 20]], ink, e * 1.5));
    return (g, t) => { const q = Math.sin(t * 6), bob = Math.sin(t * 2.2) * 4; g.save(); g.translate(0, bob); glow(g, '255,190,60', 0, 0, 150, .4); at(g, tail, -84, 0, q * .2, .85 + Math.cos(t * 6) * .15, 1); put(g, body); at(g, side, -8, 26, q * .35); sparkle(g, t, 4, 100, 80, 13, '#fff2a8'); g.restore(); };
  });

  /* ---------- mực ống: bơi giật lùi, râu kéo phía sau ---------- */
  BancaArt.add('mucong', (k) => {
    const e = 1.6 / k, ink = '#5a0c3c';
    const body = sprite(-46, -72, 146, 72, k, (x) => {
      for (const m of [-1, 1]) fin(x, P(`M126 ${m * 6} C100 ${m * 14} 84 ${m * 40} 62 ${m * 66} C54 ${m * 48} 50 ${m * 34} 40 ${m * 24} Z`), [100, m * 10], [62, m * 62], '#ff8ab8', '#ffd0e4', [[64, m * 58], [82, m * 34]], ink, e * 1.6);
      const p = P('M140 0 C116 -20 70 -38 20 -36 C-8 -36 -34 -30 -40 0 C-34 30 -8 36 20 36 C70 38 116 20 140 0 Z'); vol(x, p, lin(x, 0, -38, 0, 38, '#ffd8e8', '#ff7ab0', '#c8286e'), { d: 13, edge: ink, ew: e * 2, deco: () => { for (const [a, b, r] of [[100, -4, 4], [80, 10, 5], [66, -14, 5.5], [44, 6, 4], [90, -14, 3], [50, -24, 3.5], [62, 24, 3.5]]) fill(x, E(a, b, r), 'rgba(170,20,90,.45)'); } }); gloss(x, p, 54, -20, 42, 6, .85, .1);
      fill(x, E(4, 16, 9, 5), 'rgba(255,60,120,.45)'); eye(x, 0, -4, 15, '#3a1c8a', '#c8a8ff'); stroke(x, P('M14 18 Q22 24 30 18'), ink, e * 2.4);
    });
    return (g, t) => { const push = Math.sin(t * 3.4); g.save(); g.translate(-12 + push * 6, Math.sin(t * 1.9) * 4); for (let i = 0; i < 7; i++) { const y = -24 + i * 8, l = i === 1 || i === 5 ? 118 : 78, w = Math.sin(t * 3.4 - .8 + i * .5) * 10; ribbonM(g, [-28, y], [-60, y * 1.3 + w], [-28 - l * .7, y * (1.2 - push * .3) - w], [-28 - l + push * 6, y * 1.5 + w * 1.2], i === 1 || i === 5); } at(g, body, 0, 0, 0, 1 + push * .03, 1 - push * .05); g.restore(); };
    function ribbonM(g, a, b, c, d, long) { ribbon(g, a, b, c, d, (u) => (long && u > .82 ? 8 * Math.sin((u - .82) / .18 * PI) + 2 : 6.5 * (1 - u) + 2), long ? '#ff9ac4' : '#f0609c', ink); }
  });

  /* ---------- cá mặt trăng: đĩa bạc tròn vo, hai vây dài như cánh buồm ---------- */
  BancaArt.add('mattrang', (k) => {
    const e = 1.4 / k, ink = '#1c2c4c';
    const sail = (m) => sprite(-34, m < 0 ? -72 : -14, 34, m < 0 ? 14 : 72, k, (x) => fin(x, P(`M-26 ${m * -8} C-24 ${m * 30} -18 ${m * 56} -4 ${m * 68} C10 ${m * 50} 22 ${m * 24} 28 ${m * -8} Z`), [0, 0], [-4, m * 66], '#7a98c0', '#d8e8f8', [[-6, m * 62], [-14, m * 40], [10, m * 40]], ink, e * 1.7)), up = sail(-1), dn = sail(1);
    const body = sprite(-98, -84, 98, 84, k, (x) => {
      const p = P('M-78 -46 C-52 -82 34 -86 70 -46 C84 -32 92 -16 94 0 C92 16 84 32 70 46 C34 86 -52 82 -78 46 C-92 34 -90 20 -84 10 C-92 4 -92 -4 -84 -10 C-90 -20 -92 -34 -78 -46 Z'); vol(x, p, rad(x, 10, -24, 8, 120, '#ffffff', '#c4d6ec', '#6a88b4'), { d: 22, edge: ink, ew: e * 2.1, deco: () => { for (const [a, b, r] of [[-36, -28, 13], [-52, 16, 10], [-8, -48, 8], [-18, 30, 15], [26, 52, 9], [-62, -12, 6], [12, 4, 6]]) { fill(x, E(a, b, r), 'rgba(90,120,170,.36)'); stroke(x, P(`M${a - r * .8} ${b + r * .5} A${r} ${r} 0 0 0 ${a + r * .8} ${b + r * .5}`), 'rgba(255,255,255,.6)', e * 1.6); } } }); // vết lõm như mặt trăng
      gloss(x, p, 6, -62, 40, 7, .9, -.04); eye(x, 54, -14, 16, '#2a5aa8', '#a8e4ff'); fill(x, E(62, 12, 10, 6), 'rgba(255,120,150,.4)'); shape(x, E(88, 8, 6, 8), '#8a3a4c', ink, e * 1.6);
    });
    const side = sprite(-34, -16, 12, 22, k, (x) => fin(x, P('M8 -8 C-10 -14 -28 -6 -30 6 C-22 18 -6 16 8 8 Z'), [4, 0], [-28, 4], '#a8c0e0', '#e8f4ff', [[-26, 4]], ink, e * 1.4));
    return (g, t) => { const q = Math.sin(t * 2.6); g.save(); g.translate(0, Math.sin(t * 1.5) * 5); g.rotate(Math.sin(t * 1.3) * .05); glow(g, '215,232,255', 0, 0, 140, .38); at(g, up, -22, -66, q * .22); at(g, dn, -22, 66, -q * .22); put(g, body); at(g, side, 8, 16, q * .4); g.restore(); };
  });
})();
