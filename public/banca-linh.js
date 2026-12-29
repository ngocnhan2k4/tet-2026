'use strict';
/* BẮN CÁ, PHẦN BỐN (v7.73): Hoả Kỳ Lân, Phượng Hoàng lửa và cá vòng quay. Vẽ mới hoàn toàn, hệ đơn vị r = 100, đầu quay sang phải như các con bơi ngang khác. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, vol, fin, scales, bez, taper, glow, sparkle, TAU, PI } = BancaArt.kit;
  const flame = (g, a, b, c, d, w, cols) => { for (const [k, col] of cols) { const f = taper(bez(a, b, c, d), (u) => w * k * Math.sin((u * .85 + .15) * PI) * (1.25 - u * .35), 16); g.fillStyle = col; g.fill(f); } };
  const LUA = [[1, '#d8200c'], [.72, '#ff7a12'], [.4, '#ffd84a']];
  const gold = (x, a, b) => lin(x, 0, a, 0, b, '#fff6b0', '#ffc21e', '#a85a00');

  /* ---------- Hoả Kỳ Lân ---------- */
  BancaArt.add('kylan', (k) => {
    const e = 1.25 / k, ink = '#3c0604';
    const chan = (toi) => sprite(-22, -14, 26, 74, k, (x) => { // một chân: đùi, cẳng, móng vàng
      const p = P('M-15 -8 C-4 -14 14 -10 17 2 C19 18 10 28 9 42 L10 56 L-6 56 C-8 42 -6 34 -12 20 C-18 8 -20 -2 -15 -8 Z'); vol(x, p, toi ? lin(x, 0, -10, 0, 56, '#a81c10', '#5a0806') : lin(x, 0, -10, 0, 56, '#ff6a34', '#c4200e'), { d: 7, edge: ink, ew: e * 1.8, deco: () => scales(x, null, -18, 18, -8, 24, 11, 'rgba(90,0,0,.6)', 'rgba(255,220,150,.6)') });
      shape(x, P('M-9 54 L12 54 L17 68 Q4 73 -11 68 Z'), gold(x, 54, 72), ink, e * 1.6); shape(x, P('M-9 44 C-18 40 -20 32 -17 26 C-12 32 -4 34 2 40 C8 34 14 34 17 28 C18 38 14 46 10 50 Z'), lin(x, 0, 26, 0, 50, '#ffe27a', '#ff8a1a'), ink, e * 1.2);
    });
    const gan = chan(false), xa = chan(true);
    const than = sprite(-104, -66, 88, 48, k, (x) => {
      const p = P('M-92 -10 C-98 -44 -62 -56 -30 -46 C0 -38 22 -50 46 -60 C74 -58 86 -20 70 10 C56 34 18 26 -8 28 C-40 36 -84 32 -92 -10 Z');
      vol(x, p, lin(x, 0, -58, 0, 36, '#ff8a3a', [.4, '#e8321a'], '#7a0a0c'), { d: 18, edge: ink, ew: e * 2.2, rim: 'rgba(255,240,170,.95)', deco: () => { scales(x, null, -98, 84, -54, 14, 17, 'rgba(110,0,0,.6)', 'rgba(255,225,140,.85)'); fill(x, P('M76 -8 C60 6 20 6 -10 12 C-40 18 -72 16 -94 6 L-94 50 L90 50 Z'), lin(x, 0, 0, 0, 34, '#fff0b8', '#f0a03a')); for (let i = 0; i < 8; i++) stroke(x, P(`M${64 - i * 19} ${2 + i * 1.6} q-4 14 -12 26`), 'rgba(170,70,10,.55)', e * 2); } });
      for (let i = 0; i < 7; i++) { const a = -80 + i * 17, b = [-40, -51, -52, -47, -42, -43, -50][i]; shape(x, P(`M${a - 8} ${b + 5} Q${a - 9} ${b - 13} ${a - 15} ${b - 17} Q${a + 6} ${b - 13} ${a + 9} ${b + 4} Z`), gold(x, b - 17, b + 5), ink, e * 1.3); } // gai lưng
      for (const [a, b, s] of [[44, -22, 1], [-64, -16, .9]]) stroke(x, P(`M${a - 17 * s} ${b + 8 * s} C${a - 19 * s} ${b - 16 * s} ${a + 15 * s} ${b - 19 * s} ${a + 13 * s} ${b + 2 * s} C${a + 11 * s} ${b + 14 * s} ${a - 6 * s} ${b + 11 * s} ${a - 3 * s} ${b}`), '#ffe27a', e * 4.2); // vân lửa ở vai và mông
    });
    const dau = sprite(-58, -84, 84, 52, k * 1.3, (x) => {
      for (const [a, c] of [[-9, '#c87a10'], [5, '']]) shape(x, P(`M${a - 8} -36 C${a - 22} -52 ${a - 30} -62 ${a - 26} -80 C${a - 18} -70 ${a - 10} -68 ${a - 3} -72 C${a - 7} -62 ${a + 1} -50 ${a + 7} -38 Z`), c || gold(x, -80, -36), ink, e * 1.6); // sừng
      shape(x, P('M-30 -18 C-46 -34 -54 -28 -56 -16 C-50 -4 -38 0 -26 -4 Z'), lin(x, -56, 0, -26, 0, '#ff7a34', '#a8140c'), ink, e * 1.6); // tai
      shape(x, P('M4 14 L52 12 C56 22 46 34 28 36 C10 38 -8 32 -14 20 Z'), lin(x, 0, 12, 0, 36, '#e0401c', '#7a0a0c'), ink, e * 1.7); fill(x, P('M8 13 L50 12 C50 20 38 25 24 25 C14 25 8 20 8 13 Z'), '#5a0410'); fill(x, E(27, 21, 13, 5), '#ff6a7a');
      const p = P('M-34 -10 C-38 -36 -10 -48 14 -40 C28 -36 36 -28 48 -26 C62 -28 74 -16 72 -4 C70 10 56 14 44 13 C28 12 14 14 2 18 C-14 24 -32 12 -34 -10 Z'); vol(x, p, lin(x, 0, -44, 0, 20, '#ff9a44', [.45, '#ee3c1c'], '#9a1010'), { d: 11, edge: ink, ew: e * 2, rim: 'rgba(255,240,170,.95)', deco: () => scales(x, null, -36, 20, -40, 18, 11, 'rgba(120,0,0,.5)', 'rgba(255,225,150,.6)') });
      for (const [a, b, h] of [[20, 13, 9], [34, 13, 8], [47, 13, 10], [58, 11, 7]]) shape(x, P(`M${a - 4} ${b - 1} L${a + 4} ${b - 1} L${a} ${b + h} Z`), '#fffdf0', '#7a5a3a', e * .8); // răng
      shape(x, P('M44 -24 C54 -34 72 -30 74 -16 C70 -8 56 -8 48 -12 Z'), gold(x, -32, -8), ink, e * 1.5); fill(x, E(65, -17, 4, 3), '#5a1404'); // mũi
      const m = P('M6 -26 C16 -34 32 -28 36 -17 C28 -9 12 -10 6 -26 Z'); shape(x, m, '#fff8d8', ink, e * 1.8); x.save(); x.clip(m); fill(x, E(24, -19, 8, 9), rad(x, 25, -19, 0, 9, '#fff27a', '#ff9a10', '#b83a00')); fill(x, E(25.5, -19, 2.3, 8), '#1a0404'); fill(x, E(22, -23, 2.4), '#fff'); x.restore(); stroke(x, P('M-2 -28 C10 -42 32 -38 42 -22'), '#ffe27a', e * 6); stroke(x, P('M-2 -28 C10 -42 32 -38 42 -22'), '#ff9a1a', e * 2);
      shape(x, E(-4, -2, 8, 7), gold(x, -9, 5), ink, e * 1.2);
    });
    return (g, t) => {
      const q = Math.sin(t * 3.4), bob = q * 5; g.save(); g.translate(-6, bob + 4); glow(g, '255,120,30', 0, -6, 190, .55 + Math.sin(t * 6) * .08);
      for (let i = 0; i < 4; i++) { const w = Math.sin(t * 4 - i * .9) * 14; flame(g, [-78, -22 + i * 5], [-116, -46 + i * 16 + w], [-128, -78 + i * 30 - w], [-164 + (i % 2) * 14, -88 + i * 34 + w], 19 - i * 1.5, LUA); } // đuôi lửa
      const r = (o) => Math.sin(t * 5.2 + o) * .5; at(g, xa, -56, 12, r(1.2) + .1); at(g, xa, 50, 8, r(3.8) - .1); 
      put(g, than); at(g, gan, -70, 14, r(0)); at(g, gan, 32, 14, r(2.6));
      for (const [a, b, o] of [[-70, 14, 0], [32, 14, 2.6]]) { const z = r(o), fx = a - Math.sin(z) * 66, fy = b + Math.cos(z) * 66; flame(g, [fx + 10, fy + 2], [fx - 8, fy + 8], [fx - 22, fy - 6 + q * 5], [fx - 40, fy - 16], 9, LUA); } // chân đạp lửa
      const hx = 80, hy = -52 + Math.sin(t * 3.4 - .6) * 4; for (let i = 0; i < 6; i++) { const w = Math.sin(t * 5 - i * .8) * 11; flame(g, [hx - 16 - i * 4, hy - 30 + i * 13], [hx - 50 - i * 3, hy - 58 + i * 17 + w], [hx - 74, hy - 62 + i * 19 - w], [hx - 104 + i * 5, hy - 80 + i * 23 + w], 17, LUA); } // bờm
      at(g, dau, hx, hy, Math.sin(t * 2.1) * .06); for (const m of [0, 1]) { const f = taper(bez([hx + 62, hy - 6 + m * 4], [hx + 92, hy - 18 + m * 26], [hx + 78, hy + 26 + q * 8], [hx + 108 - m * 26, hy + 44 + Math.sin(t * 3 - 1) * 9]), (u) => 3.4 * (1 - u) + .5, 14); g.fillStyle = '#ffd84a'; g.fill(f); }
      flame(g, [hx + 18, hy + 34], [hx + 8, hy + 54], [hx - 8, hy + 58 + q * 6], [hx - 14, hy + 82 + q * 5], 11, LUA); sparkle(g, t, 8, 140, 96, 11, '#ffd27a', -20, -10); g.restore();
    };
  });

  /* ---------- Phượng Hoàng lửa ---------- */
  BancaArt.add('phuong', (k) => {
    const e = 1.25 / k, ink = '#4a0820';
    const canh = sprite(-128, -156, 44, 26, k, (x) => { // cánh giương lên, gốc cánh ở (0, 0)
      const long = (a, l, w, c) => { x.save(); x.rotate(a); shape(x, P(`M-${w * .5} 0 C-${w} -${l * .4} -${w * .9} -${l * .8} 0 -${l} C${w * .9} -${l * .8} ${w} -${l * .4} ${w * .5} 0 Z`), lin(x, 0, 0, 0, -l, ...c), ink, e * 1.3); stroke(x, P(`M0 -8 L0 -${l * .9}`), 'rgba(255,245,190,.6)', e * 1.3); x.restore(); };
      for (let i = 8; i >= 0; i--) long(-1.25 + i * .165, 148 - Math.abs(i - 4.5) * 5, 14, ['#ffd84a', [.35, '#ff7a1a'], [.7, '#e02440'], '#8a1060']); for (let i = 6; i >= 0; i--) long(-1.12 + i * .19, 94, 13, ['#fff0a0', '#ffb42a', '#ff5a1a']); for (let i = 5; i >= 0; i--) long(-1 + i * .22, 54, 12, ['#fffbe0', '#ffe27a', '#ffb42a']);
    });
    const than = sprite(-76, -44, 70, 46, k, (x) => {
      const p = P('M-68 6 C-46 -32 6 -40 42 -26 C64 -18 66 6 48 20 C16 42 -36 36 -68 6 Z'); vol(x, p, lin(x, 0, -38, 0, 38, '#ffb42a', [.45, '#f0421c'], '#9a0c3a'), { d: 13, edge: ink, ew: e * 2, rim: 'rgba(255,250,200,.95)', deco: () => { scales(x, null, -70, 40, -32, 36, 15, 'rgba(130,0,40,.55)', 'rgba(255,235,150,.85)'); fill(x, P('M66 -14 C40 4 6 14 -36 24 L0 50 L70 40 Z'), 'rgba(255,236,150,.55)'); } });
    });
    const dau = sprite(-36, -66, 50, 30, k * 1.4, (x) => {
      for (const [a, l, c] of [[-.95, 46, '#e02440'], [-.55, 54, '#ff7a1a'], [-.15, 48, '#ffd84a']]) { x.save(); x.translate(-4, -14); x.rotate(a); shape(x, P(`M-3 0 C-7 -${l * .5} -5 -${l * .8} 0 -${l} C7 -${l * .8} 6 -${l * .4} 3 0 Z`), lin(x, 0, 0, 0, -l, '#fff0a0', c), ink, e * 1.2); x.restore(); } // mào
      shape(x, P('M16 -10 C32 -14 44 -4 46 8 C36 4 26 6 16 6 Z'), gold(x, -12, 8), ink, e * 1.5); stroke(x, P('M18 0 C28 -2 36 0 42 4'), '#7a3a04', e * 1.3);
      const p = P('M-22 4 C-24 -16 -8 -24 6 -21 C20 -18 24 -6 18 4 C12 16 -2 22 -14 18 C-20 16 -22 10 -22 4 Z'); vol(x, p, lin(x, 0, -22, 0, 20, '#ffd84a', '#ff6a1a', '#c41c30'), { d: 7, edge: ink, ew: e * 1.8, rim: 'rgba(255,255,220,.95)' });
      const m = P('M-3 -6 C2 -14 12 -12 15 -4 C10 2 2 1 -3 -6 Z'); shape(x, m, '#fff', ink, e * 1.5); x.save(); x.clip(m); fill(x, E(8, -5.5, 4.4, 5), rad(x, 8, -5, 0, 5, '#7affea', '#1090b0')); fill(x, E(8.6, -5.5, 2, 2.6), '#0a0418'); fill(x, E(7, -7.6, 1.3), '#fff'); x.restore(); stroke(x, P('M-6 -5 C0 -15 13 -14 18 -5'), ink, e * 2.4); stroke(x, P('M-4 -5 L-13 -9'), ink, e * 2); fill(x, E(-5, 8, 5, 3), 'rgba(255,90,90,.6)');
    });
    const mat = sprite(-17, -22, 17, 22, k, (x) => { shape(x, P('M0 -20 C14 -10 15 8 0 20 C-15 8 -14 -10 0 -20 Z'), lin(x, 0, -20, 0, 20, '#ffe27a', '#ff6a1a', '#c4183c'), ink, e * 1.5); shape(x, E(0, 2, 8, 9), rad(x, 0, 2, 1, 10, '#8affef', '#1290c8', '#1a2a8a'), '#ffe27a', e * 1.8); fill(x, E(0, 2, 3, 4), '#12083a'); }); // mắt lông đuôi
    return (g, t) => {
      const vo = Math.sin(t * 4.2), bob = -vo * 7; g.save(); g.translate(8, 10 + bob); glow(g, '255,150,40', -10, -14, 195, .5 + Math.sin(t * 5) * .07);
      const wing = (x, y, s, sat) => { g.save(); g.translate(x, y); g.scale(s, s * (.42 + (vo + 1) * .31)); if (sat) g.globalAlpha = .92; g.rotate(sat ? .34 : .05); put(g, canh); g.restore(); };
      for (let i = 0; i < 5; i++) { // năm lông đuôi dài có mắt
        const w = Math.sin(t * 2.6 - i * .7) * 13, x1 = -150 + Math.abs(i - 2) * 13, y1 = -44 + i * 30 + w, c = bez([-52, 4 + i * 2], [-90, -22 + i * 14 - w], [-116, -40 + i * 26 + w], [x1, y1]), f = taper(c, (u) => 8 * (1 - u * .72), 18); g.fillStyle = ['#e02440', '#ff5a1a', '#ffb42a', '#ff5a1a', '#e02440'][i]; g.fill(f); g.strokeStyle = ink; g.lineWidth = 1.7; g.stroke(f); const a = c(.93); at(g, mat, x1, y1, Math.atan2(y1 - a[1], x1 - a[0]) - PI / 2, .92);
      }
      wing(16, -18, .86, true);
      const hx = 92, hy = -52 + Math.sin(t * 4.2 - .8) * 4, co = taper(bez([36, -6], [74, 0], [58, -46], [hx - 6, hy + 2]), (u) => 19 - u * 7, 18); g.fillStyle = lin(g, 36, 0, hx, hy, '#f0421c', '#ffb42a'); g.fill(co); g.strokeStyle = ink; g.lineWidth = 2.2; g.stroke(co); put(g, than); // cổ nằm sau thân
      at(g, dau, hx, hy, Math.sin(t * 2) * .05); wing(-2, -12, 1, false);
      for (let i = 0; i < 3; i++) flame(g, [30 - i * 22, 26], [20 - i * 24, 42], [2 - i * 24, 40 + vo * 5], [-12 - i * 26, 58 + vo * 4], 8, LUA); sparkle(g, t, 9, 140, 110, 12, '#fff0a0', -10, -20); g.restore();
    };
  });

  /* ---------- cá vòng quay may mắn ---------- */
  BancaArt.add('vongquay', (k) => {
    const e = 1.25 / k, ink = '#3a0a4a', COL = ['#ff3d5a', '#ffc21e', '#21b8ff', '#5ad84a', '#b45aff', '#ff8a1a', '#17c8a8', '#ff6ab8'];
    const duoi = sprite(-60, -56, 14, 56, k, (x) => fin(x, P('M8 -12 C-14 -22 -30 -50 -54 -50 C-48 -26 -40 -12 -40 0 C-40 12 -48 26 -54 50 C-30 50 -14 22 8 12 Z'), [6, 0], [-54, 0], '#ff5ab0', '#ffd0f0', [[-50, -44], [-40, -10], [-40, 10], [-50, 44]], ink, e * 1.8));
    const than = sprite(-94, -100, 106, 92, k, (x) => {
      fin(x, P('M-44 -58 C-34 -92 10 -100 44 -84 C40 -74 36 -66 38 -56 Z'), [0, -56], [0, -96], '#b45aff', '#ffd0f0', [[-26, -80], [0, -92], [26, -86]], ink, e * 1.8); shape(x, P('M-10 64 C-20 82 -34 86 -44 84 C-40 74 -38 64 -36 54 Z'), lin(x, 0, 54, 0, 86, '#ff5ab0', '#b45aff'), ink, e * 1.6);
      const p = P('M-82 0 C-80 -48 -40 -72 4 -70 C50 -68 88 -44 92 -8 C96 34 50 70 2 70 C-42 70 -80 46 -82 0 Z'); vol(x, p, lin(x, 0, -70, 0, 70, '#ff9ad8', [.45, '#e8429a'], '#7a1a78'), { d: 20, edge: ink, ew: e * 2.3, rim: 'rgba(255,240,255,.98)' });
      shape(x, P('M78 14 C90 10 100 14 100 22 C98 32 84 34 76 28 Z'), lin(x, 0, 10, 0, 34, '#ff8aa0', '#d01c50'), ink, e * 1.6); fill(x, P('M80 21 C88 19 94 20 98 22 C92 26 84 26 80 21 Z'), '#5a0420'); fill(x, E(68, 22, 7, 4), 'rgba(255,90,130,.55)');
      shape(x, E(68, -20, 15, 17), '#fff', ink, e * 1.8); fill(x, E(72, -19, 8.5, 10.5), rad(x, 72, -19, 0, 11, '#8ae0ff', '#1460c8')); fill(x, E(73, -19, 4.5, 6), '#0a0420'); fill(x, E(69, -25, 3.6), '#fff'); fill(x, E(76, -14, 1.8), '#fff'); stroke(x, P('M52 -38 C62 -46 78 -44 84 -34'), ink, e * 3);
    });
    const vong = sprite(-58, -58, 58, 58, k, (x) => {
      const n = 8, a = TAU / n; for (let i = 0; i < n; i++) { const p = new Path2D(); p.moveTo(0, 0); p.arc(0, 0, 48, i * a, (i + 1) * a); p.closePath(); shape(x, p, COL[i], '#fff6d0', e * 1.4); x.save(); x.rotate((i + .5) * a); x.translate(33, 0); x.rotate(PI / 2); x.font = '900 15px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = 'rgba(50,0,60,.8)'; x.lineWidth = 3; const s = ['10', '20', '30', '60', '80', '20', '10', '60'][i]; x.strokeText(s, 0, 5); x.fillText(s, 0, 5); x.restore(); }
      stroke(x, E(0, 0, 51, 51), ink, e * 9); stroke(x, E(0, 0, 51, 51), '#ffc21e', e * 6); for (let i = 0; i < 16; i++) fill(x, E(Math.cos(i * TAU / 16) * 51, Math.sin(i * TAU / 16) * 51, 2.4), i % 2 ? '#fff' : '#ff3d5a'); shape(x, E(0, 0, 11, 11), rad(x, -3, -3, 0, 13, '#fffbe0', '#ffc21e', '#a85a00'), ink, e * 1.6);
    });
    const tay = sprite(-34, -18, 12, 30, k, (x) => fin(x, P('M6 -8 C-10 -14 -28 -4 -30 14 C-18 24 -2 18 8 8 Z'), [4, 0], [-28, 8], '#ff5ab0', '#ffd0f0', [[-26, 2], [-26, 14], [-12, 20]], ink, e * 1.5));
    return (g, t) => {
      const q = Math.sin(t * 5); g.save(); g.translate(4, Math.sin(t * 2) * 4); glow(g, '255,180,240', 0, 0, 140, .42 + q * .06); g.save(); g.translate(-76, 0); g.scale(1 - Math.abs(q) * .16, 1); g.rotate(q * .14); put(g, duoi); g.restore(); put(g, than);
      const quay = t % 6 < 2 ? 1 - Math.pow(1 - (t % 6) / 2, 3) : 1; at(g, vong, -12, 2, quay * TAU * 3 + Math.floor(t / 6) * .785 + t * .15); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-22, -62); g.lineTo(-2, -62); g.lineTo(-12, -42); g.closePath(); g.fill(); g.stroke(); // kim chỉ
      at(g, tay, 40, 44, q * .3); sparkle(g, t, 5, 100, 80, 12, '#fff', 0, 0); g.restore();
    };
  });
})();
