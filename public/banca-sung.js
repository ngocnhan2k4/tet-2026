'use strict';
/* SÚNG ĐỔI BẰNG PHIẾU QUÀ ở sạp bắn cá: chỉ khác hình, không mạnh hơn. Nòng quay theo hướng bắn (mũi nòng ở y ≈ -52), đế đứng yên.
   Vẽ sẵn một lần rồi dán lại như các hình khác trong banca-art.js. */
const BancaSung = (() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, inner, gloss, vol, eye, glow, sparkle, TAU } = BancaArt.kit;
  const steel = (x, w, a, b, c) => lin(x, -w, 0, w, 0, a, b, c, b, a);
  const base = (c0, c1, c2, edge, deco) => sprite(-34, -16, 34, 24, 1.7, (x) => {
    const p = P('M-30 22 C-32 4 -22 -12 0 -12 C22 -12 32 4 30 22 Z'); vol(x, p, lin(x, 0, -12, 0, 22, c0, c1, c2), { d: 7, edge, ew: 1.6 });
    if (deco) deco(x, p); gloss(x, p, -9, -6, 11, 4, .8, -.3);
  });
  const GUN = {
    dao() { // nòng cành đào, miệng nở hoa
      const flower = (x, cx, cy, r, c = '#ff8fb4') => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - 1.57; shape(x, E(cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62, r * .55), rad(x, cx, cy, 0, r * 1.2, '#fff0f5', c), '#c23a6a', .6); } fill(x, E(cx, cy, r * .3), '#ffd23f'); };
      return {
        barrel: sprite(-26, -62, 26, 16, 1.7, (x) => {
          vol(x, P('M-9 12 C-12 -8 -8 -30 -10 -46 L10 -46 C8 -30 12 -8 9 12 Z'), steel(x, 11, '#4a2412', '#8a4c26', '#c98a54'), { d: 4, edge: '#2c1208', ew: 1.4 });
          for (const [a, b, c, d] of [[-7, -8, -17, -20], [8, -20, 18, -30]]) stroke(x, P(`M${a} ${b} Q${(a + c) / 2} ${b - 2} ${c} ${d}`), '#6b3818', 3);
          for (const y of [-34, -16]) stroke(x, P(`M-9 ${y} Q0 ${y + 4} 9 ${y}`), 'rgba(40,14,4,.6)', 1.2);
          for (let i = 0; i < 7; i++) { const a = -Math.PI + i / 6 * Math.PI; shape(x, E(Math.cos(a) * 9, -48 + Math.sin(a) * 5, 6, 7.5, a + 1.57), lin(x, 0, -60, 0, -42, '#fff0f5', '#ff7aa8'), '#c23a6a', .8); }
          fill(x, E(0, -47, 7.5, 3.6), '#5a1030'); flower(x, -18, -22, 6); flower(x, 19, -32, 6.5, '#ff6a9a'); flower(x, 7, -6, 5); flower(x, -6, -28, 4.4, '#ff6a9a');
        }),
        base: base('#ffd3e0', '#e8577f', '#8a1c42', '#4a0c22', (x) => { flower(x, 0, 6, 8); for (const s of [-1, 1]) flower(x, s * 17, 12, 5, '#ff6a9a'); }), glow: '255,140,180', spark: '#ffe0ec',
      };
    },
    map() { // cá mập há miệng
      return {
        barrel: sprite(-26, -64, 26, 16, 1.7, (x) => {
          for (const s of [-1, 1]) shape(x, P(`M${s * 11} -14 L${s * 25} 2 L${s * 10} 2 Z`), lin(x, 0, -14, 0, 4, '#7f9db4', '#3a566e'), '#142634', 1.4);
          const b = P('M-10 14 C-16 0 -16 -22 -13 -38 C-12 -50 -8 -58 -4 -61 L4 -61 C8 -58 12 -50 13 -38 C16 -22 16 0 10 14 Z');
          vol(x, b, lin(x, 0, -60, 0, 14, '#a9c3d6', '#6f91ab', '#48677f'), { d: 5, edge: '#142634', ew: 1.6, deco: (c) => fill(c, E(0, -6, 7, 26), '#eef5fa') });
          const m = P('M-10 -42 C-9 -58 9 -58 10 -42 C6 -36 -6 -36 -10 -42 Z'); fill(x, m, '#6a0f1c'); fill(x, E(0, -45, 5, 5), '#220408'); x.save(); x.clip(m); for (let i = 0; i < 6; i++) { shape(x, P(`M${-10 + i * 3.5} -57 l3.5 0 l-1.75 6.5 Z`), '#fff', '#9fb4c4', .4); shape(x, P(`M${-10 + i * 3.5} -35 l3.5 0 l-1.75 -5.5 Z`), '#fff', '#9fb4c4', .4); } x.restore(); stroke(x, m, '#142634', 1.3);
          for (const s of [-1, 1]) { eye(x, s * 10.5, -32, 3.6, '#e02a2a', '#ffb0a0'); stroke(x, P(`M${s * 15} -38 L${s * 7} -34.5`), '#142634', 1.8); for (let i = 0; i < 3; i++) stroke(x, P(`M${s * 12} ${-20 + i * 4} q${-s * 3} 1.6 ${-s * 1} 3`), '#2a4256', 1); }
          gloss(x, b, -6, -20, 3, 16, .55);
        }),
        base: base('#bfe6ff', '#3a8ec4', '#0f3a5e', '#0a2236', (x, p) => { x.save(); x.clip(p); for (let i = 0; i < 3; i++) stroke(x, P(`M-32 ${4 + i * 7} q8 -6 16 0 t16 0 t16 0 t16 0`), 'rgba(255,255,255,.65)', 1.8); x.restore(); }), glow: '90,190,255', spark: '#e6f7ff',
      };
    },
    lan() { // đầu lân đỏ, miệng phun
      return {
        barrel: sprite(-28, -64, 28, 18, 1.7, (x) => {
          vol(x, P('M-9 14 L-11 -30 L11 -30 L9 14 Z'), steel(x, 11, '#8a0c18', '#d8202c', '#ff8a6a'), { d: 4, edge: '#3a0408', ew: 1.4 }); for (const y of [6, -4, -14]) shape(x, P(`M-10.4 ${y} h20.8 v4 h-20.8 Z`), lin(x, -10, 0, 10, 0, '#b87a10', '#fff0a0', '#b87a10'), '#5a3200', .7);
          for (const s of [-1, 1]) { shape(x, E(s * 18, -34, 6, 4, s * -.7), '#ffd23f', '#7a3a00', 1); shape(x, E(s * 18, -34, 3.2, 2, s * -.7), '#d8202c'); }
          const h = P('M-17 -26 C-22 -46 -12 -56 0 -57 C12 -56 22 -46 17 -26 C10 -20 -10 -20 -17 -26 Z'); vol(x, h, lin(x, 0, -57, 0, -20, '#ff6a4a', '#d8142a', '#8a0818'), { d: 6, edge: '#3a0408', ew: 1.6 });
          for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; fill(x, E(Math.cos(a) * 17, -40 + Math.sin(a) * 16, 3.2), i % 2 ? '#fff' : '#ffe27a'); }
          for (const s of [-1, 1]) { fill(x, E(s * 8, -40, 6.2), '#fff'); stroke(x, E(s * 8, -40, 6.2), '#ffd23f', 1.6); eye(x, s * 8, -39.5, 3.8, '#201010', '#6a4a3a'); stroke(x, P(`M${s * 3} -48 Q${s * 9} -52 ${s * 15} -46`), '#fff', 2.6); }
          shape(x, P('M0 -64 L4 -52 L-4 -52 Z'), lin(x, 0, -64, 0, -52, '#fff6b0', '#e89a10'), '#7a3a00', 1); shape(x, E(0, -34, 4.6, 3), '#ffb02e', '#7a3a00', .9);
          const m = P('M-12 -29 Q0 -23 12 -29 Q10 -19 0 -19 Q-10 -19 -12 -29 Z'); fill(x, m, '#2a0206'); for (let i = 0; i < 5; i++) fill(x, P(`M${-9 + i * 4} -27.4 h3 v3.4 h-3 Z`), '#fff'); stroke(x, m, '#ffd23f', 1.4);
        }),
        base: base('#fff0a0', '#f0a81e', '#a35a06', '#4a2400', (x) => { for (let i = -3; i <= 3; i++) shape(x, E(i * 8.4, 17, 4.6, 6), i % 2 ? '#fff' : '#d8202c', '#7a0c18', .7); }), glow: '255,120,60', spark: '#ffe27a',
      };
    },
    phao() { // thần công đồng
      return {
        barrel: sprite(-26, -62, 26, 18, 1.7, (x) => {
          const b = P('M-13 14 C-15 -10 -10 -30 -10 -46 L10 -46 C10 -30 15 -10 13 14 Z'); vol(x, b, steel(x, 14, '#4a3410', '#a87a2a', '#ffe9a0'), { d: 5, edge: '#2a1c04', ew: 1.6 });
          for (const [y, w] of [[8, 14.5], [-10, 13.4], [-28, 11.6]]) shape(x, P(`M${-w} ${y} h${w * 2} v5 h${-w * 2} Z`), steel(x, w, '#6a4a10', '#d8a83a', '#fff6c8'), '#2a1c04', .9);
          shape(x, P('M-14 -46 L-12 -56 L12 -56 L14 -46 Z'), steel(x, 14, '#6a4a10', '#d8a83a', '#fff6c8'), '#2a1c04', 1.4); shape(x, E(0, -56, 12, 4.2), '#8a6418', '#2a1c04', 1.2); fill(x, E(0, -56, 8, 2.7), '#120a02');
          x.font = '900 11px serif'; x.textAlign = 'center'; x.fillStyle = '#5a1a08'; x.fillText('福', 0, 4.5); gloss(x, b, -5, -20, 2.4, 20, .8);
        }),
        base: base('#c98a54', '#7a4420', '#3a1c0a', '#1e0c04', (x) => { for (const s of [-1, 1]) { shape(x, E(s * 18, 12, 11), rad(x, s * 18, 12, 2, 11, '#a86a36', '#5a3014'), '#1e0c04', 1.6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; stroke(x, P(`M${s * 18} 12 L${s * 18 + Math.cos(a) * 9} ${12 + Math.sin(a) * 9}`), '#e0a96a', 1.6); } fill(x, E(s * 18, 12, 2.8), '#ffd23f'); } }), glow: '255,190,80', spark: '#fff0b0',
      };
    },
    rong() { // rồng vàng ngậm ngọc
      return {
        barrel: sprite(-30, -68, 30, 18, 1.7, (x) => {
          const b = P('M-10 14 C-15 0 -13 -20 -12 -32 L12 -32 C13 -20 15 0 10 14 Z'); vol(x, b, steel(x, 14, '#a86400', '#f6b81e', '#fff6b8'), { d: 5, edge: '#5a2c00', ew: 1.5 });
          x.save(); x.clip(b); for (let r = 0; r < 7; r++) for (let i = -2; i <= 2; i++) stroke(x, E(i * 6 + (r % 2) * 3, 12 - r * 6.4, 3.6), 'rgba(150,70,0,.75)', .9); x.restore();
          for (const s of [-1, 1]) { stroke(x, P(`M${s * 8} -44 C${s * 16} -50 ${s * 16} -60 ${s * 24} -64`), '#5a2c00', 5); stroke(x, P(`M${s * 8} -44 C${s * 16} -50 ${s * 16} -60 ${s * 24} -64`), '#ffe9a0', 3); shape(x, P(`M${s * 12} -30 L${s * 27} -38 L${s * 20} -27 L${s * 27} -20 L${s * 12} -20 Z`), lin(x, 0, -38, s * 26, -20, '#ff5a2a', '#c8101c'), '#5a0c08', 1); }
          const h = P('M-14 -26 C-17 -42 -11 -50 -9 -58 L9 -58 C11 -50 17 -42 14 -26 C7 -21 -7 -21 -14 -26 Z'); vol(x, h, lin(x, 0, -58, 0, -22, '#fff0a0', '#f6b81e', '#c87a06'), { d: 5, edge: '#5a2c00', ew: 1.5 });
          const m = P('M-8 -57 C-9 -48 9 -48 8 -57 Z'); fill(x, m, '#6a0810'); for (const s of [-1, 1]) { shape(x, P(`M${s * 7.6} -58 l${-s * 3} 0 l${s * 1} 6 Z`), '#fff', '#5a2c00', .5); fill(x, E(s * 4, -45, 1.4, 1), '#5a2c00'); eye(x, s * 8.2, -38, 3.9, '#d8142a', '#ffd08a'); stroke(x, P(`M${s * 3} -42.5 L${s * 13.5} -45`), '#c8101c', 2.6); stroke(x, P(`M${s * 10} -50 Q${s * 22} -50 ${s * 21} -42`), '#ffe27a', 1.5); }
          gloss(x, b, -5, -12, 2.4, 14, .7);
        }),
        base: base('#ff8a6a', '#c8142a', '#5a0410', '#2a0206', (x, p) => { x.save(); x.clip(p); for (let i = -2; i <= 2; i++) { stroke(x, P(`M${i * 13 - 6} 16 a6 6 0 1 1 9 0 a3.4 3.4 0 1 1 -5 -2`), '#ffd23f', 1.7); } x.restore(); }), glow: '255,200,50', spark: '#fff6b0', gem: true,
      };
    },
  };
  const ready = new Map(), get = (id) => { let q = ready.get(id); if (!q) ready.set(id, q = GUN[id]()); return q; };
  function draw(ctx, id, mine, kick, t, angle = 0) {
    const q = get(GUN[id] ? id : 'dao'), y = (kick || 0) * 7; ctx.save();
    if (mine) glow(ctx, q.glow, 0, -10, 40, .5 + Math.sin(t * 4) * .15);
    ctx.save(); ctx.rotate(angle); ctx.translate(0, y); put(ctx, q.barrel);
    if (q.gem) { glow(ctx, '255,90,60', 0, -58, 15, .9); ctx.fillStyle = '#ff5a3a'; ctx.beginPath(); ctx.arc(0, -57, 4.4 + Math.sin(t * 6) * .6, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.4, -58.6, 1.6, 0, TAU); ctx.fill(); }
    if (mine) sparkle(ctx, t, 2, 15, 24, 4, q.spark, 0, -26);
    ctx.restore(); put(ctx, q.base);
    if (kick > .02) { ctx.rotate(angle); const z = 14 + kick * 26; glow(ctx, '255,230,150', 0, -58 + y, z, Math.min(1, kick * 1.5)); glow(ctx, q.glow, 0, -58 + y, z * 1.6, Math.min(1, kick)); }
    ctx.restore();
  }
  return { draw, reset() { ready.clear(); } };
})();
