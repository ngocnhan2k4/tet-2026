'use strict';
/* BẮN CÁ, PHẦN MƯỜI (v7.93): Thạch Sanh ngồi niêu cơm gảy đàn thần, Thiên Lôi cưỡi mây sấm, cá nhà táng, chim cánh cụt đội nón, tôm tít võ sĩ, cá thần tiên, sao biển. Tranh vẽ mới, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, eye, eyes, arm, ribbon, glow, sparkle, TAU } = BancaArt.kit;
  const tay = (g, x, y, r, c, ink) => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = 2.2; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke(); };

  /* ---------- sao biển ---------- */
  BancaArt.add('saobien', (k) => {
    const e = 1.25 / k, ink = '#7a1c10'; const sao = (r1, r2) => { let d = ''; for (let i = 0; i < 5; i++) { const a = -TAU / 4 + i * TAU / 5, b = a + TAU / 10, q = (u, r) => `${(Math.cos(u) * r).toFixed(1)} ${(Math.sin(u) * r).toFixed(1)}`; d += `${i ? 'L' : 'M'}${q(a - .22, r1 * .84)} Q${q(a, r1 * 1.12)} ${q(a + .22, r1 * .84)} Q${q(b, r2 * .82)} ${q(a + TAU / 5 - .22, r1 * .84)} `; } return P(d + 'Z'); };
    const minh = sprite(-104, -104, 104, 104, k, (x) => {
      const p = sao(94, 46); vol(x, p, rad(x, -10, -20, 6, 100, '#ffd08a', '#ff8a3a', '#e0402a'), { d: 15, edge: ink, ew: e * 2.6, rim: 'rgba(255,245,210,.95)' });
      for (let i = 0; i < 5; i++) { const a = -TAU / 4 + i * TAU / 5; for (let j = 0; j < 4; j++) fill(x, E(Math.cos(a) * (40 + j * 13), Math.sin(a) * (40 + j * 13), 5 - j * .8), 'rgba(255,245,200,.8)'); for (const m of [-1, 1]) for (let j = 0; j < 2; j++) fill(x, E(Math.cos(a + m * .24) * (42 + j * 13), Math.sin(a + m * .24) * (42 + j * 13), 2.6), 'rgba(255,240,190,.65)'); }
      eyes(x, e, 15, -4, 10.5, 12, ['#3a1006', '#8a3a1a', '#ffb060'], '#1a0804'); for (const m of [-1, 1]) fill(x, E(m * 29, 13, 8, 5), 'rgba(255,60,60,.42)'); const mm = P('M-10 14 Q0 17 10 14 Q8 27 0 27 Q-8 27 -10 14 Z'); shape(x, mm, '#a01420', ink, e * 1.6); x.save(); x.clip(mm); fill(x, E(0, 27, 7, 5), '#ff8a9a'); x.restore();
    });
    return (g, t) => { const q = Math.sin(t * 3); g.save(); g.rotate(q * .28); g.scale(1 + Math.sin(t * 6) * .035, 1 - Math.sin(t * 6) * .035); put(g, minh); g.restore(); };
  });

  /* ---------- cá thần tiên ---------- */
  BancaArt.add('thantien', (k) => {
    const e = 1.25 / k, ink = '#1c2a4a';
    const tren = sprite(-74, -112, 34, 10, k, (x) => fin(x, P('M26 4 C22 -36 -8 -84 -66 -108 C-56 -66 -44 -30 -34 4 Z'), [0, 0], [-60, -104], '#ffe05a', '#ffffff', [[-58, -98], [-50, -70], [-40, -40], [4, -50]], ink, e * 2));
    const duoi2 = sprite(-74, -10, 34, 112, k, (x) => fin(x, P('M26 -4 C22 36 -8 84 -66 108 C-56 66 -44 30 -34 -4 Z'), [0, 0], [-60, 104], '#ffe05a', '#ffffff', [[-58, 98], [-50, 70], [-40, 40], [4, 50]], ink, e * 2));
    const duoi = sprite(-50, -38, 12, 38, k, (x) => fin(x, P('M8 -10 C-12 -12 -28 -28 -46 -34 C-38 -12 -38 12 -46 34 C-28 28 -12 12 8 10 Z'), [4, 0], [-46, 0], '#ffd23f', '#fffbe0', [[-40, -26], [-38, -9], [-38, 9], [-40, 26]], ink, e * 1.9));
    const minh = sprite(-62, -64, 76, 64, k, (x) => {
      const p = P('M-56 0 C-46 -36 -14 -60 14 -56 C40 -50 60 -22 72 2 C60 24 40 50 14 56 C-14 60 -46 36 -56 0 Z'); vol(x, p, lin(x, 0, -56, 0, 56, '#ffffff', '#e8f0ff', '#a8bce0'), { d: 11, edge: ink, ew: e * 2.3, rim: 'rgba(255,255,255,.95)', deco: () => { for (const [a, w, c] of [[-34, 13, '#26345e'], [0, 17, '#26345e'], [38, 11, '#26345e']]) stroke(x, P(`M${a} -66 Q${a + 13} 0 ${a} 66`), c, w); for (const a of [-18, 20]) stroke(x, P(`M${a} -66 Q${a + 13} 0 ${a} 66`), 'rgba(255,200,40,.85)', 5); } });
      eye(x, 47, -9, 9.5, '#ff7a1a', '#ffe08a'); shape(x, P('M69 1 C78 -1 79 8 71 9 Z'), '#ff9a7a', ink, e * 1.5); gloss(x, p, 6, -40, 24, 7, .7, -.05); fill(x, E(50, 12, 7, 4), 'rgba(255,110,110,.45)');
    });
    const rau = sprite(-54, -4, 8, 54, k, (x) => { for (const s of [0, 9]) stroke(x, P(`M4 ${s * .3} C-6 ${20 + s} -26 ${36 + s * .6} -48 ${42 + s}`), s ? '#fff6c8' : '#ffd23f', e * 3.4); });
    return (g, t) => { const q = Math.sin(t * 5), w = Math.sin(t * 2.6); g.save(); g.translate(-4, 0); at(g, duoi, -50, 0, q * .24); at(g, tren, 0, -46, w * .06, 1, 1 + w * .03); at(g, duoi2, 0, 46, -w * .06, 1, 1 - w * .03); at(g, rau, 18, 48, w * .14); g.save(); g.rotate(q * .02); put(g, minh); g.restore(); g.restore(); };
  });

  /* ---------- tôm tít võ sĩ, đeo găng đấm bốc ---------- */
  BancaArt.add('tomtit', (k) => {
    const e = 1.25 / k, ink = '#14303a';
    const dot = (w, h, c) => sprite(-w - 4, -h - 4, w + 4, h + 4, k, (x) => { const p = P(`M${-w} ${-h * .7} C${-w * .4} ${-h * 1.1} ${w * .5} ${-h * 1.05} ${w} ${-h * .8} C${w * .8} 0 ${w * .8} ${h * .4} ${w} ${h * .8} C${w * .3} ${h * 1.1} ${-w * .5} ${h} ${-w} ${h * .7} C${-w * .8} 0 ${-w * .8} 0 ${-w} ${-h * .7} Z`); vol(x, p, lin(x, 0, -h, 0, h, ...c), { d: 7, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.8)' }); });
    const D = [['#ff8a4a', '#e0402a', '#8a1420'], ['#ffd23f', '#f08a1e', '#b8480a'], ['#a0f06a', '#3ab04a', '#14702e'], ['#6af0e0', '#1aa8b8', '#0a5a7a'], ['#7ab8ff', '#3a6ae0', '#1a2e90']].map((c, i) => dot(15, 24 - i * 2.2, c));
    const duoi = sprite(-46, -34, 14, 34, k, (x) => { for (const s of [-1, 0, 1]) { const p = P(`M8 ${s * 5 - 5} C-10 ${s * 16 - 9} -28 ${s * 26 - 8} -40 ${s * 27} C-28 ${s * 28 + 8} -8 ${s * 18 + 9} 8 ${s * 5 + 5} Z`); vol(x, p, lin(x, 8, 0, -40, 0, s ? '#ff7ab8' : '#ffd23f', s ? '#8a2ad0' : '#ff6a2a'), { d: 5, edge: ink, ew: e * 1.9 }); } });
    const dau = sprite(-34, -50, 48, 36, k, (x) => {
      const p = P('M-28 -22 C-8 -34 24 -30 38 -12 C44 0 40 16 28 24 C8 32 -14 28 -28 20 C-20 6 -20 -8 -28 -22 Z'); vol(x, p, lin(x, 0, -30, 0, 30, '#8affc8', '#1ec08a', '#0a7a6a'), { d: 9, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.9)' }); shape(x, P('M-26 -18 C-4 -30 24 -26 38 -10 L40 -2 C22 -16 -2 -18 -24 -8 Z'), '#ff3a4a', ink, e * 1.3); // băng đô đỏ
      for (const [a, b] of [[12, -34], [30, -28]]) { stroke(x, P(`M${a - 2} -20 L${a} ${b}`), ink, e * 6); stroke(x, P(`M${a - 2} -20 L${a} ${b}`), '#1ec08a', e * 3.4); shape(x, E(a + 1, b - 4, 9.5, 10.5), '#fff', ink, e * 1.8); fill(x, E(a + 4, b - 3, 4.6, 5.6), '#7a2ad0'); fill(x, E(a + 5, b - 3, 2.4, 3.4), '#0c0414'); fill(x, E(a + 3, b - 7, 2), '#fff'); }
      stroke(x, P('M4 -46 L18 -40 M42 -37 L30 -36'), ink, e * 3.8); stroke(x, P('M22 12 Q30 8 35 11'), ink, e * 2.8); fill(x, E(16, 7, 6, 3.6), 'rgba(255,90,110,.5)');
    });
    const gang = sprite(-22, -24, 32, 24, k * 1.1, (x) => { const p = P('M-12 -12 C-4 -24 22 -22 26 -4 C28 12 16 20 2 18 L-12 12 Z'); vol(x, p, rad(x, 2, -8, 2, 32, '#ff9a8a', '#f0202e', '#8a0414'), { d: 7, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.95)' }); shape(x, P('M-19 -11 L-9 -13 L-8 13 L-19 11 Z'), '#fff', ink, e * 1.6); stroke(x, P('M4 6 C10 12 18 10 21 4'), 'rgba(90,0,10,.7)', e * 2.2); });
    const chan = sprite(-8, -4, 8, 24, k, (x) => { stroke(x, P('M0 0 Q-7 10 -2 20'), ink, e * 6); stroke(x, P('M0 0 Q-7 10 -2 20'), '#6af0e0', e * 3); });
    return (g, t) => {
      const q = Math.sin(t * 5), w = (i) => Math.sin(t * 5 - i * .55) * 3.4, u = (t * 1.5) % 1, d1 = u < .16 ? Math.sin(u / .16 * Math.PI) : 0, u2 = (t * 1.5 + .22) % 1, d2 = u2 < .16 ? Math.sin(u2 / .16 * Math.PI) : 0;
      g.save(); g.translate(2, 6); for (let i = 0; i < 5; i++) for (const z of [0, 1]) at(g, chan, -58 + i * 16 + z * 6, 18 + w(4 - i), Math.sin(t * 9 + i + z * 2) * .4); at(g, duoi, -78, 3 + w(6), q * .16);
      for (let i = 4; i >= 0; i--) at(g, D[i], 8 - i * 19, w(i), q * .03); const nam = (x0, y0, d, a) => { const x = x0 + 26 + d * 34, y = y0 - 8 + d * 2; arm(g, [[x0, y0], [x0 + 8 + d * 10, y0 + 12 - d * 10], [x - 8, y]], 9, ink, '#1ec08a'); at(g, gang, x, y, a - d * .1); if (d > .75) glow(g, '255,240,170', x + 34, y, 26, .9); };
      nam(38, 6, d2, -.2); g.save(); g.translate(28, -3); g.rotate(q * .04); put(g, dau); g.restore(); nam(24, 20, d1, -.12); g.restore();
    };
  });

  /* ---------- chim cánh cụt đội nón lá, quàng khăn rằn ---------- */
  BancaArt.add('cutcanh', (k) => {
    const e = 1.25 / k, ink = '#0c1424', DEN = ['#5a7098', '#24304e', '#0e1528'];
    const chan = sprite(-18, -6, 24, 16, k, (x) => shape(x, P('M-10 -4 C2 -6 12 0 20 8 C12 10 10 12 6 13 C0 11 -6 13 -12 12 C-16 6 -16 0 -10 -4 Z'), lin(x, 0, -4, 0, 13, '#ffc04a', '#f0801a'), '#7a3a04', e * 1.9));
    const minh = sprite(-56, -40, 60, 78, k, (x) => {
      const p = P('M-34 -34 C-54 -6 -54 44 -30 64 C-10 76 24 76 40 62 C58 40 54 -8 34 -34 Z'); vol(x, p, lin(x, -40, 0, 50, 0, ...DEN), { d: 13, edge: ink, ew: e * 2.4, rim: 'rgba(170,200,250,.85)', deco: () => fill(x, P('M-14 -40 C-32 0 -30 50 -8 70 L36 72 C60 40 52 -10 36 -40 Z'), lin(x, 0, -30, 0, 70, '#ffffff', '#dce8f8')) }); gloss(x, p, 14, 10, 16, 30, .4, .1);
    });
    const dau = sprite(-52, -72, 66, 42, k * 1.2, (x) => {
      const p = P('M-36 2 C-38 -28 -18 -42 4 -42 C28 -42 42 -24 40 0 C38 24 20 36 0 36 C-22 36 -36 24 -36 2 Z'); vol(x, p, lin(x, 0, -42, 0, 36, ...DEN), { d: 9, edge: ink, ew: e * 2.1, rim: 'rgba(170,200,250,.85)' }); const m = P('M4 -14 C-10 -28 -26 -10 -20 8 C-14 28 12 34 26 26 C42 14 42 -14 28 -22 C18 -26 10 -20 4 -14 Z'); fill(x, m, lin(x, 0, -20, 0, 30, '#ffffff', '#e4eefa'));
      for (const [a, b] of [[-6, -1], [22, -3]]) { fill(x, E(a, b, 7, 8.6), '#0c0a18'); fill(x, E(a + 2.2, b - 3.4, 2.8), '#fff'); fill(x, E(a - 2, b + 3, 1.4), '#fff'); } for (const [a, b] of [[-12, 13], [30, 10]]) fill(x, E(a, b, 6.4, 4), 'rgba(255,90,110,.5)');
      shape(x, P('M4 8 C10 0 24 2 34 10 C26 16 12 18 4 8 Z'), '#ffb02e', '#7a3a04', e * 1.7); shape(x, P('M8 13 C14 17 22 17 28 13.6 C24 23 13 23 8 13 Z'), '#e86a1a', '#7a3a04', e * 1.4);
      const n = P('M-50 -20 L2 -68 L56 -24 C38 -34 -30 -34 -50 -20 Z'); vol(x, n, lin(x, -40, -60, 50, -20, '#fffbe0', '#f0d48a', '#b88a3a'), { d: 7, edge: '#6a4a14', ew: e * 2, rim: 'rgba(255,255,255,.95)' }); for (const [a, b] of [[-32, -27], [-12, -31], [12, -31], [34, -28]]) stroke(x, P(`M2 -66 L${a} ${b}`), 'rgba(140,100,30,.5)', e * 1.5); stroke(x, P('M-39 -30 Q2 -46 45 -33'), 'rgba(140,100,30,.55)', e * 1.6);
    });
    const khan = sprite(-46, -14, 46, 46, k * 1.2, (x) => { const p = P('M-38 -8 C-14 4 14 4 38 -8 L40 6 C16 18 -14 18 -40 6 Z'), d = P('M-24 8 L-6 12 L-10 42 L-30 38 Z'); for (const z of [d, p]) { vol(x, z, lin(x, 0, -8, 0, 42, '#ffffff', '#e8eef8'), { d: 4, edge: ink, ew: e * 1.8 }); x.save(); x.clip(z); for (let i = -9; i < 10; i++) { stroke(x, P(`M${i * 9} -20 V50`), 'rgba(20,24,40,.8)', 3.4); stroke(x, P(`M-50 ${i * 9} H50`), 'rgba(20,24,40,.6)', 2.8); } x.restore(); stroke(x, z, ink, e * 1.8); } });
    const canh = sprite(-26, -8, 16, 58, k, (x) => { const p = P('M8 -4 C14 16 4 44 -14 54 C-26 44 -20 12 -6 -4 Z'); vol(x, p, lin(x, 8, 0, -20, 40, ...DEN), { d: 6, edge: ink, ew: e * 2.1, rim: 'rgba(170,200,250,.8)' }); });
    return (g, t) => { const q = Math.sin(t * 5), w = Math.sin(t * 5 - .8); g.save(); g.translate(0, 8 + Math.abs(q) * -4); at(g, canh, 42, -18, -.75 - q * .4, -1, 1); at(g, chan, -16, 72, q * .3); at(g, chan, 18, 72, -q * .3); g.save(); g.rotate(q * .04); put(g, minh); at(g, khan, 2, -30, 0); g.translate(2, -52); g.rotate(w * .06); put(g, dau); g.restore(); at(g, canh, -36, -18, .55 + q * .45, 1.08); g.restore(); };
  });

  /* ---------- cá nhà táng ---------- */
  BancaArt.add('nhatang', (k) => {
    const e = 1.25 / k, ink = '#181c2e', DA = ['#a8b8d8', '#66789e', '#38445f'];
    const duoi = sprite(-62, -46, 16, 46, k, (x) => { const p = P('M12 -7 C-6 -9 -20 -20 -30 -42 C-46 -42 -56 -28 -54 -20 C-44 -15 -36 -7 -34 0 C-36 7 -44 15 -54 20 C-56 28 -46 42 -30 42 C-20 20 -6 9 12 7 Z'); vol(x, p, lin(x, 0, -42, 0, 42, ...DA), { d: 7, edge: ink, ew: e * 2.2, rim: 'rgba(220,235,255,.8)' }); });
    const minh = sprite(-94, -56, 108, 56, k, (x) => {
      const p = P('M-90 0 C-66 -16 -40 -40 0 -48 C40 -54 84 -52 100 -36 C108 -18 106 6 98 20 C86 26 60 26 46 30 C14 40 -40 34 -90 8 Z'); vol(x, p, lin(x, 0, -50, 0, 38, ...DA), { d: 15, edge: ink, ew: e * 2.5, rim: 'rgba(230,240,255,.95)', deco: () => { for (let i = 0; i < 7; i++) stroke(x, P(`M${-60 + i * 11} ${-6 + i} q14 7 26 1`), 'rgba(24,30,50,.28)', e * 2.6); for (const [a, b, c, d] of [[70, -34, 88, -22], [76, -38, 92, -30], [54, -26, 62, -14]]) stroke(x, P(`M${a} ${b} L${c} ${d}`), 'rgba(235,242,255,.6)', e * 2); } });
      const ham = P('M96 20 C80 24 58 27 44 30 C50 40 70 42 92 34 C99 30 100 24 96 20 Z'); vol(x, ham, lin(x, 0, 20, 0, 42, '#dfe8f6', '#93a4c4'), { d: 6, edge: ink, ew: e * 2 }); for (let i = 0; i < 6; i++) shape(x, P(`M${54 + i * 7.4} ${29.4 - i * 1.2} l5 -.8 l-2.2 7 Z`), '#fff', ink, e * .9); eye(x, 40, 12, 8, '#2a5ad0', '#a8d8ff'); stroke(x, P('M28 2 Q40 -3 51 4'), ink, e * 3); fill(x, E(30, 22, 7, 4), 'rgba(255,120,140,.45)'); gloss(x, p, 40, -40, 44, 6, .55, -.05); shape(x, E(86, -45, 7, 3), '#1a2036', ink, e);
    });
    const vay = sprite(-34, -8, 18, 40, k, (x) => { const p = P('M14 -2 C14 16 0 34 -20 36 C-32 32 -28 12 -8 -4 Z'); vol(x, p, lin(x, 0, 0, -10, 36, ...DA), { d: 6, edge: ink, ew: e * 2.1, rim: 'rgba(220,235,255,.8)' }); });
    return (g, t) => {
      const q = Math.sin(t * 2.4), w = Math.sin(t * 2.4 - 1); g.save(); g.translate(0, 8); at(g, vay, 26, 28, -.4 + w * .12, .85); at(g, duoi, -82, 4, w * .13, 1 - Math.abs(w) * .14, 1); g.save(); g.rotate(q * .02); put(g, minh);
      const u = (t * .45) % 1; if (u < .7) { const z = u / .7; g.globalAlpha = Math.sin(z * Math.PI) * .9; g.strokeStyle = '#dff6ff'; g.lineWidth = 6; g.lineCap = 'round'; for (const m of [-1, 0, 1]) { g.beginPath(); g.moveTo(86, -48); g.quadraticCurveTo(86 + m * 6, -48 - 30 * z, 86 + m * 24 * z, -48 - (34 - Math.abs(m) * 12) * z); g.stroke(); } g.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(86 + (i - 2) * 11 * z, -54 - 32 * z + Math.abs(i - 2) * 7 + z * z * 12, 3.4, 0, TAU); g.fill(); } g.globalAlpha = 1; }
      g.restore(); at(g, vay, 4, 30, w * .2); g.restore();
    };
  });

  /* ---------- Thạch Sanh ngồi trên niêu cơm thần, gảy đàn ---------- */
  BancaArt.add('thachsanh', (k) => {
    const e = 1.25 / k, ink = '#2a1208', skin = ['#ffe6c8', '#f5b98a', '#d07a4a'];
    const nieu = sprite(-88, -40, 88, 76, k, (x) => {
      const com = P('M-66 -14 C-66 -28 -52 -34 -42 -30 C-34 -42 -16 -42 -8 -34 C2 -44 22 -42 28 -32 C40 -38 58 -32 58 -22 C68 -20 68 -10 62 -8 L-62 -8 Z'); vol(x, com, lin(x, 0, -40, 0, -8, '#ffffff', '#f0ead8'), { d: 6, edge: '#a89870', ew: e * 1.8 }); for (let i = 0; i < 30; i++) { x.save(); x.translate(-56 + (i * 37) % 114, -13 - (i * 11) % 18); x.rotate(i * 1.3); fill(x, E(0, 0, 4, 1.9), i % 2 ? '#ffffff' : 'rgba(196,184,150,.8)'); x.restore(); }
      const p = P('M-70 -10 C-90 14 -78 58 -40 70 C-16 76 16 76 40 70 C78 58 90 14 70 -10 Z'); vol(x, p, lin(x, -80, 0, 80, 0, '#c8683a', '#9a4420', '#5a200a'), { d: 16, edge: ink, ew: e * 2.5, rim: 'rgba(255,215,170,.85)', deco: () => { fill(x, P('M-90 44 C-40 74 40 74 90 44 L90 90 L-90 90 Z'), 'rgba(24,10,6,.42)'); for (let i = -4; i < 5; i++) { stroke(x, P(`M${i * 18 - 7} 16 l7 -8 l7 8 l-7 8 Z`), 'rgba(255,210,140,.75)', e * 2); } stroke(x, P('M-84 2 C-30 10 30 10 84 2 M-84 30 C-30 38 30 38 84 30'), 'rgba(255,210,140,.6)', e * 2); } });
      const v = P('M-76 -14 C-30 -4 30 -4 76 -14 C80 -8 80 -2 74 2 C30 10 -30 10 -74 2 C-80 -2 -80 -8 -76 -14 Z'); vol(x, v, lin(x, 0, -14, 0, 8, '#e88a54', '#a84a22'), { d: 5, edge: ink, ew: e * 2 }); gloss(x, p, -46, 26, 9, 22, .5, .2);
    });
    const chan = sprite(-52, -16, 52, 24, k, (x) => { const p = P('M-24 -12 C-44 -8 -52 6 -42 14 C-20 22 20 22 42 14 C52 6 44 -8 24 -12 Z'); vol(x, p, lin(x, 0, -12, 0, 20, '#8a5a34', '#5a3418', '#34180a'), { d: 7, edge: ink, ew: e * 2 }); for (const m of [-1, 1]) shape(x, P(`M${m * 6} 8 C${m * 14} 4 ${m * 26} 6 ${m * 28} 13 C${m * 24} 20 ${m * 10} 20 ${m * 4} 16 Z`), skin[1], ink, e * 1.7); });
    const than = sprite(-36, -38, 36, 22, k, (x) => {
      const p = P('M-28 -26 C-12 -34 12 -34 28 -26 C32 -8 24 4 24 16 C10 20 -10 20 -24 16 C-24 4 -32 -8 -28 -26 Z'); vol(x, p, lin(x, 0, -32, 0, 18, ...skin), { d: 9, edge: ink, ew: e * 1.9 }); stroke(x, P('M-14 -10 Q-6 -5 0 -9 Q6 -5 14 -10 M0 -9 V8 M-8 2 h4 M4 2 h4'), 'rgba(170,80,40,.6)', e * 2); shape(x, P('M-29 -26 C-14 -30 -8 -16 24 14 L16 19 C-8 4 -24 -8 -30 -16 Z'), lin(x, 0, -28, 0, 18, '#d8a05a', '#8a5a24'), ink, e * 1.5); for (let i = 0; i < 5; i++) stroke(x, P(`M${-22 + i * 9} ${-22 + i * 8.4} l-4 6`), 'rgba(70,36,8,.7)', e * 1.6); shape(x, P('M-26 10 C-10 15 10 15 26 10 L26 18 C10 22 -10 22 -26 18 Z'), '#c1272d', ink, e * 1.4);
    });
    const dau = sprite(-50, -72, 50, 44, k * 1.4, (x) => {
      const toc = P('M-38 4 C-48 -34 -26 -52 0 -52 C26 -52 48 -34 38 4 C42 16 40 26 34 32 L-34 32 C-40 26 -42 16 -38 4 Z'); vol(x, toc, lin(x, 0, -52, 0, 30, '#4a3426', '#140a06'), { d: 7, edge: ink, ew: e * 1.6 }); shape(x, P('M-13 -48 C-18 -72 18 -72 13 -48 Z'), '#1c0e08', ink, e * 1.6); stroke(x, P('M-13 -50 Q0 -45 13 -50'), '#e8283a', e * 5); for (const m of [-1, 1]) shape(x, E(m * 34, 4, 6.4, 8.6), skin[1], ink, e * 1.3);
      const f = P('M-32 -8 C-34 -32 34 -32 32 -8 C34 14 20 33 0 35 C-20 33 -34 14 -32 -8 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...skin), { d: 6, shade: 'rgba(200,90,50,.2)', edge: ink, ew: e * 1.5 }); eyes(x, e, 13.5, 1, 8.4, 9.2, ['#2a1206', '#6a3a1a', '#c08a4a'], '#0c0402'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 5} -12 Q${m * 15} -20 ${m * 27} -14`), '#1a0c06', e * 4.8); fill(x, E(m * 23, 13, 6.4, 4), 'rgba(255,90,70,.4)'); }
      stroke(x, P('M-3 11 q3 2.6 6 0'), 'rgba(170,80,40,.8)', e * 1.6); const mm = P('M-11 18 Q0 21 11 18 Q8 28 0 28 Q-8 28 -11 18 Z'); shape(x, mm, '#8a1420', ink, e * 1.2); x.save(); x.clip(mm); fill(x, P('M-13 15 H13 V21 H-13 Z'), '#fff'); x.restore(); shape(x, P('M-37 -8 C-34 -26 -18 -34 0 -34 C18 -34 34 -26 37 -8 C26 -20 14 -24 4 -24 L-2 -17 L-8 -24 C-18 -23 -28 -18 -37 -8 Z'), '#1c0e08', ink, e);
      stroke(x, P('M-36 -17 C-18 -30 18 -30 36 -17'), '#e8283a', e * 4.6);
    });
    const dan = sprite(-34, -34, 98, 34, k * 1.2, (x) => { // đàn nguyệt thần: mặt tròn, cần dài
      shape(x, P('M20 -4.6 L88 -4 L94 -7 L95 7 L88 4 L20 4.6 Z'), lin(x, 0, -5, 0, 5, '#a8602a', '#5a2a0c'), ink, e * 1.8); for (let i = 0; i < 6; i++) shape(x, P(`M${34 + i * 8} -6 h3 v12 h-3 Z`), '#fff0b0', ink, e * .9); for (const s of [-1, 1]) for (const a of [80, 89]) shape(x, P(`M${a} ${s * 5} h3 v${s * 8} h-3 Z`), '#ffd23f', ink, e);
      const m = E(0, 0, 29); vol(x, m, rad(x, -6, -8, 2, 36, '#fff2c0', '#f0b85a', '#b8702a'), { d: 7, edge: ink, ew: e * 2.2, rim: 'rgba(255,255,255,.95)' }); stroke(x, E(0, 0, 21), 'rgba(160,70,20,.7)', e * 2); shape(x, P('M-16 -9 h5 v18 h-5 Z'), '#7a3a14', ink, e); for (const y of [-2.6, 2.6]) stroke(x, P(`M-13 ${y} L90 ${y * .7}`), '#ffffff', e * 1.2);
    });
    const not = (g, x, y, z, c) => { g.save(); g.translate(x, y); g.scale(z, z); g.fillStyle = c; g.strokeStyle = 'rgba(90,40,0,.8)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(0, 0, 7, 5.4, -.4, 0, TAU); g.fill(); g.stroke(); g.fillRect(4.6, -25, 3, 25); g.beginPath(); g.moveTo(5, -26); g.quadraticCurveTo(18, -22, 15, -9); g.quadraticCurveTo(14, -17, 5, -17); g.fill(); g.restore(); };
    return (g, t) => {
      const q = Math.sin(t * 2.2), b = Math.sin(t * 4.4); g.save(); g.translate(0, 28 + q * 4); glow(g, '255,215,120', 0, -30, 185, .5); g.save(); g.rotate(q * .025); put(g, nieu);
      for (let i = 0; i < 3; i++) { const u = (t * .3 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI) * .45; g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); const x = -58 + i * 58; g.moveTo(x, -30 - u * 34); g.quadraticCurveTo(x + 11, -42 - u * 34, x, -54 - u * 34); g.stroke(); } g.globalAlpha = 1;
      at(g, chan, 0, -36); g.save(); g.translate(0, -52); g.rotate(q * .03); put(g, than); arm(g, [[-25, -20], [-40, -2], [-18, 8]], 13, ink, skin[1]); g.save(); g.translate(0, -47); g.rotate(b * .05); put(g, dau); g.restore(); g.save(); g.translate(-8, 10); g.rotate(-.34); put(g, dan); g.restore(); arm(g, [[25, -20], [48, 4], [50, -8]], 13, ink, skin[1]); tay(g, 50, -10, 7.6, skin[1], ink); tay(g, -16 + b * 4, 9 + b * 5, 7.8, skin[1], ink); g.restore(); g.restore();
      const M = ['#ffe27a', '#8affd0', '#ff9ac0', '#a0d8ff']; for (let i = 0; i < 4; i++) { const u = (t * .32 + i / 4) % 1; g.globalAlpha = Math.sin(u * Math.PI); not(g, 58 + u * 62 + Math.sin(u * 9 + i) * 8, -62 - u * 52 + i * 8, .8 + u * .4, M[i]); } g.globalAlpha = 1; sparkle(g, t, 7, 116, 100, 12, '#fff2b0', 0, -26); g.restore();
    };
  });

  /* ---------- Thiên Lôi cưỡi mây sấm, vung rìu đá ---------- */
  BancaArt.add('thienloi', (k) => {
    const e = 1.25 / k, ink = '#0e0c2a', skin = ['#a8c8ff', '#6a8af0', '#3a48b0'];
    const may = sprite(-122, -44, 122, 62, k, (x) => {
      const p = P('M-96 40 C-122 34 -120 4 -92 4 C-92 -22 -58 -32 -42 -14 C-30 -40 14 -40 24 -16 C44 -34 80 -22 78 2 C112 0 120 36 92 42 C80 58 50 58 40 48 C24 62 -14 62 -28 48 C-46 60 -84 58 -96 40 Z'); vol(x, p, lin(x, 0, -34, 0, 56, '#d8dcff', '#7a7ac0', '#34306a'), { d: 16, edge: ink, ew: e * 2.5, rim: 'rgba(255,255,255,.95)' });
      for (const d of ['M-84 24 C-84 8 -62 8 -60 22 C-60 32 -74 32 -73 22', 'M-14 14 C-14 -6 16 -6 18 12 C18 26 0 26 1 13', 'M58 28 C58 12 80 12 82 26 C82 36 68 36 69 27']) stroke(x, P(d), 'rgba(30,26,90,.6)', e * 3.4);
    });
    const quan = sprite(-46, -20, 46, 30, k, (x) => { const p = P('M-26 -14 C-44 -6 -46 14 -34 22 C-14 28 14 28 34 22 C46 14 44 -6 26 -14 Z'); vol(x, p, lin(x, 0, -14, 0, 26, '#ffcf5a', '#e08a1a', '#8a4a08'), { d: 7, edge: ink, ew: e * 2 }); for (const [a, b] of [[-26, 6], [-10, 14], [8, 6], [24, 14], [0, -4]]) { fill(x, E(a, b, 5, 3.4, .5), '#4a2408'); } });
    const than = sprite(-44, -42, 44, 24, k, (x) => {
      const p = P('M-34 -28 C-14 -40 14 -40 34 -28 C38 -8 28 4 27 18 C10 23 -10 23 -27 18 C-28 4 -38 -8 -34 -28 Z'); vol(x, p, lin(x, 0, -36, 0, 20, ...skin), { d: 10, edge: ink, ew: e * 2, rim: 'rgba(230,240,255,.9)' }); stroke(x, P('M-20 -12 Q-9 -4 0 -10 Q9 -4 20 -12 M0 -10 V10 M-10 1 Q-5 4 -1 1 M10 1 Q5 4 1 1'), 'rgba(20,24,100,.55)', e * 2.4);
      for (const [a, b] of [[-28, -20], [-15, -14], [0, -11], [15, -14], [28, -20]]) shape(x, E(a, b, 6.4), rad(x, a - 2, b - 2, 0, 8, '#ffffff', '#ff8a5a', '#b82a10'), ink, e * 1.4); shape(x, P('M-29 11 C-10 17 10 17 29 11 L28 20 C10 25 -10 25 -28 20 Z'), '#c1272d', ink, e * 1.5); shape(x, E(0, 17, 8, 6.4), '#ffd23f', ink, e * 1.5);
    });
    const dau = sprite(-62, -76, 62, 56, k * 1.4, (x) => {
      const toc = P('M-36 10 L-56 6 L-42 -8 L-58 -24 L-38 -26 L-42 -48 L-22 -42 L-14 -66 L2 -46 L20 -66 L24 -42 L44 -46 L38 -26 L58 -22 L42 -8 L56 8 L36 10 Z'); vol(x, toc, lin(x, 0, -66, 0, 10, '#fff08a', '#ff9a1e', '#e03a0e'), { d: 8, edge: ink, ew: e * 1.8 }); for (const m of [-1, 1]) { shape(x, P(`M${m * 34} -6 L${m * 50} -14 L${m * 40} 12 Z`), skin[1], ink, e * 1.5); stroke(x, E(m * 42, 12, 4.6), '#ffd23f', e * 2.8); }
      const f = P('M-35 -8 C-37 -34 37 -34 35 -8 C37 18 22 37 0 39 C-22 37 -37 18 -35 -8 Z'); vol(x, f, rad(x, 0, -6, 4, 50, ...skin), { d: 8, edge: ink, ew: e * 1.7, rim: 'rgba(230,240,255,.85)' });
      for (const m of [-1, 1]) { shape(x, E(m * 14.5, -1, 10, 9), '#fffbe0', ink, e * 1.8); fill(x, E(m * 13.5, 0, 5.4, 5.8), '#e0301a'); fill(x, E(m * 13.5, 0, 2.6, 3.2), '#1a0404'); fill(x, E(m * 13.5 + 2, -3, 1.8), '#fff'); shape(x, P(`M${m * 3} -7 L${m * 26} -20 L${m * 31} -13 L${m * 8} -5 Z`), '#ff7a1e', ink, e * 1.3); } shape(x, E(0, 11, 7, 5), skin[1], ink, e * 1.4);
      const mm = P('M-19 18 Q0 23 19 18 Q15 35 0 35 Q-15 35 -19 18 Z'); shape(x, mm, '#5a0a1a', ink, e * 1.5); x.save(); x.clip(mm); fill(x, P('M-20 15 H20 V23 H-20 Z'), '#fff'); fill(x, E(0, 35, 10, 5), '#ff6a7a'); x.restore(); for (const m of [-1, 1]) shape(x, P(`M${m * 13} 30 L${m * 10} 19 L${m * 17} 21 Z`), '#fff', ink, e); shape(x, P('M-13 37 L-8 50 L-3 41 L0 54 L3 41 L8 50 L13 37 C6 41 -6 41 -13 37 Z'), '#ff7a1e', ink, e * 1.4);
      shape(x, P('M-6 -26 L5 -26 L1 -18 L7 -18 L-3 -6 L0 -15 L-6 -15 Z'), '#ffe93a', ink, e * 1.2); // dấu sét giữa trán
    });
    const riu = sprite(-40, -84, 44, 34, k * 1.1, (x) => { shape(x, P('M-5 32 L-4 -62 L4 -62 L5 32 Z'), lin(x, -5, 0, 5, 0, '#a86a34', '#5a2e10'), ink, e * 1.9); for (const y of [6, 14, 22]) stroke(x, P(`M-5 ${y} L5 ${y - 4}`), '#ffd23f', e * 2.4); const p = P('M-10 -66 C-32 -78 -38 -46 -30 -28 C-22 -38 -12 -42 0 -42 C14 -42 28 -36 36 -22 C44 -48 34 -80 10 -66 C4 -62 -4 -62 -10 -66 Z'); vol(x, p, lin(x, 0, -74, 0, -26, '#f4f6ff', '#9aa4c4', '#4a5478'), { d: 8, edge: ink, ew: e * 2.1, rim: 'rgba(255,255,255,.95)' }); for (const y of [-58, -48]) stroke(x, P(`M-8 ${y} L8 ${y + 4} M8 ${y} L-8 ${y + 4}`), '#c1272d', e * 3); });
    const trong = sprite(-22, -22, 22, 22, k, (x) => { vol(x, E(0, 0, 19), rad(x, -5, -6, 1, 24, '#fffbe8', '#f0d8a0', '#b88a4a'), { d: 5, edge: '#7a1010', ew: e * 4.4 }); for (let i = 0; i < 10; i++) fill(x, E(Math.cos(i * TAU / 10) * 16.4, Math.sin(i * TAU / 10) * 16.4, 1.6), '#ffd23f'); for (let i = 0; i < 3; i++) { x.save(); x.rotate(i * TAU / 3); fill(x, P('M0 0 C2 -10 11 -9 10 -1 C8 -4 4 -3 0 0 Z'), '#c1272d'); x.restore(); } });
    const set = (g, x, y, l, n, a) => { g.save(); g.translate(x, y); g.globalAlpha = a; for (const [c, w] of [['rgba(120,170,255,.8)', 11], ['#fff9b0', 5]]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, 0); for (let i = 1; i < 6; i++) g.lineTo(Math.sin(n * 7.3 + i * 2.6) * 15, l * i / 5); g.stroke(); } g.restore(); };
    return (g, t) => {
      const q = Math.sin(t * 1.9), u = (t * .8) % 1, v = u < .3 ? Math.sin(u / .3 * Math.PI * .5) : u < .42 ? 1 - (u - .3) / .12 * 1.6 : -.6 + (u - .42) / .58 * .6, lan = Math.floor(t * .8), sang = u > .38 && u < .62 ? 1 - (u - .38) / .24 : 0;
      g.save(); g.translate(0, 26 + q * 5); glow(g, sang > .3 ? '255,250,190' : '130,140,255', 0, -20, 195, .5 + sang * .3); for (let i = 0; i < 6; i++) { const a = -2.75 + i * .47; at(g, trong, Math.cos(a) * 82, -58 + Math.sin(a) * 78, t * .8, .82 + (Math.floor(t * 5) % 6 === i ? .16 : 0)); } // vòng trống sấm sau lưng
      g.strokeStyle = 'rgba(255,210,63,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(0, -58, 80, -2.75, .0); g.stroke(); if (sang) for (const [x, z] of [[-56, 1], [6, 2], [62, 3]]) set(g, x, 60, 52, lan * 3 + z, sang);
      ribbon(g, [-26, -70], [-62, -86 + q * 8], [-84, -52 - q * 8], [-120, -66 + Math.sin(t * 4) * 10], (w) => 8 + w * 7, '#ff5a3a', '#8a0c1c'); g.save(); g.scale(1 + q * .012, 1); at(g, may, 0, 30); g.restore(); at(g, quan, 0, -14); g.save(); g.translate(0, -38); g.rotate(q * .025); put(g, than);
      arm(g, [[-31, -22], [-52, -8], [-34, 8]], 16, ink, skin[1]); tay(g, -32, 9, 10, skin[1], ink); g.save(); g.translate(0, -52); g.rotate(-v * .06); put(g, dau); g.restore(); const hx = 54 - v * 4, hy = -36 - v * 20; g.save(); g.translate(hx, hy); g.rotate(.5 - v * .55); put(g, riu); g.restore(); arm(g, [[31, -22], [54, -12], [hx, hy + 2]], 16, ink, skin[1]); tay(g, hx, hy, 10.4, skin[1], ink); if (sang) glow(g, '255,255,200', hx + 24, hy - 50, 46, sang); g.restore(); sparkle(g, t, 7, 122, 104, 12, '#fff8a0', 0, -30); g.restore();
    };
  });
})();
