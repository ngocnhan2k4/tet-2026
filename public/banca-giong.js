'use strict';
/* BẮN CÁ, PHẦN TÁM (v7.87): Thánh Gióng cưỡi ngựa sắt phun lửa, Chị Hằng ngồi trăng ôm thỏ ngọc, cá vàng ba đuôi. Tranh vẽ mới, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, vol, fin, scales, eyes, arm, ribbon, glow, sparkle, TAU } = BancaArt.kit;

  /* ---------- Thánh Gióng cưỡi ngựa sắt ---------- */
  BancaArt.add('giong', (k) => {
    const e = 1.25 / k, ink = '#1a1420', skin = ['#ffe8cc', '#ffc898', '#e8905a'], SAT = ['#f0f6ff', '#9ab0cc', '#48587a'];
    const minh = sprite(-82, -34, 84, 48, k, (x) => {
      const p = P('M-70 -10 C-72 -30 -40 -32 -10 -26 C18 -22 40 -34 60 -26 C80 -16 80 12 66 26 C46 38 20 30 -4 34 C-32 42 -64 38 -72 16 Z'); vol(x, p, lin(x, 0, -30, 0, 38, ...SAT), { d: 13, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.95)' });
      for (const [a, b] of [[-40, 3], [-8, 6], [30, 2]]) stroke(x, P(`M${a} -26 Q${a - 8} ${b} ${a + 2} 34`), 'rgba(30,40,70,.45)', e * 2.4); for (const [a, b] of [[-56, -12], [-56, 16], [-24, -16], [-24, 24], [12, -14], [12, 22], [54, -14], [58, 12]]) shape(x, E(a, b, 3, 3), '#e8f0ff', 'rgba(30,40,70,.8)', e); // đinh tán
      shape(x, P('M-34 -34 C-14 -26 8 -26 26 -34 L32 6 C14 16 -20 16 -38 8 Z'), lin(x, 0, -34, 0, 14, '#ff5a3a', '#a80c1c'), ink, e * 1.5); stroke(x, P('M-37 4 C-20 12 14 12 31 2'), '#ffd23f', e * 4.4); // yên đỏ
    });
    const dau = sprite(-34, -74, 66, 38, k, (x) => {
      const c = P('M-30 32 C-30 2 -14 -26 -2 -44 L4 -66 L14 -48 C26 -50 34 -42 42 -30 L60 -8 C64 2 56 12 46 10 L26 2 C20 4 16 14 18 34 Z'); vol(x, c, lin(x, -20, -50, 30, 30, ...SAT), { d: 10, edge: ink, ew: e * 2.1, rim: 'rgba(255,255,255,.95)' });
      stroke(x, P('M10 -34 C18 -18 20 -8 24 2 M22 -4 L52 -16'), '#c1272d', e * 4.6); shape(x, E(23, -2, 4, 4), '#ffd23f', ink, e); shape(x, E(20, -32, 6.4, 5.4), '#fff4b0', ink, e * 1.4); fill(x, E(22, -31, 3), '#ff3a1a'); shape(x, E(54, -4, 3, 2.4), '#2a1a2a', null, 0); stroke(x, P('M60 2 L46 5'), ink, e * 2); // dây cương, mắt đỏ lửa
    });
    const nguoi = sprite(-44, -46, 44, 36, k, (x) => {
      const p = P('M-28 -26 C-12 -36 12 -36 28 -26 C33 -8 30 8 34 28 C14 36 -14 36 -34 28 C-30 8 -33 -8 -28 -26 Z'); vol(x, p, lin(x, 0, -34, 0, 34, '#ffe89a', '#f0a81e', '#a05a08'), { d: 10, edge: ink, ew: e * 1.9 });
      for (let r = 0; r < 3; r++) for (let i = -2; i <= 2; i++) stroke(x, P(`M${i * 11 - 6 + (r % 2) * 5} ${-10 + r * 11} q6 8 12 0`), 'rgba(120,60,0,.65)', e * 1.7); shape(x, P('M-35 16 C-12 24 12 24 35 16 L35 25 C12 33 -12 33 -35 25 Z'), '#c1272d', ink, e * 1.3); shape(x, E(0, -10, 9, 9), rad(x, -2, -13, 0, 11, '#ffd0d0', '#ff2a3a', '#7a0010'), '#fff0a0', e * 2);
    });
    const mat = sprite(-46, -74, 46, 42, k * 1.4, (x) => {
      for (const m of [-1, 1]) shape(x, E(m * 34, 2, 7, 9.5), skin[1], ink, e * 1.3); const f = P('M-33 -10 C-35 -34 35 -34 33 -10 C35 16 20 32 0 33 C-20 32 -35 16 -33 -10 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...skin), { d: 7, shade: 'rgba(210,90,50,.22)', edge: ink, ew: e * 1.6 });
      eyes(x, e, 13.5, 0, 8.4, 9.2, ['#2a1206', '#6a3a1a', '#c08a4a'], '#0c0402'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 4} -10 Q${m * 14} -21 ${m * 27} -17`), '#1a0c08', e * 5.4); fill(x, E(m * 23, 13, 7, 4.6), 'rgba(255,90,70,.45)'); } stroke(x, P('M-3 11 q3 2.6 6 0'), 'rgba(180,80,40,.8)', e * 1.6); const mm = P('M-12 18 Q0 21 12 18 Q9 28 0 28 Q-9 28 -12 18 Z'); shape(x, mm, '#8a1420', ink, e * 1.2); x.save(); x.clip(mm); fill(x, P('M-13 15 L13 15 L13 21 L-13 21 Z'), '#fff'); x.restore();
      const mu = P('M-38 -12 C-42 -46 -20 -58 0 -58 C20 -58 42 -46 38 -12 C28 -22 14 -25 0 -25 C-14 -25 -28 -22 -38 -12 Z'); vol(x, mu, lin(x, 0, -58, 0, -12, ...SAT), { d: 8, edge: ink, ew: e * 1.8, rim: 'rgba(255,255,255,.95)' }); shape(x, P('M-7 -57 L0 -73 L7 -57 Z'), '#ffd23f', ink, e * 1.4); stroke(x, P('M-37 -16 C-22 -28 22 -28 37 -16'), '#ffc21e', e * 5); shape(x, P('M0 -44 L7 -34 L0 -25 L-7 -34 Z'), '#ff2a3a', '#ffe27a', e * 1.8);
    });
    const tre = sprite(-40, -112, 44, 44, k, (x) => { // bụi tre đằng ngà nhổ bên đường
      for (const [a, r, h] of [[-9, -.14, 96], [0, 0, 106], [9, .16, 92]]) { x.save(); x.translate(a * .5, 34); x.rotate(r); shape(x, P(`M-4.6 0 L-3.6 ${-h} L3.6 ${-h} L4.6 0 Z`), lin(x, -4, 0, 4, 0, '#fff0a0', '#e8c83a', '#a07a10'), ink, e * 1.4); for (let i = 1; i < 6; i++) stroke(x, P(`M-5 ${-h * i / 6} h10`), '#8a6a10', e * 2.2); for (let i = 2; i < 7; i++) for (const m of [-1, 1]) { x.save(); x.translate(0, -h * i / 6.6); x.rotate(m * (.9 + i * .05)); shape(x, P('M0 0 C6 -8 5 -20 0 -30 C-5 -20 -6 -8 0 0 Z'), lin(x, 0, 0, 0, -30, '#3a9a3a', '#a0e060'), '#1a5a1a', e); x.restore(); } x.restore(); }
      shape(x, E(0, 36, 12, 7), '#7a5230', ink, e * 1.4);
    });
    const lua = (g, x, y, l, a, t, r = 15) => { // lưỡi lửa: thân thuôn, uốn lượn, ba lớp màu
      g.save(); g.translate(x, y); g.rotate(a); for (const [w, c] of [[1, '#ff4a12'], [.74, '#ff9a1e'], [.46, '#fff08a']]) { const tr = [], du = []; for (let i = 0; i <= 10; i++) { const u = i / 10, m = Math.sin(u * 5 - t * 11) * 8 * u * w, b = r * w * Math.sin(Math.PI * Math.min(1, .28 + u * .72)) * (1 + Math.sin(u * 9 - t * 15) * .16); tr.push([l * w * u, m - b]); du.unshift([l * w * u, m + b]); } g.fillStyle = c; g.beginPath(); [...tr, ...du].forEach(([a1, b1], i) => (i ? g.lineTo(a1, b1) : g.moveTo(a1, b1))); g.fill(); } g.restore();
    };
    const chan = (g, x, y, a, b) => { const kx = x + Math.sin(a) * 28, ky = y + Math.cos(a) * 28, hx = kx + Math.sin(b) * 27, hy = ky + Math.cos(b) * 27; for (const [c, w] of [[ink, 18], ['#8298b8', 13]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.lineTo(hx, hy); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(kx - 3, ky); g.lineTo(hx - 3, hy); g.stroke(); g.fillStyle = '#2a2a3a'; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.ellipse(hx + 2, hy + 4, 9, 6.5, b * -.6, 0, TAU); g.fill(); g.stroke(); };
    return (g, t) => {
      const r = t * 7.5, q = Math.sin(r), bob = q * 5; g.save(); g.translate(0, bob); glow(g, '255,150,70', 0, 0, 185, .5); lua(g, -78, 24, 78, Math.PI - .3 + q * .1, t, 17); // đuôi lửa
      chan(g, -50, 52, Math.sin(r + 2.4) * .8, Math.sin(r + 1.5) * .8 - .35); chan(g, 44, 50, Math.sin(r + .9) * .8, Math.sin(r + .2) * .7 - .4); g.save(); g.translate(0, 34); put(g, minh); g.restore(); chan(g, -60, 54, Math.sin(r + 1.7) * .8, Math.sin(r + .8) * .8 - .35); chan(g, 54, 52, Math.sin(r) * .8, Math.sin(r - .7) * .7 - .4);
      for (let i = 0; i < 4; i++) lua(g, 58 + i * 5 - i * i, 24 - i * 18, 40, Math.PI + .4 + Math.sin(t * 6 + i) * .12, t + i, 11); // bờm lửa
      g.save(); g.translate(72, 8); g.rotate(q * .05); put(g, dau); g.restore(); lua(g, 132, 5 + q * 3, 62 + Math.sin(t * 9) * 12, .18, t, 15); // phun lửa
      ribbon(g, [-18, -48], [-58, -58 + q * 8], [-72, -28 - q * 10], [-112, -34 + Math.sin(t * 4) * 12], (u) => 9 + u * 10, '#e8283a', '#7a0818'); // khăn choàng
      g.save(); g.translate(-4, -26); put(g, nguoi); g.restore(); arm(g, [[-26, -40], [-32, -16], [8, -14]], 14, ink, '#f0a81e'); g.save(); g.translate(-4, -78); g.rotate(q * .04); g.scale(1.08, 1.08); put(g, mat); g.restore();
      const w = .5 + Math.sin(t * 3.2) * .28; at(g, tre, 46, -66, w, .8); arm(g, [[20, -42], [38, -30], [45, -58]], 14, ink, '#f0a81e'); for (const [a, b] of [[45, -60], [9, -14]]) { g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2.3; g.beginPath(); g.arc(a, b, 8.6, 0, TAU); g.fill(); g.stroke(); }
      sparkle(g, t, 7, 128, 96, 12, '#ffe0a0', 0, -10); g.restore();
    };
  });

  /* ---------- Chị Hằng ngồi trăng, ôm thỏ ngọc ---------- */
  BancaArt.add('changhang', (k) => {
    const e = 1.25 / k, ink = '#3a1a4a', skin = ['#fff4ec', '#ffdcc8', '#f0a890'];
    const trang = sprite(-108, -62, 108, 104, k, (x) => { const p = P('M-98 -46 C-96 34 -52 84 4 86 C58 86 98 38 100 -40 C84 14 48 42 4 42 C-42 42 -82 10 -98 -46 Z'); vol(x, p, lin(x, 0, -40, 0, 86, '#fffbd8', '#ffe27a', '#f0a82a'), { d: 13, edge: '#a86a10', ew: e * 2.2, rim: 'rgba(255,255,255,.95)' }); for (const [a, b, r] of [[-52, 40, 7], [-18, 64, 9], [36, 62, 6], [66, 34, 8]]) fill(x, E(a, b, r, r * .8), 'rgba(220,150,40,.4)'); });
    const vay = sprite(-72, -12, 86, 78, k, (x) => {
      const p = P('M-28 -8 C-10 -14 14 -14 28 -8 C44 6 66 14 76 38 C72 54 60 66 52 70 C46 60 40 62 34 72 C26 62 18 62 12 72 C4 62 -6 60 -12 68 C-22 56 -44 44 -60 40 C-48 26 -36 8 -28 -8 Z'); vol(x, p, lin(x, 0, -10, 20, 72, '#f4e4ff', '#b890f0', '#7a4ac8'), { d: 12, edge: ink, ew: e * 1.9, rim: 'rgba(255,255,255,.9)' });
      for (const [a, b, c, d] of [[-8, 4, -14, 58], [8, 6, 16, 62], [22, 6, 48, 60]]) stroke(x, P(`M${a} ${b} Q${(a + c) / 2 + 8} ${(b + d) / 2} ${c} ${d}`), 'rgba(90,40,160,.4)', e * 2.6); for (const [a, b] of [[-24, 34], [4, 42], [36, 40], [18, 18]]) { for (let i = 0; i < 5; i++) fill(x, E(a + Math.cos(i * TAU / 5) * 4, b + Math.sin(i * TAU / 5) * 4, 2.8), '#fff0fa'); fill(x, E(a, b, 2), '#ffd23f'); } // hoa trên váy
    });
    const than = sprite(-36, -34, 36, 20, k, (x) => { const p = P('M-25 -24 C-12 -31 12 -31 25 -24 C28 -10 22 2 26 14 C10 20 -10 20 -26 14 C-22 2 -28 -10 -25 -24 Z'); vol(x, p, lin(x, 0, -30, 0, 16, '#ffd8ec', '#ff8ac0', '#c8387a'), { d: 9, edge: ink, ew: e * 1.7 }); shape(x, P('M-12 -28 L0 -8 L12 -28 L6 -29 L0 -18 L-6 -29 Z'), '#fff', ink, e); shape(x, P('M-26 6 C-10 12 10 12 26 6 L27 14 C10 20 -10 20 -27 14 Z'), '#ffd23f', ink, e * 1.2); });
    const dau = sprite(-66, -80, 66, 74, k * 1.4, (x) => {
      const toc = P('M-38 2 C-46 -36 -26 -50 0 -50 C26 -50 46 -36 38 2 C46 26 52 48 44 68 C34 58 32 40 30 24 L-30 24 C-32 40 -34 58 -44 68 C-52 48 -46 26 -38 2 Z'); vol(x, toc, lin(x, 0, -50, 0, 66, '#5a3a7a', '#1c0c2c'), { d: 7, edge: ink, ew: e * 1.6 });
      for (const m of [-1, 1]) { shape(x, P(`M${m * 8} -46 C${m * 12} -78 ${m * 44} -74 ${m * 38} -48 C${m * 34} -36 ${m * 18} -36 ${m * 8} -46 Z M${m * 18} -50 C${m * 20} -62 ${m * 32} -60 ${m * 29} -50 C${m * 26} -45 ${m * 21} -45 ${m * 18} -50 Z`), '#2a1440', ink, e * 1.5); shape(x, E(m * 42, 26, 3, 6), '#7af0e0', '#ffd23f', e * 1.4); }
      const f = P('M-32 -8 C-34 -32 34 -32 32 -8 C34 14 18 33 0 35 C-18 33 -34 14 -32 -8 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...skin), { d: 6, shade: 'rgba(230,110,130,.18)', edge: ink, ew: e * 1.4 });
      eyes(x, e, 13.5, 2, 9, 9.8, ['#2a0c5a', '#7a3ad8', '#d8a8ff'], '#1a0828'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 6} -13 Q${m * 15} -18 ${m * 26} -13`), '#4a2a5a', e * 2.6); fill(x, E(m * 23, 14, 7, 4.4), 'rgba(255,90,140,.42)'); } stroke(x, P('M-2 13 q2 2 4 0'), 'rgba(200,90,90,.8)', e * 1.3); shape(x, P('M-7 20 Q-3 17 0 19.4 Q3 17 7 20 Q0 28 -7 20 Z'), '#e8285a', ink, e * .8);
      for (const m of [-1, 1]) shape(x, P(`M0 -34 C${m * 14} -34 ${m * 30} -26 ${m * 35} -4 C${m * 26} -18 ${m * 12} -22 0 -26 Z`), '#2a1440', ink, e); shape(x, P('M-26 -40 C-10 -50 10 -50 26 -40 L22 -34 C8 -42 -8 -42 -22 -34 Z'), '#ffd23f', ink, e * 1.2); shape(x, P('M7 -60 A13 13 0 1 1 -8 -60 A10 10 0 0 0 7 -60 Z'), '#fff6b0', '#c88a10', e * 1.5); shape(x, E(0, -29, 3, 4), '#ff3a6a', '#ffe27a', e); // trâm trăng khuyết
    });
    const tho = sprite(-30, -46, 30, 30, k * 1.3, (x) => { for (const m of [-1, 1]) { const a = P(`M${m * 4} -14 C${m * 2} -32 ${m * 10} -46 ${m * 16} -40 C${m * 20} -30 ${m * 16} -18 ${m * 12} -12 Z`); shape(x, a, '#fff', ink, e * 1.5); stroke(x, P(`M${m * 9} -18 Q${m * 9} -28 ${m * 13} -35`), '#ffb0c8', e * 4.4); } vol(x, E(0, 14, 19, 14), rad(x, -4, 8, 2, 22, '#ffffff', '#f0f0ff', '#b8b8e0'), { d: 4, edge: ink, ew: e * 1.5 }); vol(x, E(0, -4, 16.5, 14), rad(x, -4, -8, 2, 20, '#ffffff', '#f4f4ff', '#c8c8ea'), { d: 4, edge: ink, ew: e * 1.5 }); for (const m of [-1, 1]) { fill(x, E(m * 6.4, -5, 2.8, 3.4), '#d8183a'); fill(x, E(m * 6.4 + 1, -6.4, 1), '#fff'); fill(x, E(m * 10, .6, 3, 2), 'rgba(255,120,150,.6)'); shape(x, E(m * 8, 12, 4.4, 5.4), '#fff', ink, e); } fill(x, E(0, -.6, 1.9, 1.4), '#ff7a9a'); stroke(x, P('M-3 3 Q-1.5 5 0 3 Q1.5 5 3 3'), ink, e); });
    return (g, t) => {
      const q = Math.sin(t * 1.9), bob = Math.sin(t * 1.5) * 6; g.save(); g.translate(0, bob); glow(g, '255,240,170', 0, 10, 195, .62 + q * .08); g.save(); g.rotate(q * .035); put(g, trang); g.restore();
      for (const m of [-1, 1]) ribbon(g, [m * 20, -34], [m * 74, -78 + q * 12], [m * 86, -10 - q * 14], [m * 126, -26 + Math.sin(t * 1.9 - 1) * 18], (u) => 7 + Math.sin(u * Math.PI) * 6, '#a8e8ff', '#3a7ab0'); g.save(); g.translate(0, 4); put(g, vay); g.restore(); g.save(); g.translate(0, -14); put(g, than); g.restore();
      g.save(); g.translate(0, -66); g.rotate(q * .045); g.scale(.98, .98); put(g, dau); g.restore(); at(g, tho, 6, 2 + q * 1.4, -.06 + q * .04, 1.02); for (const m of [-1, 1]) { arm(g, [[m * 24, -30], [m * 44, -6], [m * 22, 12]], 14, ink, '#ff9acc'); g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(m * 18, 13, 6.8, 0, TAU); g.fill(); g.stroke(); }
      sparkle(g, t, 9, 122, 104, 14, '#fff8d0', 0, -6); g.restore();
    };
  });

  /* ---------- cá vàng ba đuôi: mình tròn, vây lụa ---------- */
  BancaArt.add('cavang', (k) => {
    const e = 1.25 / k, ink = '#7a1a04';
    const duoi = (x0, y0, d) => sprite(-104, -66, 12, 66, k, (x) => { fin(x, P(d), [0, 0], [x0, y0], '#ff5a12', 'rgba(255,226,150,.92)', [[x0 * .9, y0 * .6], [x0 * .8, y0 * 1.15], [x0, y0 * .85]], ink, e * 1.8); });
    const a = duoi(-88, -50, 'M8 -4 C-14 -12 -30 -56 -70 -62 C-88 -62 -102 -48 -92 -38 C-98 -28 -84 -20 -74 -20 C-52 -16 -24 6 6 6 Z'), b = duoi(-88, 50, 'M8 4 C-14 12 -30 56 -70 62 C-88 62 -102 48 -92 38 C-98 28 -84 20 -74 20 C-52 16 -24 -6 6 -6 Z'), c = duoi(-98, 0, 'M8 -7 C-20 -14 -54 -22 -90 -14 C-104 -8 -104 8 -90 14 C-54 22 -20 14 8 7 Z');
    const vay = sprite(-40, -40, 46, 12, k, (x) => fin(x, P('M-30 8 C-38 -16 -24 -36 -6 -38 C4 -28 24 -24 40 4 Z'), [6, 6], [-14, -34], '#ff5a12', '#ffe09a', [[-28, -18], [4, -28], [20, -18]], ink, e * 1.7));
    const minh = sprite(-66, -54, 86, 56, k, (x) => {
      const p = P('M-56 0 C-46 -32 -16 -48 16 -46 C52 -44 78 -24 80 2 C78 28 50 48 14 48 C-18 48 -48 30 -56 0 Z'); vol(x, p, lin(x, 0, -46, 0, 48, '#ff7a14', [.42, '#ffa21e'], [.76, '#ffe08a'], '#fff8e0'), { d: 14, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,230,.95)', deco: () => scales(x, null, -56, 38, -44, 40, 15, 'rgba(210,70,0,.6)', 'rgba(255,250,200,.85)') });
      fill(x, E(4, -26, 30, 9), 'rgba(255,255,255,.3)'); stroke(x, P('M38 -34 C28 -12 28 14 40 36'), 'rgba(170,50,0,.6)', e * 3); shape(x, E(56, -8, 14, 14.5), '#fff', ink, e * 1.7); fill(x, E(59, -7, 9), '#1a0a04'); fill(x, E(55.5, -12, 3.6), '#fff'); fill(x, E(62, -3, 1.8), '#fff'); fill(x, E(46, 15, 9, 5.6), 'rgba(255,70,60,.45)'); shape(x, P('M78 6 C88 4 90 14 80 16 C75 14 74 8 78 6 Z'), '#ff9a7a', ink, e * 1.5);
    });
    const nguc = sprite(-34, -8, 14, 40, k, (x) => fin(x, P('M8 -2 C4 14 -10 34 -28 36 C-32 22 -22 6 -4 -4 Z'), [2, 0], [-26, 32], '#ff6a1a', '#ffe6a8', [[-20, 32], [-26, 20]], ink, e * 1.6));
    return (g, t) => { const q = Math.sin(t * 4.2), w = Math.sin(t * 4.2 - .8); g.save(); g.translate(8, 0); glow(g, '255,200,90', 0, 0, 120, .3); for (const [s, r, z] of [[c, w * .16, 1], [a, q * .12, .95 + w * .07], [b, q * .12, .95 - w * .07]]) { g.save(); g.translate(-48, 0); g.rotate(r); g.scale(1 - Math.abs(w) * .1, z); put(g, s); g.restore(); } g.save(); g.translate(2, -42); g.rotate(w * .05); put(g, vay); g.restore(); g.save(); g.rotate(q * .03); put(g, minh); g.restore(); at(g, nguc, 14, 18, w * .3, 1); g.restore(); };
  });
})();
