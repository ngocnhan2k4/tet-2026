'use strict';
/* BẮN CÁ, PHẦN CHÍN (v7.90): tàu ma, cô Tấm cưỡi cá bống, cá mập đầu búa, cá voi sát thủ, hải cẩu tung bóng. Tranh vẽ mới, dùng chung bộ cọ của BancaArt. */
(() => {
  const { P, E, sprite, put, at, lin, rad, fill, stroke, shape, gloss, vol, fin, scales, eye, eyes, arm, ribbon, glow, sparkle, TAU } = BancaArt.kit;

  /* ---------- cá mập đầu búa ---------- */
  BancaArt.add('bua', (k) => {
    const e = 1.25 / k, ink = '#14202e', DA = ['#5f86a4', [.45, '#86adc6'], [.62, '#dfeaf2'], '#ffffff'];
    const duoi = sprite(-66, -62, 16, 50, k, (x) => { const p = P('M12 -9 C-8 -14 -26 -34 -46 -58 C-54 -58 -52 -44 -40 -20 C-36 -8 -36 2 -40 14 C-46 32 -46 42 -38 42 C-24 26 -8 14 12 10 Z'); vol(x, p, lin(x, 0, -58, 0, 42, '#4a6f8c', '#8fb4cc'), { d: 7, edge: ink, ew: e * 2.2 }); });
    const minh = sprite(-92, -70, 74, 58, k, (x) => {
      const v = P('M-22 -28 C-20 -50 -8 -66 6 -68 C6 -50 10 -38 22 -28 Z'); vol(x, v, lin(x, 0, -66, 0, -28, '#3f627e', '#6f98b4'), { d: 6, edge: ink, ew: e * 2 });
      const p = P('M-90 0 C-66 -20 -30 -34 16 -32 C44 -31 62 -22 70 -14 L70 18 C52 32 10 36 -24 26 C-52 20 -74 12 -90 6 Z'); vol(x, p, lin(x, 0, -34, 0, 34, ...DA), { d: 13, edge: ink, ew: e * 2.3, rim: 'rgba(255,255,255,.9)' });
      for (let i = 0; i < 4; i++) stroke(x, P(`M${24 + i * 7} -12 Q${20 + i * 7} 0 ${25 + i * 7} 11`), 'rgba(20,40,60,.75)', e * 2.4); for (const [a, b, r] of [[-40, -12, 5], [-22, -20, 4], [-58, -5, 3.4], [2, -21, 4.6]]) fill(x, E(a, b, r * 1.4, r), 'rgba(40,70,95,.35)'); gloss(x, p, -4, -22, 44, 7, .55);
    });
    const dau = sprite(-26, -66, 50, 66, k, (x) => {
      const p = P('M-20 -16 C-8 -18 -8 -38 2 -58 C8 -66 30 -64 36 -54 C32 -36 36 -14 40 0 C36 14 32 36 36 54 C30 64 8 66 2 58 C-8 38 -8 18 -20 17 Z'); vol(x, p, lin(x, -10, 0, 40, 0, '#6d95b2', '#9cc0d6', '#cfe2ee'), { d: 10, edge: ink, ew: e * 2.3, rim: 'rgba(255,255,255,.95)' });
      for (const s of [-1, 1]) { eye(x, 21, s * 49, 9.5, '#e02a2a', '#ffb090'); stroke(x, P(`M8 ${s * 40} Q20 ${s * 34} 33 ${s * 40}`), ink, e * 3.4); } for (const s of [-1, 1]) fill(x, E(34, s * 17, 2.2, 3.2), ink);
      const m = P('M-6 -13 C6 -17 18 -11 21 0 C18 12 6 17 -6 14 C1 6 1 -6 -6 -13 Z'); fill(x, m, '#6a0f1c'); x.save(); x.clip(m); for (let i = 0; i < 6; i++) { const a = -1.15 + i * .46; shape(x, P(`M${Math.cos(a) * 19 + 1} ${Math.sin(a) * 15 - 3.4} L${Math.cos(a) * 9} ${Math.sin(a) * 8} L${Math.cos(a) * 19 + 1} ${Math.sin(a) * 15 + 3.4} Z`), '#fff', '#b0c0cc', e * .6); } x.restore(); stroke(x, m, ink, e * 2);
    });
    const nguc = sprite(-38, -8, 16, 50, k, (x) => { const p = P('M12 -4 C8 16 -8 38 -32 46 C-34 30 -24 8 -8 -4 Z'); vol(x, p, lin(x, 0, -4, -20, 44, '#5f86a4', '#3f627e'), { d: 6, edge: ink, ew: e * 2 }); });
    return (g, t) => { const q = Math.sin(t * 4), w = Math.sin(t * 4 - 1); g.save(); at(g, nguc, 16, 20, -.25 + w * .1, .9); at(g, duoi, -78, 2, w * .22, 1.05, 1.05); g.save(); g.rotate(q * .025); put(g, minh); g.restore(); at(g, nguc, 4, 20, .1 + w * .16, 1.08); at(g, dau, 68, 0, q * .07); g.restore(); };
  });

  /* ---------- cá voi sát thủ ---------- */
  BancaArt.add('sathu', (k) => {
    const e = 1.25 / k, ink = '#060a14', DEN = ['#46587a', '#1c2740', '#0a1020'];
    const duoi = sprite(-60, -44, 16, 44, k, (x) => { const p = P('M12 -8 C-6 -10 -18 -20 -30 -40 C-44 -42 -54 -30 -52 -22 C-44 -16 -34 -8 -32 0 C-34 8 -44 16 -52 22 C-54 30 -44 42 -30 40 C-18 20 -6 10 12 8 Z'); vol(x, p, lin(x, 0, -40, 0, 40, ...DEN), { d: 7, edge: ink, ew: e * 2.2, rim: 'rgba(150,190,240,.7)' }); });
    const lung = sprite(-34, -66, 26, 8, k, (x) => { const p = P('M-20 6 C-18 -26 -26 -50 -30 -62 C-8 -56 12 -28 20 6 Z'); vol(x, p, lin(x, 0, -60, 0, 6, ...DEN), { d: 6, edge: ink, ew: e * 2.1, rim: 'rgba(150,190,240,.8)' }); });
    const minh = sprite(-88, -54, 100, 54, k, (x) => {
      const p = P('M-86 0 C-64 -26 -24 -48 24 -48 C68 -48 94 -24 96 2 C96 22 70 42 28 46 C-22 50 -62 24 -86 6 Z');
      vol(x, p, lin(x, 0, -48, 0, 46, ...DEN), { d: 14, edge: ink, ew: e * 2.4, rim: 'rgba(170,205,250,.85)', shade: 'rgba(30,60,120,.35)', deco: () => {
        fill(x, P('M100 14 C70 12 58 24 34 22 C6 20 -8 30 -34 22 C-54 16 -64 14 -74 8 C-52 40 -10 60 34 56 C70 52 96 34 100 14 Z'), lin(x, 0, 10, 0, 50, '#ffffff', '#cfe0f0')); fill(x, P('M-30 22 C-30 6 -46 -4 -56 -6 C-52 8 -44 20 -30 24 Z'), '#f4faff'); fill(x, E(44, -20, 17, 8.4, -.24), '#ffffff'); fill(x, P('M-34 -34 C-18 -24 -2 -28 6 -38 C-2 -20 -24 -18 -34 -34 Z'), 'rgba(170,190,220,.6)');
      } });
      eye(x, 62, -8, 7.6, '#2a6ae0', '#a0d8ff'); gloss(x, p, 20, -36, 40, 7, .55, -.05); stroke(x, P('M95 8 C80 18 66 18 56 10'), ink, e * 2.6); for (let i = 0; i < 4; i++) shape(x, P(`M${66 + i * 7} ${15.6 - Math.abs(i - 1) * 1.4} l5 0 l-2.5 6 Z`), '#fff', ink, e * .8); fill(x, E(51, 6, 6, 3.6), 'rgba(255,120,130,.5)');
    });
    const nguc = sprite(-36, -8, 18, 48, k, (x) => { const p = P('M14 -2 C16 18 2 40 -20 44 C-34 40 -32 16 -8 -4 Z'); vol(x, p, lin(x, 0, 0, -10, 44, ...DEN), { d: 6, edge: ink, ew: e * 2.1, rim: 'rgba(150,190,240,.7)' }); });
    return (g, t) => { const q = Math.sin(t * 3), w = Math.sin(t * 3 - 1); g.save(); at(g, nguc, 34, 28, -.3 + w * .12, .85); at(g, duoi, -78, 3, w * .1, 1 - Math.abs(w) * .16, 1); at(g, lung, -6, -42, q * .03); g.save(); g.rotate(q * .025); put(g, minh); g.restore(); at(g, nguc, 14, 30, .05 + w * .2); const u = (t * .5) % 1; if (u < .5) { g.globalAlpha = .7 * (1 - u * 2); g.fillStyle = '#e8f8ff'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.arc(30 + i * (4 + u * 20), -54 - u * 60 + Math.abs(i) * 7, 4.4 - Math.abs(i) * .6, 0, TAU); g.fill(); } g.globalAlpha = 1; } g.restore(); };
  });

  /* ---------- hải cẩu tung bóng ---------- */
  BancaArt.add('haicau', (k) => {
    const e = 1.25 / k, ink = '#1c2434', DA = ['#dfe8f4', '#9fb2cc', '#5a6e90'];
    const duoi = sprite(-46, -26, 14, 26, k, (x) => { for (const s of [-1, 1]) { const p = P(`M10 0 C-6 ${s * 2} -26 ${s * 8} -40 ${s * 22} C-28 ${s * 28} -4 ${s * 16} 10 ${s * 6} Z`); vol(x, p, lin(x, 10, 0, -40, 0, '#8ea2c0', '#5a6e90'), { d: 5, edge: ink, ew: e * 2 }); } });
    const minh = sprite(-72, -46, 66, 60, k, (x) => {
      const p = P('M-68 34 C-52 8 -28 -8 0 -16 C14 -22 22 -34 28 -42 C44 -44 60 -30 60 -10 C60 22 36 50 0 54 C-32 58 -58 50 -68 42 Z'); vol(x, p, lin(x, 0, -40, 10, 56, ...DA), { d: 14, edge: ink, ew: e * 2.4, rim: 'rgba(255,255,255,.95)' }); x.save(); x.clip(p); fill(x, E(34, 28, 32, 40, .5), 'rgba(255,255,255,.62)'); for (const [a, b, r] of [[-34, 18, 6], [-18, 6, 5], [-46, 32, 4.4], [-10, 22, 4], [2, -4, 4.4]]) fill(x, E(a, b, r * 1.3, r), 'rgba(70,90,125,.4)'); x.restore();
    });
    const dau = sprite(-40, -44, 48, 40, k * 1.2, (x) => {
      const p = P('M-34 4 C-36 -26 -14 -40 8 -38 C28 -36 40 -22 40 -8 C46 0 40 14 26 16 C16 32 -28 34 -34 4 Z'); vol(x, p, rad(x, 0, -14, 4, 50, '#f4f8ff', '#b4c4da', '#6a7ea0'), { d: 9, edge: ink, ew: e * 2.1, rim: 'rgba(255,255,255,.95)' });
      for (const [a, b] of [[8, -12], [30, -14]]) { fill(x, E(a, b, 6.6, 8), '#0c0a14'); fill(x, E(a + 2, b - 3, 2.6), '#fff'); fill(x, E(a - 2, b + 3, 1.3), '#fff'); } for (const [a, b] of [[19, 4], [33, 3]]) shape(x, E(a, b, 9, 7), '#ffffff', ink, e * 1.3); shape(x, E(28, -4, 6, 4.4), '#1c1420', ink, e); fill(x, E(26.6, -5.4, 1.8, 1.1), 'rgba(255,255,255,.85)'); for (const [a, b, c, d] of [[14, 4, -8, 0], [14, 7, -7, 10], [38, 4, 47, -1], [38, 7, 47, 9]]) stroke(x, P(`M${a} ${b} L${c} ${d}`), 'rgba(28,36,52,.7)', e); stroke(x, P('M20 13 Q26 18 32 12'), ink, e * 1.6); fill(x, E(-4, 3, 6.4, 4), 'rgba(255,110,130,.5)');
    });
    const vay = sprite(-14, -8, 34, 44, k, (x) => { const p = P('M-8 -4 C8 -6 26 16 30 38 C16 42 -8 30 -10 6 Z'); vol(x, p, lin(x, 0, 0, 20, 40, '#a8bad2', '#5a6e90'), { d: 6, edge: ink, ew: e * 2 }); });
    const bong = sprite(-27, -27, 27, 27, k * 1.2, (x) => { const p = E(0, 0, 24); fill(x, p, '#fff'); x.save(); x.clip(p); ['#ff3a4a', '#ffd23f', '#2aa0ff', '#3ad07a'].forEach((c, i) => { const a = i * TAU / 4; fill(x, P(`M0 0 Q${Math.cos(a) * 16 - Math.sin(a) * 6} ${Math.sin(a) * 16 + Math.cos(a) * 6} ${Math.cos(a) * 30} ${Math.sin(a) * 30} L${Math.cos(a + .85) * 36} ${Math.sin(a + .85) * 36} Q${Math.cos(a + .85) * 16 - Math.sin(a + .85) * 6} ${Math.sin(a + .85) * 16 + Math.cos(a + .85) * 6} 0 0 Z`), c); }); x.restore(); shape(x, E(0, 0, 4), '#fff', ink, e); stroke(x, p, ink, e * 2); });
    const loang = sprite(-27, -27, 27, 27, k * 1.2, (x) => { const p = E(0, 0, 24); fill(x, p, rad(x, -8, -9, 2, 34, 'rgba(255,255,255,.75)', 'rgba(255,255,255,0)', 'rgba(0,10,40,.4)')); });
    return (g, t) => { const q = Math.sin(t * 3.4), u = (t * .9) % 1, y = Math.sin(u * Math.PI) * 34, cham = u < .1 || u > .9; g.save(); g.translate(-6, 14); at(g, duoi, -62, 38, q * .25); at(g, vay, 24, 26, -.5 + q * .2, .8); put(g, minh); at(g, vay, 0, 26, .35 - q * .22); g.save(); g.translate(42, -34 + (cham ? 3 : 0)); g.rotate(-.32 + q * .04); put(g, dau); g.restore(); g.save(); g.translate(63, -83 - y); g.save(); g.rotate(t * 4); put(g, bong); g.restore(); put(g, loang); g.restore(); g.restore(); };
  });

  /* ---------- tàu ma ---------- */
  BancaArt.add('tauma', (k) => {
    const e = 1.25 / k, ink = '#0a1416', MA = '110,255,190';
    const than = sprite(-118, -26, 124, 84, k, (x) => {
      const p = P('M-108 -22 L-74 -18 L-68 0 L62 0 L74 -14 L118 -20 C112 12 96 48 66 66 C24 80 -44 78 -72 62 C-94 44 -106 12 -108 -22 Z');
      vol(x, p, lin(x, 0, -20, 0, 78, '#5a6a58', '#33463e', '#141f20'), { d: 16, edge: ink, ew: e * 2.6, rim: 'rgba(170,255,210,.75)', deco: () => { for (let i = 0; i < 6; i++) stroke(x, P(`M-112 ${6 + i * 13} C-50 ${22 + i * 13} 50 ${22 + i * 13} 118 ${2 + i * 13}`), 'rgba(5,16,14,.6)', e * 2.4); for (const [a, b] of [[-60, 28], [-22, 44], [40, 30], [70, 40], [8, 58]]) stroke(x, P(`M${a} ${b} v9`), 'rgba(5,16,14,.6)', e * 2); } });
      const lo = P('M10 34 L20 30 L28 38 L40 34 L38 48 L28 54 L18 52 L8 48 Z'); fill(x, lo, '#06100e'); stroke(x, lo, '#8fb89a', e * 1.6); for (const y of [24, 40]) stroke(x, P(`M8 ${y + 6} L40 ${y + 12}`), 'rgba(110,130,104,.8)', e * 3); // lỗ thủng, ván gãy
      for (const a of [-74, -46, -18]) { shape(x, E(a, 18, 8.6), rad(x, a, 18, 1, 10, '#f0fff0', '#6affb0', '#0c8a5a'), '#c8a84a', e * 2.4); stroke(x, P(`M${a - 8} 18 h16 M${a} 10 v16`), '#5a4a1a', e * 1.7); }
      stroke(x, P('M-70 -1 L64 -1'), '#c8a84a', e * 4); for (let a = -62; a < 62; a += 13) stroke(x, P(`M${a} -2 v-13`), '#4a5a48', e * 3); stroke(x, P('M-66 -16 L62 -16'), '#6a7a62', e * 3.4); for (const [a, b, l] of [[-90, 40, 20], [-50, 72, 14], [54, 68, 18], [92, 34, 16]]) stroke(x, P(`M${a} ${b} q4 ${l / 2} -2 ${l}`), 'rgba(70,150,90,.85)', e * 3.4); // rong
    });
    const so = (r) => sprite(-r - 3, -r - 4, r + 3, r + 8, k * 1.3, (x) => { x.scale(r / 20, r / 20); vol(x, P('M-18 -4 C-20 -26 20 -26 18 -4 C18 6 12 8 10 12 L9 20 L-9 20 L-10 12 C-12 8 -18 6 -18 -4 Z'), lin(x, 0, -22, 0, 20, '#ffffff', '#d8e8d4', '#8aa890'), { d: 5, edge: ink, ew: e * 1.8 }); for (const s of [-1, 1]) { fill(x, E(s * 7.4, -4, 5.6, 6.4), '#0a1814'); fill(x, E(s * 7.4, -3, 2.6), '#6affb0'); } fill(x, P('M0 3 L3 8 L-3 8 Z'), '#0a1814'); for (const a of [-5, 0, 5]) stroke(x, P(`M${a} 12 v8`), '#0a1814', e * 1.5); });
    const dau = so(17), co = so(9);
    const buom = (w, h) => sprite(-w - 6, -8, w + 16, h + 10, k, (x) => { const p = P(`M${-w} 0 L${w} 0 C${w + 14} ${h * .4} ${w + 10} ${h * .8} ${w * .9} ${h} L${w * .62} ${h - 9} L${w * .4} ${h + 3} L${w * .1} ${h - 7} L${-w * .2} ${h + 5} L${-w * .5} ${h - 8} L${-w * .92} ${h + 2} C${-w + 10} ${h * .7} ${-w + 12} ${h * .3} ${-w} 0 Z`); vol(x, p, lin(x, 0, 0, 0, h, '#e8f4e0', '#a8c4ac', '#5a7a6a'), { d: 9, edge: ink, ew: e * 2, rim: 'rgba(255,255,255,.8)' }); for (const [a, b, r] of [[-w * .4, h * .6, 6], [w * .55, h * .35, 5], [w * .1, h * .78, 4]]) shape(x, P(`M${a - r} ${b - 2} l${r} ${-r} l${r * 1.1} ${r * .8} l${-r * .4} ${r} l${-r * 1.4} ${r * .1} Z`), '#0c2420', 'rgba(20,50,40,.9)', e); for (const u of [-.5, 0, .5]) stroke(x, P(`M${w * u} 2 Q${w * u + 9} ${h * .5} ${w * u + 2} ${h - 8}`), 'rgba(50,90,70,.45)', e * 2); });
    const b1 = buom(40, 52), b2 = buom(30, 36), b3 = buom(24, 34);
    const cot = sprite(-8, -128, 8, 6, k, (x) => shape(x, P('M-4.6 4 L-2.6 -124 L2.6 -124 L4.6 4 Z'), lin(x, -4, 0, 4, 0, '#2a2218', '#7a6a4a', '#2a2218'), ink, e * 1.8));
    return (g, t) => {
      const q = Math.sin(t * 1.4), b = Math.sin(t * 2.2); g.save(); g.translate(0, 18 + q * 5); g.rotate(q * .035); glow(g, MA, 0, 0, 200, .5 + b * .1);
      for (let i = 0; i < 6; i++) { const u = (t * .16 + i / 6) % 1, a = i * 2.4; g.globalAlpha = Math.sin(u * Math.PI) * .32; g.fillStyle = '#a8ffd8'; g.beginPath(); g.ellipse(-110 + u * 230, 58 + Math.sin(a) * 14, 34 + (i % 3) * 8, 11, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
      at(g, cot, -44, 0, -.03, .86); at(g, cot, 18, 0, 0, 1); at(g, cot, 66, -4, .16, .68); at(g, b2, -44, -98, b * .03, .94 + q * .03, 1); at(g, b1, -46, -62, b * .02, .8 + q * .03, .92); at(g, b2, 18, -118, -b * .03, 1 + q * .03, 1.05); at(g, b1, 18, -76, b * .02, 1 + q * .03, 1.18); at(g, b3, 70, -72, .12 + b * .03, 1, 1.15);
      ribbon(g, [18, -126], [2, -138 + b * 5], [-12, -122 - b * 6], [-32, -132 + Math.sin(t * 5) * 6], (u) => 9 - u * 2, '#1a2a2a', '#060c0c'); at(g, co, 4, -130 + b * 2, 0, .8); put(g, than); at(g, dau, 104, -20, .1 + b * .05, 1.12); // cờ đầu lâu, mũi tàu đầu lâu
      { const x = -98, y = -36 + b; g.strokeStyle = '#2a2218'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-98, -18); g.lineTo(-98, -52); g.lineTo(-86, -52); g.stroke(); glow(g, '180,255,120', -86, -40, 34 + b * 5, .95); g.fillStyle = '#eaffb0'; g.strokeStyle = '#3a3018'; g.lineWidth = 2; g.beginPath(); g.roundRect(-92, -49, 12, 16, 4); g.fill(); g.stroke(); }
      for (let i = 0; i < 3; i++) { const u = (t * .22 + i / 3) % 1, x = -50 + i * 50 + Math.sin(u * 7 + i) * 16, y = -10 - u * 128; g.save(); g.translate(x, y); g.scale(.55 + u * .3, .55 + u * .3); g.globalAlpha = Math.sin(u * Math.PI) * .75; g.fillStyle = '#d8fff0'; g.beginPath(); g.moveTo(-15, 20); g.quadraticCurveTo(-18, -20, 0, -20); g.quadraticCurveTo(18, -20, 15, 20); for (let j = 0; j < 4; j++) g.quadraticCurveTo(11 - j * 7.5, 11 + Math.sin(t * 6 + j) * 3, 7.5 - j * 7.5, 20); g.fill(); g.fillStyle = '#0a3a30'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 5.4, -5, 2.8, 4, 0, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, 5, 2.6, 3.6, 0, 0, TAU); g.fill(); g.restore(); } // hồn ma bay lên
      sparkle(g, t, 7, 130, 104, 11, '#c0ffe0', 0, -20); g.restore();
    };
  });

  /* ---------- cô Tấm cưỡi cá bống ---------- */
  BancaArt.add('tam', (k) => {
    const e = 1.25 / k, ink = '#4a1a14', skin = ['#fff0e2', '#ffd2b0', '#e8987a'];
    const ca = sprite(-86, -44, 104, 50, k, (x) => {
      const p = P('M-80 2 C-60 -20 -20 -34 26 -36 C66 -38 98 -22 100 2 C100 26 68 40 24 42 C-22 44 -60 26 -80 10 Z'); vol(x, p, lin(x, 0, -36, 0, 42, '#e8940e', [.4, '#ffc83a'], [.75, '#fff0a8'], '#fffbe8'), { d: 13, edge: '#7a3a04', ew: e * 2.3, rim: 'rgba(255,255,230,.95)', deco: () => scales(x, null, -76, 52, -34, 40, 15, 'rgba(190,100,0,.55)', 'rgba(255,255,220,.85)') });
      stroke(x, P('M56 -32 C44 -10 44 16 58 38'), 'rgba(150,70,0,.65)', e * 3.2); eye(x, 76, -10, 11, '#3a7ae0', '#b8e8ff'); fill(x, E(66, 11, 9, 5.6), 'rgba(255,100,80,.45)'); shape(x, P('M98 4 C108 2 110 13 100 16 C94 14 93 7 98 4 Z'), '#ffa88a', '#7a3a04', e * 1.7); stroke(x, P('M88 19 Q92 24 98 22'), '#7a3a04', e * 1.8);
    });
    const duoi = sprite(-62, -46, 14, 46, k, (x) => fin(x, P('M10 -6 C-12 -14 -30 -42 -54 -42 C-62 -26 -48 -12 -46 0 C-48 12 -62 26 -54 42 C-30 42 -12 14 10 6 Z'), [4, 0], [-54, 0], '#ff9a1e', '#ffe9a0', [[-50, -34], [-46, -12], [-46, 12], [-50, 34]], '#7a3a04', e * 2));
    const vay = sprite(-34, -8, 14, 38, k, (x) => fin(x, P('M8 -2 C6 14 -8 32 -28 34 C-32 20 -20 4 -4 -4 Z'), [2, 0], [-26, 30], '#ff9a1e', '#ffe9a0', [[-18, 30], [-26, 18]], '#7a3a04', e * 1.8));
    const vayA = sprite(-50, -12, 60, 52, k, (x) => { const p = P('M-24 -8 C-8 -14 10 -14 24 -8 C36 4 50 14 54 34 C40 46 20 40 8 46 C-10 50 -30 46 -44 40 C-44 22 -34 6 -24 -8 Z'); vol(x, p, lin(x, 0, -10, 0, 48, '#8a3ab8', '#5a1e86', '#34105a'), { d: 11, edge: ink, ew: e * 2 }); for (const [a, b] of [[-10, -26], [2, -2], [14, 26]]) stroke(x, P(`M${a} -8 Q${(a + b) / 2 - 3} 18 ${b} 44`), 'rgba(255,220,255,.35)', e * 2.2); shape(x, P('M-46 34 C-20 48 24 46 54 28 L55 35 C28 52 -22 54 -45 41 Z'), '#ffd23f', ink, e * 1.2); });
    const than = sprite(-36, -34, 36, 22, k, (x) => { const p = P('M-26 -22 C-12 -30 12 -30 26 -22 C28 -8 22 4 25 16 C10 21 -10 21 -25 16 C-22 4 -28 -8 -26 -22 Z'); vol(x, p, lin(x, 0, -28, 0, 18, '#c86a2a', '#8a3e14', '#5a240a'), { d: 9, edge: ink, ew: e * 1.8 }); const y = P('M-12 -28 L0 -20 L12 -28 C16 -12 14 4 10 18 L-10 18 C-14 4 -16 -12 -12 -28 Z'); vol(x, y, lin(x, 0, -28, 0, 18, '#ff8a9a', '#ff3a5a', '#c81838'), { d: 6, edge: ink, ew: e * 1.3 }); fill(x, P('M-10 -28 L0 -20 L10 -28 Z'), skin[1]); shape(x, P('M-26 6 C-10 13 10 13 26 6 L26 14 C10 21 -10 21 -26 14 Z'), '#2ab070', ink, e * 1.3); });
    const dau = sprite(-50, -62, 50, 54, k * 1.4, (x) => {
      const toc = P('M-37 2 C-44 -36 -26 -48 0 -48 C26 -48 44 -36 37 2 C40 20 36 34 30 40 L-30 40 C-36 34 -40 20 -37 2 Z'); vol(x, toc, lin(x, 0, -48, 0, 40, '#4a2a2a', '#160a0c'), { d: 7, edge: ink, ew: e * 1.6 }); const f = P('M-31 -8 C-33 -32 33 -32 31 -8 C33 14 18 33 0 35 C-18 33 -33 14 -31 -8 Z'); vol(x, f, rad(x, 0, -4, 4, 46, ...skin), { d: 6, shade: 'rgba(230,110,90,.18)', edge: ink, ew: e * 1.4 });
      eyes(x, e, 13, 2, 8.6, 9.6, ['#2a1006', '#7a441a', '#d89a5a'], '#140804'); for (const m of [-1, 1]) { stroke(x, P(`M${m * 6} -13 Q${m * 15} -19 ${m * 25} -13`), '#3a1a10', e * 2.6); fill(x, E(m * 22, 14, 7, 4.4), 'rgba(255,90,90,.42)'); } stroke(x, P('M-2 12 q2 2 4 0'), 'rgba(200,90,70,.8)', e * 1.3); stroke(x, P('M-8 19 Q0 27 8 19'), '#c8283a', e * 2.8);
      for (const m of [-1, 1]) shape(x, P(`M0 -34 C${m * 14} -34 ${m * 30} -26 ${m * 34} -2 C${m * 25} -16 ${m * 12} -20 0 -24 Z`), '#26120e', ink, e); const van = P('M-42 -14 C-46 -46 -22 -60 0 -60 C22 -60 46 -46 42 -14 C34 -34 18 -42 0 -42 C-18 -42 -34 -34 -42 -14 Z'); vol(x, van, lin(x, 0, -60, 0, -14, '#5a4a7a', '#2a1c48'), { d: 6, edge: ink, ew: e * 1.8, rim: 'rgba(220,200,255,.8)' }); shape(x, P('M0 -60 L7 -45 L0 -34 L-7 -45 Z'), '#3a2a5c', ink, e * 1.2); shape(x, E(31, -30, 6), '#ff5a7a', ink, e); for (let i = 0; i < 5; i++) shape(x, E(31 + Math.cos(i * TAU / 5) * 6, -30 + Math.sin(i * TAU / 5) * 6, 4), '#ffc0d0', ink, e * .7); fill(x, E(31, -30, 3), '#ffd23f');
    });
    const hai = sprite(-24, -20, 26, 14, k * 1.4, (x) => { const p = P('M-20 -14 C-14 -8 -6 -2 6 -2 C16 -4 22 -12 24 -16 C26 -2 20 10 4 11 L-16 11 C-22 6 -22 -4 -20 -14 Z'); vol(x, p, lin(x, 0, -14, 0, 11, '#fff6b0', '#ffc21e', '#c87a06'), { d: 5, edge: ink, ew: e * 1.6, rim: 'rgba(255,255,255,.95)' }); fill(x, P('M-18 -11 C-12 -5 -6 -1 4 -1 C-4 4 -14 2 -18 -11 Z'), '#c1272d'); shape(x, E(12, 2, 3.4), '#ff3a5a', '#fff0a0', e); });
    return (g, t) => {
      const q = Math.sin(t * 3), w = Math.sin(t * 3 - 1), b = Math.sin(t * 1.6); g.save(); g.translate(0, b * 5 + 30); glow(g, '255,220,120', 0, -30, 185, .5); at(g, duoi, -72, 5, w * .2, 1.05); g.save(); g.rotate(q * .025); put(g, ca); g.restore();
      g.save(); g.translate(-8, -34 + q * 1.4); g.rotate(q * .02); g.save(); put(g, vayA); g.restore(); g.save(); g.translate(0, -18); put(g, than); g.restore(); arm(g, [[-23, -32], [-38, -12], [-20, 4]], 13, ink, '#a8521e'); g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(-18, 5, 6.8, 0, TAU); g.fill(); g.stroke();
      g.save(); g.translate(0, -67); g.rotate(b * .05); put(g, dau); g.restore(); arm(g, [[23, -32], [44, -28], [54, -52 + q * 3]], 13, ink, '#a8521e'); glow(g, '255,230,130', 58, -68 + q * 3, 34, .9); at(g, hai, 58, -68 + q * 3, -.12 + b * .08, 1.1); g.fillStyle = skin[1]; g.strokeStyle = ink; g.lineWidth = 2; g.beginPath(); g.arc(54, -56 + q * 3, 7.4, 0, TAU); g.fill(); g.stroke(); g.restore(); // giơ chiếc hài
      at(g, vay, 24, 18, w * .3, 1.1); sparkle(g, t, 9, 118, 104, 13, '#fff2b0', 0, -34); g.restore();
    };
  });
})();
