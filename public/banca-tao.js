'use strict';
/* BẮN CÁ, PHẦN BẢY (v7.79): Ông Táo cưỡi cá chép, Na Tra đạp phong hoả luân, con trai ngậm ngọc. Tranh vẽ mới, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, vol, fin, scales, eyes, arm, ribbon, glow, sparkle, TAU, PI } = BancaArt.kit;

  /* ---------- Ông Táo cưỡi cá chép ---------- */
  BancaArt.add('ongtao', (k) => {
    const e = 1.25 / k, ink = '#3a0a08', skin = ['#ffe8cc', '#ffc898', '#e8905a'];
    const duoi = sprite(-74, -52, 14, 52, k, (x) => { for (const m of [-1, 1]) fin(x, P(`M6 ${m * 4} C-14 ${m * 10} -34 ${m * 44} -66 ${m * 46} C-60 ${m * 30} -58 ${m * 14} -44 ${m * 2} C-28 ${-m * 4} -8 ${-m * 4} 6 ${m * 4} Z`), [6, 0], [-62, m * 34], '#e8380c', '#ffd25a', [[-66, m * 46], [-54, m * 18]], ink, e * 1.7); });
    const ca = sprite(-104, -52, 122, 60, k, (x) => {
      fin(x, P('M-52 -28 C-34 -52 14 -54 44 -34 L40 -20 L-50 -18 Z'), [0, -20], [0, -50], '#ff6a1a', '#ffd25a', [[-30, -44], [10, -50]], ink, e * 1.6);
      const p = P('M-98 -4 C-74 -30 -30 -42 26 -36 C76 -32 108 -14 116 4 C104 26 72 40 22 42 C-30 44 -74 26 -98 6 Z');
      vol(x, p, lin(x, 0, -40, 0, 42, '#ff8a1a', [.45, '#ffb82e'], [.75, '#ffe8a0'], '#fff6dc'), { d: 14, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,230,.95)', deco: () => scales(x, null, -96, 62, -40, 34, 17, 'rgba(200,60,0,.65)', 'rgba(255,255,220,.8)') });
      stroke(x, P('M64 -30 C52 -10 54 16 66 36'), 'rgba(150,40,0,.7)', e * 3); shape(x, E(86, -8, 12, 12), '#fff', ink, e * 1.6); fill(x, E(89, -7, 7.4), '#1a0a04'); fill(x, E(86, -11, 2.8), '#fff'); shape(x, P('M106 2 C120 0 124 10 114 14 C108 14 104 8 106 2 Z'), '#ff9a7a', ink, e * 1.5); fill(x, E(76, 12, 9, 5), 'rgba(255,80,60,.45)');
      for (const m of [0, 1]) stroke(x, P(`M108 ${14 + m * 4} q${8 - m * 10} 14 ${2 - m * 8} 24`), '#c8420c', e * 3.4); // râu cá
      fin(x, P('M20 30 C10 44 -8 58 -26 56 C-22 42 -12 32 0 26 Z'), [12, 28], [-22, 54], '#e8380c', '#ffd25a', [[-14, 48]], ink, e * 1.5);
    });
    const ao = sprite(-64, -52, 66, 62, k, (x) => {
      for (const m of [-1, 1]) { shape(x, P(`M${m * 30} 44 L${m * 44} 40 L${m * 50} 56 Q${m * 40} 64 ${m * 26} 58 Z`), '#1a1a22', ink, e * 1.4); } // hia đen
      const p = P('M-38 -34 C-18 -46 20 -46 40 -34 C46 -12 52 22 60 46 C30 58 -28 58 -58 46 C-50 22 -44 -12 -38 -34 Z'); vol(x, p, lin(x, 0, -44, 0, 54, '#ff5a3a', '#d8182c', '#8a0a1c'), { d: 14, edge: ink, ew: e * 2 });
      stroke(x, P('M-54 42 C-26 52 28 52 56 42'), '#ffd23f', e * 5); for (const a of [-34, -12, 12, 34]) stroke(x, P(`M${a - 5} 40 q5 -9 10 0`), '#ffd23f', e * 2.2);
      shape(x, E(0, 2, 17, 17), rad(x, -4, -2, 0, 20, '#fff6b0', '#ffc21e', '#c07a00'), ink, e * 1.5); x.fillStyle = '#a3121c'; x.font = '900 22px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', 0, 3);
      shape(x, P('M-20 -43 C-8 -34 10 -34 22 -43 L18 -28 C8 -22 -8 -22 -16 -28 Z'), '#ffe27a', ink, e * 1.3); shape(x, P('M-44 20 C-16 30 18 30 46 20 L47 31 C18 41 -18 41 -47 31 Z'), lin(x, 0, 20, 0, 40, '#2a2a3a', '#0c0c14'), ink, e * 1.3); for (const a of [-28, 0, 28]) shape(x, E(a, 31 - Math.abs(a) * .08, 6, 5), '#7af0c0', '#ffd23f', e * 1.8);
    });
    const dau = sprite(-88, -78, 88, 56, k * 1.4, (x) => {
      for (const m of [-1, 1]) { const w = P(`M${m * 30} -40 C${m * 44} -56 ${m * 74} -58 ${m * 84} -46 C${m * 74} -32 ${m * 46} -30 ${m * 30} -32 Z`); vol(x, w, lin(x, 0, -56, 0, -32, '#4a4a62', '#12121c'), { d: 4, edge: '#ffc21e', ew: e * 2 }); shape(x, E(m * 34, 2, 8, 11), skin[1], ink, e * 1.4); } // cánh chuồn và tai
      const f = P('M-33 -12 C-36 -36 36 -36 33 -12 C36 14 20 32 0 33 C-20 32 -36 14 -33 -12 Z'); vol(x, f, rad(x, 0, -6, 4, 46, ...skin), { d: 8, shade: 'rgba(200,80,40,.25)', edge: ink, ew: e * 1.6 });
      eyes(x, e, 13, -4, 7.6, 8, ['#2a1206', '#6a3a1a', '#b8804a'], '#0c0402'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 4} -16 Q${m * 14} -23 ${m * 26} -15`), '#1a0c08', e * 4.8); fill(x, E(m * 23, 9, 8, 5.4), 'rgba(255,80,70,.5)'); } fill(x, E(0, 6, 5.6, 4.6), '#ff9a78');
      const mm = P('M-10 17 Q0 21 10 17 Q7 27 0 27 Q-7 27 -10 17 Z'); shape(x, mm, '#8a1420', ink, e * 1.1); for (const m of [-1, 1]) shape(x, P(`M0 11 C${m * 8} 8 ${m * 20} 12 ${m * 34} 26 C${m * 20} 24 ${m * 8} 20 0 15 Z`), '#1a1210', ink, e * .8); shape(x, P('M-9 28 Q0 33 9 28 C8 40 3 50 0 55 C-3 50 -8 40 -9 28 Z'), '#1a1210', ink, e); // ria mép, chòm râu
      const mu = P('M-36 -20 C-20 -30 20 -30 36 -20 L34 -44 C28 -50 20 -50 18 -54 C16 -72 -16 -72 -18 -54 C-20 -50 -28 -50 -34 -44 Z'); vol(x, mu, lin(x, 0, -72, 0, -20, '#5a5a78', '#1a1a28'), { d: 7, edge: ink, ew: e * 1.7, rim: 'rgba(200,200,255,.8)' }); stroke(x, P('M-35 -24 C-18 -34 18 -34 35 -24'), '#ffc21e', e * 5); shape(x, E(0, -40, 8.5, 9.5), rad(x, -2, -43, 0, 12, '#ffd0d0', '#ff2a3a', '#7a0010'), '#ffe27a', e * 2);
    });
    const so = sprite(-26, -40, 26, 42, k, (x) => { shape(x, P('M-16 -32 L16 -32 L16 32 L-16 32 Z'), lin(x, -16, 0, 16, 0, '#fff0c0', '#ffe09a', '#f0c060'), ink, e * 1.3); for (let i = 0; i < 3; i++) stroke(x, P(`M${-9 + i * 9} -22 V${20 - i * 5}`), '#a3121c', e * 3.2); for (const y of [-34, 34]) shape(x, P(`M-21 ${y - 4} h42 v8 h-42 Z`), lin(x, 0, y - 4, 0, y + 4, '#ff6a4a', '#8a0c14'), ink, e * 1.3); }); // tờ sớ
    return (g, t) => {
      const q = Math.sin(t * 2.4), bob = Math.sin(t * 1.8) * 6; g.save(); g.translate(0, bob); glow(g, '255,190,80', 0, -10, 185, .5 + q * .08);
      g.save(); g.translate(-90, 62); g.scale(1 - Math.abs(q) * .22, 1); g.rotate(q * .22); put(g, duoi); g.restore(); g.save(); g.translate(0, 62); g.rotate(q * .035); put(g, ca); g.restore();
      for (const m of [-1, 1]) ribbon(g, [m * 26, -34], [m * 66, -18 + q * 8], [m * 74, 14 - q * 10], [m * 108, 30 + Math.sin(t * 2.4 - 1) * 12], (u) => 8 + u * 9, '#ffc21e', '#8a4a00');
      put(g, ao); arm(g, [[-38, -24], [-60, -8], [-52, 14 + q * 2]], 19, ink, '#e8283a'); g.save(); g.translate(0, -74); g.rotate(q * .045); g.scale(1.1, 1.1); put(g, dau); g.restore();
      const hx = 70, hy = -32 + q * 5; arm(g, [[38, -24], [60, -6], [hx, hy]], 19, ink, '#e8283a'); at(g, so, hx + 6, hy - 18, .16 + q * .06, 1); for (const [a, b] of [[hx, hy], [-52, 15 + q * 2]]) { g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2.4; g.beginPath(); g.arc(a, b, 9.5, 0, TAU); g.fill(); g.stroke(); }
      sparkle(g, t, 6, 124, 90, 12, '#fff2a8', 0, -10); g.restore();
    };
  });

  /* ---------- Na Tra đạp phong hoả luân ---------- */
  BancaArt.add('natra', (k) => {
    const e = 1.25 / k, ink = '#4a0a1a', skin = ['#fff0e0', '#ffd4b0', '#f09a78'];
    const banh = sprite(-40, -40, 40, 40, k, (x) => { shape(x, E(0, 0, 32), rad(x, -6, -8, 2, 38, '#fff6b0', '#ffb81e', '#b05a00'), ink, e * 1.8); shape(x, E(0, 0, 21), '#7a0c14', ink, e * 1.4); for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); shape(x, P('M-3.4 0 L3.4 0 L5 -22 L-5 -22 Z'), '#ffd23f', ink, e); x.restore(); } shape(x, E(0, 0, 8), rad(x, -2, -2, 0, 9, '#fff', '#ff5a3a', '#8a0c14'), '#ffe27a', e * 1.8); });
    const chan = sprite(-34, -8, 34, 46, k, (x) => { for (const m of [-1, 1]) { shape(x, P(`M${m * 3} -4 L${m * 22} -4 C${m * 28} 12 ${m * 25} 22 ${m * 22} 26 L${m * 8} 26 Z`), lin(x, 0, 0, 0, 26, '#fff', '#c8d8ff'), ink, e * 1.5); shape(x, P(`M${m * 7} 24 L${m * 23} 24 L${m * 30} 39 Q${m * 18} 44 ${m * 7} 40 Z`), lin(x, 0, 24, 0, 42, '#ff5a7a', '#a80c3a'), ink, e * 1.5); } });
    const than = sprite(-46, -42, 46, 34, k, (x) => {
      const p = P('M-31 -28 C-14 -38 14 -38 31 -28 C36 -10 32 4 36 24 C14 32 -14 32 -36 24 C-32 4 -36 -10 -31 -28 Z'); vol(x, p, lin(x, 0, -36, 0, 30, '#ff6a8a', '#e0184a', '#8a0830'), { d: 11, edge: ink, ew: e * 1.9 });
      for (let i = -3; i <= 3; i++) { x.save(); x.translate(i * 9.4, 13 - Math.abs(i) * .6); x.rotate(-i * .1); shape(x, P('M-7 -2 C-8 9 -3 18 0 22 C3 18 8 9 7 -2 Z'), lin(x, 0, 0, 0, 22, i % 2 ? '#ffb0d0' : '#ffd8e8', '#ff5a9a'), ink, e * 1.1); x.restore(); } // váy cánh sen
      shape(x, P('M-34 8 C-12 16 12 16 34 8 L34 17 C12 25 -12 25 -34 17 Z'), lin(x, 0, 8, 0, 24, '#fff0a0', '#e8a020'), ink, e * 1.3); for (let i = 0; i < 5; i++) { x.save(); x.translate((i - 2) * 13, -27 + Math.abs(i - 2) * 1.5); x.rotate((i - 2) * -.32); shape(x, P('M-9 -4 C-8 8 -3 14 0 17 C3 14 8 8 9 -4 Z'), i % 2 ? '#7ae08a' : '#4ac86a', '#0c5a2a', e * 1.1); x.restore(); } // cổ áo lá sen
    });
    const dau = sprite(-56, -72, 56, 42, k * 1.4, (x) => {
      for (const m of [-1, 1]) { shape(x, E(m * 28, -44, 15, 16), rad(x, m * 28 - 4, -50, 2, 20, '#5a4a7a', '#1c1430'), ink, e * 1.6); shape(x, P(`M${m * 20} -34 C${m * 30} -28 ${m * 38} -30 ${m * 42} -36 L${m * 48} -22 L${m * 40} -24 L${m * 34} -14 Z`), '#ff3a5a', ink, e * 1.2); } // hai búi tóc, nơ đỏ
      const toc = P('M-40 8 C-50 -30 -30 -52 0 -52 C30 -52 50 -30 40 8 Z'); vol(x, toc, lin(x, 0, -52, 0, 8, '#4a3a6a', '#1c1430'), { d: 7, edge: ink, ew: e * 1.7 }); for (const m of [-1, 1]) shape(x, E(m * 36, 2, 7, 9), skin[1], ink, e * 1.3);
      const f = P('M-34 -8 C-36 -34 36 -34 34 -8 C36 16 20 33 0 34 C-20 33 -36 16 -34 -8 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...skin), { d: 7, shade: 'rgba(220,90,80,.2)', edge: ink, ew: e * 1.5 });
      eyes(x, e, 14, 1, 9.4, 10.5, ['#5a0c1a', '#d8283a', '#ff9a7a'], '#1a0408'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 5} -13 Q${m * 16} -21 ${m * 28} -17`), '#2a1a3a', e * 3.8); fill(x, E(m * 24, 14, 7, 4.6), 'rgba(255,90,110,.5)'); }
      stroke(x, P('M-2 11 q3 2.4 5 0'), 'rgba(180,70,60,.8)', e * 1.4); const mm = P('M-10 18 Q2 20 12 15 Q10 27 1 27 Q-7 26 -10 18 Z'); shape(x, mm, '#9a1428', ink, e * 1.1); x.save(); x.clip(mm); fill(x, P('M-12 14 L14 12 L14 20 L-12 21 Z'), '#fff'); x.restore();
      shape(x, P('M0 -30 C5 -24 5 -18 0 -13 C-5 -18 -5 -24 0 -30 Z'), '#ff2a3a', '#8a0010', e); for (const [a, b] of [[-26, -26], [-13, -31], [13, -31], [26, -26]]) shape(x, P(`M${a - 10} -46 Q${a} -40 ${a} ${b + 12} Q${a + 9} -36 ${a + 10} -46 Z`), '#2a1f48', ink, e); // ấn son, tóc mái
    });
    const thuong = sprite(-22, -132, 22, 124, k, (x) => { shape(x, P('M-4 -88 H4 V120 H-4 Z'), lin(x, -4, 0, 4, 0, '#8a1a1a', '#ff7a5a', '#7a0c0c'), ink, e * 1.4); shape(x, P('M0 -130 C16 -112 14 -98 5 -86 L-5 -86 C-14 -98 -16 -112 0 -130 Z'), lin(x, -12, 0, 12, 0, '#ffffff', '#a8c8e8'), ink, e * 1.6); stroke(x, P('M0 -124 V-90'), 'rgba(60,90,130,.6)', e * 1.6); for (let i = -3; i <= 3; i++) stroke(x, P(`M${i} -84 q${i * 3} 8 ${i * 4} 20`), '#ff2a3a', e * 4); shape(x, P('M-8 -90 h16 v8 h-16 Z'), '#ffd23f', ink, e * 1.3); });
    const lua = (g, x, y, r, t, s) => { g.save(); g.translate(x, y); for (const [w, c] of [[1.62, '#ff5a1a'], [1.3, '#ffd23f']]) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * s, l = r * (w + Math.sin(t * 11 + i * 2) * .16); const d = Math.sign(s), tip = a - d * .55; g.fillStyle = c; g.beginPath(); g.moveTo(Math.cos(a - .5) * r * .92, Math.sin(a - .5) * r * .92); g.quadraticCurveTo(Math.cos(a - .3 * d) * l * .96, Math.sin(a - .3 * d) * l * .96, Math.cos(tip) * l * 1.12, Math.sin(tip) * l * 1.12); g.quadraticCurveTo(Math.cos(a + .35 * d) * l * .98, Math.sin(a + .35 * d) * l * .98, Math.cos(a + .5) * r * .92, Math.sin(a + .5) * r * .92); g.fill(); } g.restore(); };
    return (g, t) => {
      const q = Math.sin(t * 2.3), bob = Math.sin(t * 1.8) * 6; g.save(); g.translate(0, bob); glow(g, '255,130,90', 0, 0, 180, .5 + q * .08);
      for (const m of [-1, 1]) { const x = m * 33, y = 78 + q * m * 3; lua(g, x, y, 31, t, 5); at(g, banh, x, y, t * 6, 1); }
      for (const m of [-1, 1]) ribbon(g, [m * 24, -20], [m * 84, -64 + q * 12], [m * 92, 20 - q * 12], [m * 128, 26 + Math.sin(t * 2.3 - 1) * 18], (u) => 9 + Math.sin(u * PI) * 6, '#ff3a5a', '#7a0820'); // Hỗn Thiên Lăng
      g.save(); g.translate(0, 28); g.scale(1.15, 1.15); put(g, chan); g.restore(); arm(g, [[-28, -20], [-54, -8], [-66, -30 + q * 4]], 13, ink, skin[1]); put(g, than); g.save(); g.translate(0, -62); g.rotate(q * .06); g.scale(1.14, 1.14); put(g, dau); g.restore();
      g.save(); g.translate(-68, -40 + q * 4); g.rotate(t * 2.2); g.strokeStyle = ink; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke(); g.strokeStyle = '#ffc21e'; g.lineWidth = 8; g.stroke(); g.strokeStyle = '#fff6b0'; g.lineWidth = 2.6; g.beginPath(); g.arc(0, 0, 22.5, 0, TAU); g.stroke(); g.fillStyle = '#ff2a3a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(Math.cos(i * PI / 2) * 21, Math.sin(i * PI / 2) * 21, 3, 0, TAU); g.fill(); } g.restore(); // vòng Càn Khôn
      const hx = 62, hy = -8 + q * 4; at(g, thuong, hx, hy, .34 + q * .05, .95); arm(g, [[28, -20], [48, 2], [hx, hy]], 13, ink, skin[1]); for (const [a, b] of [[hx, hy], [-66, -30 + q * 4]]) { g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2.2; g.beginPath(); g.arc(a, b, 8.4, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = '#ffc21e'; g.lineWidth = 4; g.beginPath(); g.arc(a - Math.sign(a) * 6, b + 7, 7, -.6, 2.2); g.stroke(); }
      sparkle(g, t, 7, 116, 100, 13, '#fff0c0', 0, -10); g.restore();
    };
  });

  /* ---------- con trai ngậm ngọc: há ra thấy ngọc, khép lại thì tối ---------- */
  BancaArt.add('trai', (k0) => {
    const k = k0 * 2.4, e = 1.25 / k, ink = '#4a1a4a', vo = (x, m) => { const p = P(`M-34 0 C-40 ${m * 14} -38 ${m * 28} -28 ${m * 32} Q-22 ${m * 38} -14 ${m * 36} Q-6 ${m * 42} 2 ${m * 37} Q12 ${m * 42} 18 ${m * 35} Q28 ${m * 35} 32 ${m * 26} C40 ${m * 16} 38 ${m * 6} 34 0 Z`); vol(x, p, lin(x, 0, 0, 0, m * 40, '#c86ac0', '#ffb8dc', '#ffe8f4'), { d: 7, edge: ink, ew: e * 1.8, rim: 'rgba(255,255,255,.9)', deco: () => { for (let i = -3; i <= 3; i++) stroke(x, P(`M${i * 4} ${m * 2} Q${i * 9} ${m * 18} ${i * 10.5} ${m * 38}`), 'rgba(160,50,140,.5)', e * 2); for (const r of [14, 25]) stroke(x, P(`M${-34} ${m * r * .5} Q0 ${m * r * 1.7} 34 ${m * r * .5}`), 'rgba(255,255,255,.55)', e * 1.6); } }); };
    const duoi = sprite(-42, -4, 42, 44, k, (x) => { vo(x, 1); }), tren = sprite(-42, -44, 42, 4, k, (x) => vo(x, -1)), long = sprite(-36, -14, 36, 16, k, (x) => { shape(x, P('M-32 0 C-20 -12 20 -12 32 0 C22 14 -22 14 -32 0 Z'), rad(x, 0, 2, 2, 34, '#ffd0e4', '#ff7ab0', '#a82a6a'), ink, e * 1.4); });
    return (g, t) => { const mo = Math.max(0, Math.sin(t * 1.3)) ** .6, q = Math.sin(t * 2.1) * .06; g.save(); g.scale(2.4, 2.4); g.rotate(q); put(g, duoi); put(g, long); if (mo > .05) { glow(g, '255,240,250', 0, -6, 46 * mo, .9); const r = 12, m = g.createRadialGradient(-4, -11, 1, 0, -6, r); m.addColorStop(0, '#ffffff'); m.addColorStop(.55, '#ffe8f6'); m.addColorStop(1, '#b8a0d8'); g.fillStyle = m; g.beginPath(); g.arc(0, -6, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,80,150,.7)'; g.lineWidth = 1.4; g.stroke(); } g.save(); g.translate(0, -2); g.transform(1, 0, 0, 1 - mo * .42, 0, -mo * 15); put(g, tren); for (const m of [-1, 1]) { g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 1.6; g.beginPath(); g.arc(m * 11, -20, 6.4, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1a0a1a'; g.beginPath(); g.arc(m * 11 + 1.4, -19, 3.4, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(m * 11, -21, 1.3, 0, TAU); g.fill(); } g.restore(); if (mo > .6) sparkle(g, t, 3, 26, 18, 7, '#ffffff', 0, -8); g.restore(); };
  });
})();
