'use strict';
/* BẮN CÁ, PHẦN MƯỜI MỘT (v7.96): cua bom liên hoàn, cua pháo laser, lươn điện, ốc anh vũ, cá sư tử, cá răng đao, Bạch Tuộc Khổng Lồ, Mẹ Âu Cơ. Tranh vẽ mới, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, eye, eyes, arm, ribbon, glow, sparkle, TAU } = BancaArt.kit;
  const tay = (g, x, y, r, c, ink) => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); };

  /* ---------- thân cua chung: mai, càng, chân, mắt cuống; mỗi con một bộ màu và món đồ trên lưng ---------- */
  function thanCua(k, C, ink) {
    const e = 1.25 / k;
    const chan = sprite(-8, -10, 52, 34, k, (x) => { const p = P('M-4 -6 C14 -10 30 -6 36 6 L46 30 L30 14 C20 6 8 8 -4 6 Z'); vol(x, p, lin(x, 0, -8, 0, 30, ...C), { d: 4, edge: ink, ew: e * 2 }); });
    const cang = sprite(-22, -58, 40, 14, k, (x) => {
      const p = P('M-10 8 C-22 -8 -20 -34 -4 -48 C2 -52 8 -50 6 -44 C2 -34 4 -28 10 -24 C12 -34 20 -44 30 -44 C38 -40 34 -14 18 2 C10 10 -2 14 -10 8 Z'); vol(x, p, lin(x, -20, -40, 30, 10, ...C), { d: 7, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.85)' }); gloss(x, p, -8, -26, 5, 12, .7, .2);
    });
    const mai = sprite(-72, -46, 72, 50, k, (x) => {
      const p = P('M-66 -8 C-60 -36 -30 -42 0 -42 C30 -42 60 -36 66 -8 C62 20 34 44 0 44 C-34 44 -62 20 -66 -8 Z'); vol(x, p, lin(x, 0, -42, 0, 44, ...C), { d: 13, edge: ink, ew: e * 2.5, rim: 'rgba(255,255,255,.9)', deco: () => fill(x, P('M-60 14 C-30 30 30 30 60 14 L40 60 L-40 60 Z'), 'rgba(255,240,210,.42)') });
      for (const m of [-1, 1]) { shape(x, P(`M${m * 60} -14 L${m * 76} -22 L${m * 64} -2 Z`), C[1], ink, e * 1.6); fill(x, E(m * 34, 16, 8, 5), 'rgba(255,60,80,.45)'); }
      const mm = P('M-15 14 Q0 20 15 14 Q12 32 0 32 Q-12 32 -15 14 Z'); shape(x, mm, '#6a0a18', ink, e * 1.7); x.save(); x.clip(mm); fill(x, E(0, 32, 8, 6), '#ff8a9a'); fill(x, P('M-10 12 h7 v7 h-7 Z M3 12 h7 v7 h-7 Z'), '#fff'); x.restore(); gloss(x, p, -26, -28, 20, 6, .65, -.2);
    });
    const mat = sprite(-15, -34, 15, 12, k * 1.2, (x) => { stroke(x, P('M0 10 V-12'), ink, e * 8); stroke(x, P('M0 10 V-12'), C[1], e * 4.6); shape(x, E(0, -18, 12.5, 13.5), '#fff', ink, e * 2); fill(x, E(1, -16, 7, 8.4), '#1a0c14'); fill(x, E(-2, -20, 3), '#fff'); fill(x, E(4, -12, 1.6), '#fff'); });
    return (g, t, tren) => {
      const w = Math.sin(t * 7), q = Math.sin(t * 3); for (const m of [-1, 1]) for (let i = 0; i < 3; i++) at(g, chan, m * (46 - i * 7), 10 + i * 11, m * (.1 + i * .3 + Math.sin(t * 9 + i * 2 + m) * .13), m, 1);
      for (const m of [-1, 1]) { arm(g, [[m * 54, -4], [m * 78, -8], [m * 82, -22]], 11, ink, C[1]); g.save(); g.translate(m * 82, -24); g.rotate(m * (.1 + Math.max(0, m > 0 ? w : -w) * .28)); g.scale(m, 1); put(g, cang); g.restore(); }
      g.save(); g.translate(0, q * 2); if (tren) tren(g); put(g, mai); for (const m of [-1, 1]) at(g, mat, m * 17, -30, m * .16 + q * .07); g.restore();
    };
  }

  BancaArt.add('cuabom', (k) => { // cua đỏ cõng ba quả bom cháy ngòi
    const e = 1.25 / k, ink = '#3a0810', cua = thanCua(k, ['#ffa07a', '#f03a2a', '#8a0c14'], ink);
    const bom = sprite(-30, -40, 30, 30, k * 1.1, (x) => { const p = E(0, 2, 25); vol(x, p, rad(x, -8, -8, 2, 34, '#8a94ac', '#2e3448', '#0a0c16'), { d: 8, edge: '#04050a', ew: e * 2.2, rim: 'rgba(190,210,255,.8)' }); gloss(x, p, -9, -9, 7, 5, .9, -.6); shape(x, P('M-8 -28 h16 v7 h-16 Z'), '#ffc21a', '#4a2400', e * 1.6); stroke(x, P('M0 -28 C2 -36 8 -38 12 -36'), '#f4e0b0', e * 3.4); fill(x, P('M-11 -2 L11 8 M0 0'), '#fff'); for (const m of [-1, 1]) fill(x, E(m * 8, 4, 4.4, 5), '#ffe27a'); fill(x, P('M-7 14 h14 v4 h-14 Z'), '#ffe27a'); });
    return (g, t) => { cua(g, t, (z) => { for (const [a, b, s, r] of [[-36, -52, .92, -.3], [36, -52, .92, .3], [0, -68, 1.12, 0]]) { at(z, bom, a, b, r + Math.sin(t * 6 + a) * .05, s); const fx = a + Math.cos(r) * 12 * s + Math.sin(r) * 36 * s, fy = b - Math.cos(r) * 36 * s + Math.sin(r) * 12 * s, n = .7 + Math.sin(t * 23 + a) * .3; glow(z, '255,200,80', fx, fy, 24 * n, .95); z.fillStyle = '#fff'; z.beginPath(); z.arc(fx, fy, 3.4, 0, TAU); z.fill(); } }); };
  });

  BancaArt.add('cuaphao', (k) => { // cua xanh máy, đội khẩu pháo laser
    const e = 1.25 / k, ink = '#081c3a', cua = thanCua(k, ['#a0f4ff', '#1e9ae8', '#0c3a8a'], ink);
    const phao = sprite(-42, -96, 42, 16, k * 1.1, (x) => {
      const de = P('M-34 12 C-36 -10 -22 -20 0 -20 C22 -20 36 -10 34 12 Z'); vol(x, de, lin(x, -34, 0, 34, 0, '#6a7a94', '#f0f6ff', '#5a6a86'), { d: 6, edge: ink, ew: e * 2 }); const n = P('M-19 -16 L-13 -78 L13 -78 L19 -16 Z'); vol(x, n, lin(x, -19, 0, 19, 0, '#7a4a00', '#fff2a0', '#c88410'), { d: 6, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.9)' });
      for (const [y, w] of [[-32, 19], [-54, 17]]) shape(x, P(`M${-w} ${y} Q0 ${y + 5} ${w} ${y} V${y + 8} Q0 ${y + 13} ${-w} ${y + 8} Z`), lin(x, -w, 0, w, 0, '#0c5a9a', '#7af0ff', '#0c5a9a'), ink, e * 1.5); shape(x, P('M-20 -92 L20 -92 L14 -76 L-14 -76 Z'), lin(x, -20, 0, 20, 0, '#5a6a86', '#ffffff', '#5a6a86'), ink, e * 1.9); fill(x, E(0, -91, 15, 4), '#0c2a5a'); const m = E(0, -2, 9); shape(x, m, rad(x, -3, -5, 0, 12, '#ffffff', '#5affea', '#0a8aa0'), ink, e * 1.7);
    });
    return (g, t) => { cua(g, t, (z) => { const u = (t * .7) % 1; at(z, phao, 0, -44, Math.sin(t * 1.6) * .16); z.save(); z.translate(0, -44); z.rotate(Math.sin(t * 1.6) * .16); glow(z, '110,245,255', 0, -94, 20 + u * 34, 1 - u * .5); z.globalAlpha = .75; z.strokeStyle = '#d8ffff'; z.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = t * 3 + i * TAU / 3, r = 30 * (1 - u) + 4; z.beginPath(); z.moveTo(Math.cos(a) * r, -94 + Math.sin(a) * r * .7); z.lineTo(Math.cos(a) * r * .5, -94 + Math.sin(a) * r * .35); z.stroke(); } z.globalAlpha = 1; z.restore(); }); };
  });

  /* ---------- lươn điện ---------- */
  BancaArt.add('luondien', (k) => {
    const e = 1.25 / k, ink = '#0c1c34', N = 9;
    const dot = Array.from({ length: N }, (_, i) => { const h = 23 - i * 1.7; return sprite(-17, -h - 13, 17, h + 9, k, (x) => { fin(x, P(`M-14 ${-h + 4} Q-6 ${-h - 13} 12 ${-h + 3} Z`), [0, -h + 4], [-4, -h - 12], '#ffd23f', '#fff6b0', [[-5, -h - 7], [3, -h - 5]], ink, e * 1.5); const p = E(0, 0, 16, h); vol(x, p, lin(x, 0, -h, 0, h, '#5a8ae0', '#24409a', '#ffd86a'), { d: 5, edge: '', rim: 'rgba(190,225,255,.7)' }); fill(x, E(0, -h * .15, 4.4, 5.4), '#fff27a'); }); });
    const dau = sprite(-26, -34, 50, 32, k * 1.1, (x) => { const p = P('M-20 -24 C0 -34 30 -26 42 -8 C48 4 40 16 24 22 C8 28 -10 27 -20 24 Z'); vol(x, p, lin(x, 0, -30, 0, 27, '#6a9af0', '#2a48a8', '#ffd86a'), { d: 9, edge: ink, ew: e * 2.2, rim: 'rgba(210,235,255,.9)' }); eye(x, 18, -9, 9, '#ffd23f', '#fffbd0'); const m = P('M14 9 Q30 12 42 3 Q38 18 20 18 Z'); shape(x, m, '#7a1430', ink, e * 1.7); for (let i = 0; i < 4; i++) shape(x, P(`M${19 + i * 5.4} ${10 - i * 1.2} l4 -.6 l-1.6 5 Z`), '#fff', ink, e * .7); fill(x, E(6, 6, 6, 4), 'rgba(255,110,120,.45)'); });
    return (g, t) => {
      const X = (i) => 48 - i * 15, Y = (i) => Math.sin(t * 5 - i * .62) * (3 + i * 2.1); g.save(); g.lineCap = 'round'; for (let i = N - 1; i >= 0; i--) at(g, dot[i], X(i), Y(i), Math.cos(t * 5 - i * .62) * -.2); at(g, dau, 58, Y(-.6), Math.sin(t * 5) * .06);
      const u = Math.floor(t * 9); g.lineJoin = 'round'; for (let j = 0; j < 3; j++) { const i = (u * 5 + j * 3) % N, s = j % 2 ? 1 : -1; let x = X(i), y = Y(i) + s * 20; g.beginPath(); g.moveTo(x, y); for (let z = 1; z < 5; z++) g.lineTo(x + Math.sin(u * 3.7 + z * 2 + j) * 11, y + s * z * 7); g.strokeStyle = 'rgba(120,220,255,.75)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 2.6; g.stroke(); } g.restore();
    };
  });

  /* ---------- ốc anh vũ ---------- */
  BancaArt.add('ocanhvu', (k) => {
    const e = 1.25 / k, ink = '#4a1c10';
    const vo = sprite(-76, -72, 50, 62, k, (x) => {
      const p = P('M40 22 C46 -22 26 -66 -18 -66 C-56 -66 -72 -34 -70 -4 C-68 34 -40 56 -8 56 C12 56 32 46 40 22 Z'); vol(x, p, rad(x, -14, -16, 6, 78, '#ffffff', '#fff2dc', '#e8c090'), { d: 13, edge: ink, ew: e * 2.5, rim: 'rgba(255,255,255,.95)', deco: () => { for (let i = 0; i < 8; i++) { const a = -2.75 + i * .43; x.save(); x.translate(-12, -4); x.rotate(a); fill(x, P('M16 -4 C34 -13 56 -11 84 -7 L84 7 C58 3 36 4 18 5 Z'), i % 2 ? '#e8562a' : '#c8321e'); x.restore(); } } });
      stroke(x, P('M40 22 C20 34 -14 26 -20 4 C-24 -14 -4 -24 6 -14 C14 -4 6 8 -4 4'), '#7a2c18', e * 3.4); gloss(x, p, -38, -38, 18, 9, .7, -.7);
    });
    const tua = [0, 1, 2, 3, 4].map((i) => sprite(-6, -8, 46, 12, k, (x) => { const p = P('M0 -6 C14 -8 30 -4 42 4 C30 6 14 8 0 6 Z'); vol(x, p, lin(x, 0, 0, 42, 0, '#ffb8a0', i % 2 ? '#ff7a6a' : '#f05a7a'), { d: 3, edge: ink, ew: e * 1.6 }); }));
    const mat = sprite(-20, -24, 34, 24, k * 1.1, (x) => { const p = P('M-16 -18 C6 -26 28 -14 28 2 C28 16 6 22 -14 18 Z'); vol(x, p, lin(x, 0, -22, 0, 20, '#ffd8c0', '#ff9a80'), { d: 6, edge: ink, ew: e * 2 }); eye(x, 6, -2, 11, '#2ab0d0', '#d0fbff'); });
    return (g, t) => { const q = Math.sin(t * 3), z = 1 + Math.sin(t * 6) * .03; g.save(); g.rotate(q * .06); g.scale(z, 2 - z); for (let i = 0; i < 5; i++) at(g, tua[i], 50, 8 + i * 8.6, -.2 + i * .16 + Math.sin(t * 5 + i) * .22); put(g, vo); at(g, mat, 38, 14, q * .05); g.restore(); };
  });

  /* ---------- cá sư tử: vây xoè như quạt ---------- */
  BancaArt.add('casutu', (k) => {
    const e = 1.25 / k, ink = '#4a0c1a', gai = (n, a0, a1, r0, r1) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1), r = r1 * (1 - Math.abs(i / (n - 1) - .45) * .5); return [Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * r, Math.sin(a) * r]; });
    const quat = (n, a0, a1, r0, r1) => sprite(-r1 - 6, -r1 - 6, r1 + 6, r1 + 6, k, (x) => { const G = gai(n, a0, a1, r0, r1); let d = `M${G[0][0]} ${G[0][1]}`; G.forEach((q, i) => { d += ` L${q[2]} ${q[3]}`; const z = G[i + 1]; if (z) d += ` Q${(q[2] + z[2]) * .39} ${(q[3] + z[3]) * .39} ${z[2] * .74} ${z[3] * .74}`; }); d += ` L${G[n - 1][0]} ${G[n - 1][1]} Z`; const p = P(d); shape(x, p, rad(x, 0, 0, r0, r1, 'rgba(255,240,220,.95)', 'rgba(255,120,80,.85)', 'rgba(200,30,60,.8)'), ink, e * 1.4); for (const q of G) { stroke(x, P(`M${q[0]} ${q[1]} L${q[2]} ${q[3]}`), ink, e * 4); stroke(x, P(`M${q[0]} ${q[1]} L${q[2]} ${q[3]}`), '#fff2e0', e * 2); for (const u of [.45, .65, .85]) fill(x, E(q[2] * u, q[3] * u, 3), '#c8203a'); } });
    const lung = quat(9, -2.85, -.75, 12, 74), nguc = quat(7, .25, 2.5, 8, 62), duoi = quat(6, 2.45, 3.85, 6, 50);
    const minh = sprite(-54, -36, 68, 36, k, (x) => { const p = P('M-50 0 C-34 -24 -4 -34 26 -30 C50 -26 62 -10 64 2 C58 18 36 30 12 30 C-14 30 -36 20 -50 0 Z'); vol(x, p, lin(x, 0, -32, 0, 30, '#fff4e4', '#ffd0b0', '#f09a80'), { d: 10, edge: ink, ew: e * 2.3, rim: 'rgba(255,255,255,.95)', deco: () => { for (let i = 0; i < 8; i++) stroke(x, P(`M${-42 + i * 12} -38 Q${-34 + i * 12} 0 ${-44 + i * 12} 38`), i % 2 ? '#e8452e' : '#a81830', i % 2 ? 6 : 4); } }); eye(x, 42, -7, 9.5, '#ffb01e', '#fff0a0'); shape(x, P('M54 8 Q62 8 65 4 Q63 14 54 15 Z'), '#8a1428', ink, e * 1.5); for (const [a, b, c, d] of [[34, -24, 40, -46], [48, -20, 58, -38]]) { stroke(x, P(`M${a} ${b} Q${a - 2} ${d + 8} ${c} ${d}`), ink, e * 4.6); stroke(x, P(`M${a} ${b} Q${a - 2} ${d + 8} ${c} ${d}`), '#ff8a5a', e * 2.6); } });
    return (g, t) => { const q = Math.sin(t * 2.6), w = Math.sin(t * 4.4); g.save(); g.translate(2, 6); at(g, duoi, -44, 0, w * .16); at(g, lung, 4, -12, q * .05, 1, 1 + w * .03); at(g, nguc, 4, 12, -q * .1, .9); put(g, minh); at(g, nguc, 14, 14, .25 + w * .14, .62); g.restore(); };
  });

  /* ---------- cá răng đao: bụng đỏ, hàm lởm chởm ---------- */
  BancaArt.add('capira', (k) => {
    const e = 1.25 / k, ink = '#1a1c2e';
    const duoi = sprite(-52, -42, 14, 42, k, (x) => fin(x, P('M10 -12 C-10 -14 -24 -30 -46 -38 C-36 -14 -36 14 -46 38 C-24 30 -10 14 10 12 Z'), [4, 0], [-46, 0], '#4a5a80', '#ff5a4a', [[-40, -30], [-38, -10], [-38, 10], [-40, 30]], ink, e * 2));
    const lung = sprite(-34, -38, 34, 8, k, (x) => fin(x, P('M-28 6 C-24 -18 -6 -34 16 -34 C12 -20 18 -6 30 6 Z'), [0, 6], [6, -34], '#4a5a80', '#ff7a5a', [[-14, -16], [0, -26], [12, -28]], ink, e * 2));
    const ham = sprite(-10, -8, 46, 34, k * 1.1, (x) => { const p = P('M-4 -2 C10 2 26 2 40 -4 C42 12 30 26 12 28 C2 26 -6 12 -4 -2 Z'); vol(x, p, lin(x, 0, 0, 0, 28, '#ff6a4a', '#c81828'), { d: 6, edge: ink, ew: e * 2 }); for (let i = 0; i < 5; i++) shape(x, P(`M${1 + i * 7.6} ${1 - Math.max(0, i - 2) * 1.6} l7 -.6 l-3 -11 Z`), '#fff', ink, e * 1.1); });
    const minh = sprite(-58, -52, 66, 50, k, (x) => {
      const p = P('M-52 0 C-44 -34 -10 -50 22 -44 C46 -38 60 -20 60 -4 C46 2 34 2 20 0 C16 14 22 28 14 40 C-20 48 -44 28 -52 0 Z'); vol(x, p, lin(x, 0, -48, 0, 46, '#8a9cc8', '#4a5a88', '#ff4a3a'), { d: 12, edge: ink, ew: e * 2.4, rim: 'rgba(225,235,255,.95)', deco: () => { for (let i = 0; i < 16; i++) fill(x, E(-38 + (i * 17) % 56, -26 + (i * 11) % 38, 2.6), 'rgba(230,240,255,.6)'); } });
      for (let i = 0; i < 5; i++) shape(x, P(`M${24 + i * 7.4} ${1 - i * .5} l6.6 -.4 l-3 11 Z`), '#fff', ink, e * 1.1); eye(x, 32, -20, 9.6, '#ff3a2a', '#ffc08a'); stroke(x, P('M20 -36 L46 -26'), ink, e * 5); gloss(x, p, -10, -36, 20, 6, .6, -.15);
    });
    const vay = sprite(-28, -8, 12, 26, k, (x) => fin(x, P('M8 -4 C4 12 -8 22 -24 22 C-22 8 -10 -4 8 -4 Z'), [6, -2], [-22, 20], '#ff6a4a', '#ffc0a0', [[-18, 18], [-14, 10]], ink, e * 1.8));
    return (g, t) => { const q = Math.sin(t * 8), c = Math.max(0, Math.sin(t * 5)); g.save(); at(g, duoi, -48, 0, q * .3); at(g, lung, 0, -42, q * .05); at(g, ham, 18, 5, .06 + c * .36); g.save(); g.rotate(-c * .05); put(g, minh); g.restore(); at(g, vay, 0, 16, .2 + q * .3); g.restore(); };
  });

  /* ---------- Bạch Tuộc Khổng Lồ: đội xoáy nước, quấn mỏ neo và rương vàng ---------- */
  BancaArt.add('kraken', (k) => {
    const e = 1.25 / k, ink = '#1c0428', TIM = ['#d88aff', '#8a2ac8', '#3a0a6a'];
    const dau = sprite(-74, -92, 74, 62, k * 1.15, (x) => {
      const p = P('M-58 34 C-78 -4 -62 -84 0 -88 C62 -84 78 -4 58 34 C40 56 -40 56 -58 34 Z'); vol(x, p, rad(x, -16, -40, 8, 106, ...TIM), { d: 18, edge: ink, ew: e * 2.8, rim: 'rgba(250,200,255,.95)', deco: () => { for (const [a, b, r] of [[-34, -52, 9], [-14, -70, 7], [20, -66, 10], [42, -44, 7], [36, -70, 4], [-46, -30, 5], [2, -54, 5]]) { fill(x, E(a, b, r, r * .8), 'rgba(255,150,240,.55)'); fill(x, E(a - r * .2, b - r * .2, r * .5, r * .4), 'rgba(255,225,255,.6)'); } } });
      for (const m of [-1, 1]) { fill(x, E(m * 24, 0, 21, 19), 'rgba(30,0,50,.55)'); shape(x, E(m * 24, 2, 17, 15), rad(x, m * 24, 2, 2, 18, '#fffbc0', '#ffd21a', '#ff7a1a'), ink, e * 2.2); fill(x, E(m * 22, 3, 4.6, 12), '#1a0420'); fill(x, E(m * 24 - 6, -4, 4), '#fff'); shape(x, P(`M${m * 2} -4 C${m * 14} -22 ${m * 34} -26 ${m * 50} -16 C${m * 36} -14 ${m * 18} -6 ${m * 4} 6 Z`), '#4a1078', ink, e * 2); }
      const mm = P('M-28 24 Q0 34 28 24 Q24 50 0 50 Q-24 50 -28 24 Z'); shape(x, mm, '#5a0428', ink, e * 2.2); x.save(); x.clip(mm); fill(x, E(0, 50, 15, 9), '#ff5a8a'); for (let i = -3; i < 4; i++) shape(x, P(`M${i * 7.6 - 3.4} 25 h7 l-3.5 9 Z`), '#fff', ink, e * .8); x.restore(); gloss(x, p, -30, -60, 20, 12, .7, -.6);
      const vm = P('M-34 -74 L-42 -108 L-20 -94 L0 -116 L20 -94 L42 -108 L34 -74 C14 -84 -14 -84 -34 -74 Z'); x.save(); x.translate(0, 8); shape(x, vm, lin(x, -40, 0, 40, 0, '#a86400', '#fff4a0', '#d89010'), '#4a2400', e * 2.2); for (const [a, b, c] of [[0, -92, '#ff3a5a'], [-24, -86, '#3affc8'], [24, -86, '#3ac8ff']]) shape(x, E(a, b, 5), c, '#4a2400', e * 1.4); x.restore();
    });
    const neo = sprite(-26, -44, 26, 34, k, (x) => { stroke(x, P('M0 -26 V24 M-14 -14 H14 M-20 8 C-20 24 -8 28 0 28 C8 28 20 24 20 8'), ink, 11); stroke(x, P('M0 -26 V24 M-14 -14 H14 M-20 8 C-20 24 -8 28 0 28 C8 28 20 24 20 8'), '#a8b8d0', 6.4); stroke(x, E(0, -33, 7), ink, 7.6); stroke(x, E(0, -33, 7), '#a8b8d0', 3.6); for (const m of [-1, 1]) shape(x, P(`M${m * 20} 0 L${m * 27} 14 L${m * 13} 13 Z`), '#a8b8d0', ink, e * 1.6); });
    const ruong = sprite(-32, -32, 32, 26, k, (x) => { for (let i = 0; i < 9; i++) shape(x, E(-20 + i * 5, -11 - Math.sin(i / 8 * Math.PI) * 9, 6.4), '#ffd23f', '#8a5a00', e * 1.3); const p = P('M-28 -10 H28 V20 H-28 Z'); vol(x, p, lin(x, 0, -10, 0, 20, '#c07a3a', '#6a3410'), { d: 5, edge: ink, ew: e * 2 }); for (const a of [-20, 14]) fill(x, P(`M${a} -10 h6 v30 h-6 Z`), '#ffc21a'); shape(x, P('M-6 -13 h12 v13 h-12 Z'), '#ffe27a', ink, e * 1.5); });
    const voi = (g, t, x0, y0, m, L, ph, z) => { // một vòi: xương sống uốn, vẽ từ gốc to ra ngọn nhỏ, có giác mút
      const Q = []; for (let i = 0; i <= 12; i++) { const u = i / 12; Q.push([x0 + m * (Math.sin(u * 2.2 + ph) * 34 + u * L), y0 + 26 * Math.sin(u * 3) + 52 * u * z + Math.sin(t * 2.4 + u * 4.4 + ph * 2) * 15 * u]); }
      for (const [c, d] of [[ink, 3.2], ['#8a2ac8', 0]]) { g.fillStyle = c; for (let i = 0; i < 48; i++) { const u = i / 48, j = Math.floor(u * 12), f = u * 12 - j, a = Q[j], b = Q[j + 1]; g.beginPath(); g.arc(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, 15 * (1 - u * .78) + d, 0, TAU); g.fill(); } }
      for (let i = 1; i < 12; i++) { const u = i / 12, r = 5.6 * (1 - u * .7); g.fillStyle = '#ffb8ea'; g.beginPath(); g.arc(Q[i][0], Q[i][1] + r * .8, r, 0, TAU); g.fill(); g.fillStyle = '#a84ab8'; g.beginPath(); g.arc(Q[i][0], Q[i][1] + r * .8, r * .42, 0, TAU); g.fill(); } return Q[12];
    };
    return (g, t) => {
      const q = Math.sin(t * 2); g.save(); g.translate(0, 4 + q * 4); glow(g, '200,90,255', 0, -10, 180, .45); const a = voi(g, t, -40, 28, -1, 62, .3, -1.1), b = voi(g, t, 40, 28, 1, 62, .9, -1.1); at(g, neo, a[0], a[1] - 6, -.3 + q * .15); at(g, ruong, b[0], b[1] - 12, .1 + q * .08);
      for (const [x, m, L, p, z] of [[-34, -1, 74, 1.4, .5], [34, 1, 74, 2, .5], [-18, -1, 36, 2.4, 1.1], [18, 1, 36, 3, 1.1]]) voi(g, t, x, 40, m, L, p, z); g.save(); g.translate(0, -14); g.scale(1 + q * .02, 1 - q * .02); put(g, dau); g.restore(); sparkle(g, t, 6, 116, 90, 12, '#ffc8ff', 0, -10); g.restore();
    };
  });

  /* ---------- Mẹ Âu Cơ: tiên nữ cánh trắng, ngồi mây, ôm bọc trăm trứng ---------- */
  BancaArt.add('auco', (k) => {
    const e = 1.25 / k, ink = '#3a2030', da = ['#fff0e0', '#ffd0b0', '#e89a7a'];
    const canh = sprite(-104, -92, 12, 52, k, (x) => { for (let i = 0; i < 7; i++) { const a = -2.5 + i * .24, L = 98 - i * 9, p = P(`M0 ${-6 + i * 4} C${Math.cos(a) * L * .4 - 8} ${Math.sin(a) * L * .7} ${Math.cos(a) * L * .8} ${Math.sin(a) * L} ${Math.cos(a) * L} ${Math.sin(a) * L} C${Math.cos(a) * L * .96} ${Math.sin(a) * L * .6 + 12} ${Math.cos(a) * L * .4} ${Math.sin(a) * L * .3 + 18} 0 ${10 + i * 4} Z`); vol(x, p, lin(x, 0, 0, Math.cos(a) * L, Math.sin(a) * L, '#ffffff', '#fdf2ff', '#c8d8ff'), { d: 5, edge: '#8a90b8', ew: e * 1.7 }); } });
    const may = sprite(-94, -22, 94, 46, k, (x) => { const p = P('M-84 24 C-98 8 -76 -10 -58 -4 C-50 -22 -20 -22 -10 -8 C0 -24 36 -22 44 -6 C64 -14 92 2 82 22 C70 42 -66 44 -84 24 Z'); vol(x, p, lin(x, 0, -18, 0, 40, '#ffffff', '#ffe8f4', '#e0b8e8'), { d: 10, edge: '#a878a8', ew: e * 2.2, rim: 'rgba(255,255,255,.95)' }); for (const [a, b, r] of [[-54, 14, 13], [-6, 14, 16], [48, 14, 13]]) stroke(x, P(`M${a - r} ${b} C${a - r} ${b - r * 1.3} ${a + r} ${b - r * 1.3} ${a + r} ${b} C${a + r} ${b + r * .8} ${a - r * .3} ${b + r * .8} ${a - r * .2} ${b}`), 'rgba(220,130,200,.6)', e * 3); });
    const vay = sprite(-58, -44, 58, 42, k, (x) => { const p = P('M-22 -40 C-30 -14 -58 10 -54 32 C-30 42 30 42 54 32 C58 10 30 -14 22 -40 Z'); vol(x, p, lin(x, 0, -40, 0, 38, '#ffffff', '#fff0c8', '#f0b85a'), { d: 9, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.95)' }); for (const a of [-34, -13, 13, 34]) stroke(x, P(`M${a * .4} -30 Q${a * .8} 4 ${a} 34`), 'rgba(200,130,40,.4)', e * 2); const v = P('M-55 26 C-30 36 30 36 55 26 L53 34 C30 43 -30 43 -53 34 Z'); shape(x, v, '#e0304a', ink, e * 1.5); for (let i = -4; i < 5; i++) fill(x, E(i * 11, 34 - Math.abs(i) * .7, 2.8), '#ffe27a'); shape(x, P('M-23 -40 C-8 -34 8 -34 23 -40 L25 -28 C8 -22 -8 -22 -25 -28 Z'), '#e0304a', ink, e * 1.6); });
    const than = sprite(-34, -40, 34, 20, k, (x) => { const p = P('M-24 -28 C-10 -36 10 -36 24 -28 C28 -10 20 2 22 16 C8 20 -8 20 -22 16 C-20 2 -28 -10 -24 -28 Z'); vol(x, p, lin(x, 0, -34, 0, 18, '#ffffff', '#fff2d8', '#f4cf8a'), { d: 7, edge: ink, ew: e * 1.9 }); shape(x, P('M-11 -34 L0 -14 L11 -34 Z'), da[1], ink, e * 1.4); stroke(x, P('M-15 -34 L0 -8 L15 -34'), '#e0304a', e * 4.6); for (let i = 0; i < 9; i++) { const u = i / 8 * Math.PI; shape(x, E(Math.cos(u) * 13, -27 + Math.sin(u) * 12, 2.7), '#ffffff', '#b08a5a', e); } });
    const dau = sprite(-60, -84, 60, 74, k * 1.35, (x) => {
      const toc = P('M-38 2 C-46 -38 -24 -54 0 -54 C24 -54 46 -38 38 2 C46 24 50 48 40 68 C30 56 30 40 28 26 L-28 26 C-30 40 -30 56 -40 68 C-50 48 -46 24 -38 2 Z'); vol(x, toc, lin(x, 0, -54, 0, 66, '#4a3040', '#1a0c18'), { d: 7, edge: ink, ew: e * 1.6 }); for (const m of [-1, 1]) { shape(x, E(m * 33, 4, 5.4, 7.4), da[1], ink, e * 1.2); shape(x, E(m * 34, 15, 3.6, 5), '#ffd23f', ink, e); }
      const f = P('M-31 -8 C-33 -32 33 -32 31 -8 C33 13 18 32 0 34 C-18 32 -33 13 -31 -8 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...da), { d: 6, shade: 'rgba(230,110,90,.18)', edge: ink, ew: e * 1.5 }); eyes(x, e, 13, 1, 8.6, 9.8, ['#2a1420', '#7a4a3a', '#d8a06a'], '#0c0408'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 5} -13 Q${m * 14} -18 ${m * 24} -13`), '#3a2028', e * 2.4); stroke(x, P(`M${m * 21} -4 L${m * 27} -8`), '#1a0c14', e * 2.4); fill(x, E(m * 21, 14, 6.6, 4), 'rgba(255,100,120,.45)'); } stroke(x, P('M-2.4 11 q2.4 2 4.8 0'), 'rgba(200,90,80,.7)', e * 1.5); shape(x, P('M-8 19 Q-4 16 0 18 Q4 16 8 19 Q4 26 0 26 Q-4 26 -8 19 Z'), '#e8304a', ink, e);
      shape(x, P('M-36 -8 C-34 -26 -18 -34 0 -38 C18 -34 34 -26 36 -8 C26 -22 12 -28 0 -28 C-12 -28 -26 -22 -36 -8 Z'), '#24121e', ink, e); fill(x, E(0, -15, 2.4), '#e0304a');
      const m = P('M-38 -30 C-30 -48 -20 -46 -17 -60 C-10 -52 -6 -60 0 -78 C6 -60 10 -52 17 -60 C20 -46 30 -48 38 -30 C16 -42 -16 -42 -38 -30 Z'); shape(x, m, lin(x, -36, 0, 36, 0, '#c07800', '#fff6b0', '#e0a010'), '#5a3000', e * 1.8); for (const [a, b, r, c] of [[0, -54, 5, '#ff3a5a'], [-20, -45, 3.6, '#5affd0'], [20, -45, 3.6, '#5affd0']]) shape(x, E(a, b, r), c, '#5a3000', e * 1.2);
    });
    const trung = sprite(-50, -34, 50, 30, k * 1.1, (x) => { // giỏ lụa đựng trứng
      for (const [a, b] of [[-8, -26], [8, -26], [-24, -18], [-12, -19], [0, -20], [12, -19], [24, -18], [-36, -7], [-26, -9], [-15, -10], [-5, -11], [5, -11], [15, -10], [26, -9], [36, -7]]) { const p = E(a, b, 7, 8.8); vol(x, p, rad(x, a - 2, b - 3, 1, 10, '#ffffff', '#ffe9a0', '#f0b040'), { d: 2, edge: '#9a6a20', ew: e * 1.4 }); } const p = P('M-46 -4 C-24 8 24 8 46 -4 C44 18 24 27 0 27 C-24 27 -44 18 -46 -4 Z'); vol(x, p, lin(x, 0, -4, 0, 27, '#ff8aa0', '#d8203e', '#8a0a24'), { d: 7, edge: ink, ew: e * 2.1, rim: 'rgba(255,230,230,.95)' }); for (const [a, b] of [[-26, 10], [0, 15], [26, 10]]) for (let i = 0; i < 5; i++) { const u = i * TAU / 5; fill(x, E(a + Math.cos(u) * 4.4, b + Math.sin(u) * 4.4, 2.6), '#ffe27a'); }
    });
    return (g, t) => {
      const q = Math.sin(t * 2), w = Math.sin(t * 2.6), n = .5 + Math.sin(t * 3) * .2; g.save(); g.translate(0, 16 + q * 5); glow(g, '255,235,170', 0, -30, 190, .6); for (const m of [-1, 1]) { g.save(); g.translate(m * 16, -34); g.scale(m < 0 ? 1 : -1, 1); g.rotate(w * .09); put(g, canh); g.restore(); }
      at(g, may, 0, 58 + w * 2); at(g, vay, 0, 32); g.save(); g.rotate(q * .02); at(g, than, 0, -26); g.save(); g.translate(0, -86); g.rotate(w * .04); g.scale(.92, .92); put(g, dau); g.restore(); glow(g, '255,235,150', 0, 34, 70, n); at(g, trung, 0, 42 + w * 1.4, 0, 1.06); for (const m of [-1, 1]) { arm(g, [[m * 23, -46], [m * 50, -6], [m * 44, 36]], 12, ink, '#fff2d8'); tay(g, m * 43, 39, 7, da[1], ink); } g.restore(); sparkle(g, t, 9, 112, 100, 13, '#fff2b0', 0, -26); g.restore();
    };
  });
})();

/* ---------- NGƯ TINH: trùm chung thứ hai, cá thành tinh trăm tuổi trong truyện Lạc Long Quân, nhìn thẳng mặt, hàm rộng nuốt thuyền ---------- */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, glow, sparkle, TAU } = BancaArt.kit;
  BancaArt.add('ngutinh', (k) => {
    const e = 1.25 / k, ink = '#04141a', DA = ['#5ac8b0', '#14706e', '#06303c'];
    const gai = sprite(-104, -112, 104, 10, k, (x) => { for (let i = -4; i <= 4; i++) { const h = 100 - Math.abs(i) * 13, a = i * 17; fin(x, P(`M${a - 13} 4 Q${a + i * 3 - 7} ${-h * .55} ${a + i * 7} ${-h} Q${a + i * 3 + 9} ${-h * .5} ${a + 13} 4 Z`), [a, 0], [a + i * 7, -h], '#d8305a', '#ffb03a', [[a + i * 6, -h * .8]], ink, e * 2); } });
    const vay = sprite(-74, -50, 14, 62, k, (x) => fin(x, P('M8 -16 C-22 -40 -54 -48 -68 -40 C-58 -28 -70 -14 -70 0 C-56 6 -62 26 -52 40 C-38 34 -30 52 -14 54 C-10 34 4 20 10 12 Z'), [6, 0], [-68, 0], '#d8305a', '#ffb03a', [[-62, -36], [-64, -2], [-46, 34], [-14, 48]], ink, e * 2.2));
    const dau = sprite(-92, -76, 92, 86, k, (x) => {
      const p = P('M-84 10 C-88 -36 -50 -70 0 -70 C50 -70 88 -36 84 10 C80 52 44 80 0 80 C-44 80 -80 52 -84 10 Z'); vol(x, p, rad(x, -18, -34, 8, 128, ...DA), { d: 18, edge: ink, ew: e * 3, rim: 'rgba(190,255,235,.9)', deco: () => { for (let r = 0; r < 7; r++) for (let i = -6; i <= 6; i++) stroke(x, E(i * 15 + (r % 2) * 7.5, -66 + r * 13, 8.5), 'rgba(2,34,42,.4)', e * 1.7); fill(x, P('M-70 44 C-40 26 40 26 70 44 L50 90 L-50 90 Z'), 'rgba(255,214,150,.5)'); } }); gloss(x, p, -34, -50, 26, 9, .55, -.3);
      for (const [a, b, c, d] of [[-62, -20, -46, -2], [-56, -26, -42, -10], [58, 18, 70, 2]]) stroke(x, P(`M${a} ${b} L${c} ${d}`), 'rgba(230,255,245,.55)', e * 2.6); // sẹo cũ
    });
    const mieng = (g, c) => { const h = 14 + c * 26; g.save(); g.translate(0, 34); g.beginPath(); g.moveTo(-62, -8); g.quadraticCurveTo(0, -24, 62, -8); g.quadraticCurveTo(54, h, 0, h + 8); g.quadraticCurveTo(-54, h, -62, -8); g.closePath(); g.fillStyle = '#3a0414'; g.fill(); g.lineWidth = 4.5; g.strokeStyle = ink; g.stroke(); g.save(); g.clip(); g.fillStyle = '#e8406a'; g.beginPath(); g.ellipse(0, h + 6, 32, 6 + c * 12, 0, 0, TAU); g.fill(); g.fillStyle = '#fff8e0'; g.strokeStyle = '#7a5a2a'; g.lineWidth = 1.4; for (let i = -5; i <= 5; i++) { const y = -17 + i * i * .36, z = i % 2 ? 20 : 14; g.beginPath(); g.moveTo(i * 11 - 6.5, y); g.lineTo(i * 11 + 6.5, y); g.lineTo(i * 11, y + z); g.closePath(); g.fill(); g.stroke(); } for (let i = -4; i <= 4; i++) { const y = h + 9 - i * i * 1.1, z = 15; g.beginPath(); g.moveTo(i * 11 - 6, y); g.lineTo(i * 11 + 6, y); g.lineTo(i * 11, y - z); g.closePath(); g.fill(); g.stroke(); } g.restore(); g.restore(); };
    const mat = (g, x, y, r, dien, t, s) => { g.save(); g.translate(x, y); glow(g, dien ? '255,60,40' : '255,220,60', 0, 0, r * 2.1, .8); g.fillStyle = ink; g.beginPath(); g.arc(0, 0, r + 3, 0, TAU); g.fill(); const q = g.createRadialGradient(-r * .3, -r * .3, 1, 0, 0, r); q.addColorStop(0, '#fffbd0'); q.addColorStop(.6, dien ? '#ff7a2a' : '#ffd21a'); q.addColorStop(1, dien ? '#c80c1c' : '#e07a10'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.fillStyle = '#0c0408'; g.beginPath(); g.ellipse(Math.sin(t * .9) * r * .25, 0, r * .24, r * .72, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * .35, -r * .4, r * .2, 0, TAU); g.fill(); if (s) { g.fillStyle = '#0c4a4e'; g.strokeStyle = ink; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-s * (r + 7), -r * 1.1); g.quadraticCurveTo(0, -r * 1.5, s * (r + 5), -r * .1); g.lineTo(s * (r + 7), -r * .75); g.quadraticCurveTo(0, -r * 2.1, -s * (r + 9), -r * 1.5); g.closePath(); g.fill(); g.stroke(); } g.restore(); };
    return (g, t) => {
      const m = BancaArt.mau === undefined ? 1 : BancaArt.mau, dien = m < 1 / 3, q = Math.sin(t * (dien ? 4 : 2)), w = Math.sin(t * (dien ? 5 : 2.6)), c = .35 + .65 * Math.max(0, Math.sin(t * (dien ? 3.4 : 1.7))); g.save(); if (dien) g.translate(Math.sin(t * 31) * 1.8, 0); glow(g, dien ? '255,70,50' : '60,230,200', 0, 0, 185, .55);
      g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(170,250,240,${.38 - i * .1})`; g.lineWidth = 6 - i; g.beginPath(); g.ellipse(0, 78 + i * 7, 84 + i * 16 + q * 4, 15 + i * 3, 0, t * (1 + i * .3), t * (1 + i * .3) + 4.4); g.stroke(); }
      at(g, gai, 0, -48, 0, 1 + w * .025, 1 + q * .03); for (const s of [-1, 1]) { g.save(); g.translate(s * 76, 14); g.scale(-s, 1); g.rotate(w * .16); put(g, vay); g.restore(); }
      g.save(); g.scale(1 + q * .015, 1 - q * .015); put(g, dau); mieng(g, c); for (const s of [-1, 1]) mat(g, s * 38, -14, 16, dien, t, s); mat(g, 0, -44, 9.5, dien, t + 1, 0);
      if (m < 2 / 3) { g.strokeStyle = '#ffb03a'; g.lineWidth = 3; for (const d of [[[-70, 20], [-56, 10], [-60, -2], [-48, -8]], [[52, -44], [60, -32], [54, -24], [66, -14]], ...(dien ? [[[-20, -66], [-14, -54], [-24, -46]], [[62, 40], [50, 32], [56, 22]]] : [])]) { g.beginPath(); d.forEach((z, i) => g[i ? 'lineTo' : 'moveTo'](...z)); g.stroke(); } } // da nứt dần khi mất máu
      g.restore(); for (const s of [-1, 1]) { g.lineWidth = 7; g.strokeStyle = ink; const v = (z, st) => { g.lineWidth = z; g.strokeStyle = st; g.beginPath(); g.moveTo(s * 56, 26); g.bezierCurveTo(s * 92, 24 + w * 9, s * 88, 62 + q * 8, s * 112, 58 + w * 12); g.stroke(); }; v(8, ink); v(4.4, '#ffb03a'); }
      for (let i = 0; i < 6; i++) { const u = (t * .4 + i / 6) % 1; g.strokeStyle = `rgba(225,255,255,${.8 * (1 - u)})`; g.lineWidth = 2; g.beginPath(); g.arc((i - 2.5) * 17 + Math.sin(u * 7 + i) * 6, 30 - u * 130, 3 + (i % 3) * 2, 0, TAU); g.stroke(); } sparkle(g, t, 5, 120, 90, 11, dien ? '#ffb0a0' : '#b0fff0'); g.restore();
    };
  });
})();
