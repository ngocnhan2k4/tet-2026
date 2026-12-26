/* KHU DANH LAM 3D: Chùa Một Cột, Tháp Rùa, Hạ Long, Chùa Cầu, Ngọ Môn, chợ Bến Thành. village3d.js gọi lúc dựng làng.
   Ô chặn đường nằm ở village-data.js, sửa hình thì nhớ xem lại ô ở đó. */
const V = S.V;
export function buildDanh({ E, G, gl, post, WOOD, DARK }) {
  const { Geo, rnd, pickR } = E, fade = (f) => E.fader(f.build(), 0, 0, 0, 0), RED = '#c1121f', TILE = '#b5452c', STONE = '#a8a29a', GOLD = '#ffd23f';
  // bục đóng dấu
  for (const d of V.DANH) { const g = G(d.x, d.y); g.cyl(d.x, .0, d.y, .95, 1, .05, GOLD, { seg: 20 }); g.cyl(d.x, .05, d.y, .72, .75, .02, RED, { seg: 20 }); }
  // ---- Chùa Một Cột ----
  { const x = 114.5, z = 15.5, g = G(x, z); for (const [a, b, w, l] of [[x, 10.9, 11.6, .4], [x, 21.1, 11.6, .4], [108.9, 16, .4, 10.6], [120.1, 16, .4, 10.6]]) g.box(a, 0, b, w, .5, l, STONE);
    g.cyl(x, 0, z, .62, .7, 2.1, '#c9c2b4', { seg: 16 }); for (let k = 0; k < 8; k++) { const a = k * .785 + .39; g.bar(x + Math.cos(a) * .55, .9, z + Math.sin(a) * .55, x + Math.cos(a) * 1.75, 2.1, z + Math.sin(a) * 1.75, .09, DARK); }
    g.box(x, 2.1, z, 4, .18, 4, WOOD); for (let k = 0; k < 9; k++) g.box(x, .18 + k * .22, 21 - k * .4, 1.3, .22, .42, k % 2 ? '#c9c2b4' : '#b8b0a2'); for (const s of [-.72, .72]) g.bar(x + s, .7, 21, x + s, 2.75, 17.5, .05, STONE);
    const f = new Geo(); f.box(x, 2.28, z, 2.7, 1.3, 2.7, '#8a4a2a'); f.box(x, 2.3, z + 1.36, 1, 1.15, .05, RED); for (const a of [-1.75, 1.75]) for (const b of [-1.75, 1.75]) f.cyl(x + a, 2.28, z + b, .08, .1, 1.4, RED, { seg: 8 }); for (const s of [-1.8, 1.8]) { f.box(x + s, 2.65, z, .06, .06, 3.6, RED); }
    f.roof(x, 3.65, z, 5.2, 5.2, 1.5, TILE); fade(f); E.lantern(g, gl, x - 1.4, 3.2, z + 1.9, .8); E.lantern(g, gl, x + 1.4, 3.2, z + 1.9, .8); }
  // ---- Hồ Gươm: Tháp Rùa trên gò, cầu Thê Húc đỏ ----
  { const x = 134.5, z = 12, g = G(x, z), W = '#cfc8b4', D = '#4a463c'; g.cyl(x, 0, z, 2.5, 2.9, .4, '#6fae4e', { seg: 14 });
    for (const [y, w, h, n] of [[.4, 3.4, 1.35, 3], [1.75, 2.7, 1.1, 3], [2.85, 1.9, 1, 1]]) { g.box(x, y, z, w, h, w * .8, W, { jit: .02 }); g.box(x, y + h - .12, z, w + .22, .12, w * .8 + .22, '#e2dcc8'); for (let k = 0; k < n; k++) { const a = x + (k - (n - 1) / 2) * w / n; g.box(a, y + .1, z + w * .4, w / n * .5, h * .5, .06, D); g.cyl(a, y + .1 + h * .5 - .03, z + w * .4 - .03, w / n * .25, w / n * .25, .06, D, { rx: Math.PI / 2, seg: 12 }); } }
    g.box(x, 3.85, z, 1.2, .6, 1, W); g.cone(x, 4.45, z, 1.05, .6, '#8a8470', { seg: 4, ry: .785 }); g.cone(x, 5, z, .1, .4, GOLD);
    for (let k = 0; k < 16; k++) { const zz = 18.25 + k * .5, y = .1 + Math.sin(k / 15 * Math.PI) * .12; g.box(129.5, y, zz, 1.25, .07, .46, k % 2 ? '#d4343c' : RED); } for (const s of [-.62, .62]) { for (let k = 0; k < 8; k++) g.cyl(129.5 + s, 0, 18.2 + k * 1.05, .06, .06, .85, RED, { seg: 6 }); g.box(129.5 + s, .78, 22, .07, .07, 7.8, RED); }
    g.sph(138.3, .14, 19, .62, '#5a6b3a', { sy: .42, seg: 12 }); g.sph(137.7, .22, 19.25, .2, '#7a8a4a', { seg: 8 }); } // cụ rùa
  // ---- Hạ Long: đảo đá, thuyền buồm nâu ----
  { for (const [x, z, h, r] of [[147, 8, 4.6, 1.5], [149.4, 6.6, 3.2, 1.1], [153.2, 9, 5.4, 1.6], [154.6, 13, 3, 1.1], [146, 14.5, 3.6, 1.2], [150.3, 11, 2.2, .8], [146.4, 19, 2, .8]]) { const g = G(x, z);
      for (let k = 0; k < 4; k++) { const u = k / 4, rr = r * (1 - u * .55); g.ico(x + rnd(-.15, .15), h * u * .85 + rr * .3, z + rnd(-.15, .15), rr, pickR(['#8f958f', '#7f8781', '#9da39a']), { d: 1, sy: 1.15 }); } for (let k = 0; k < 6; k++) { const a = rnd(6.28); g.ico(x + Math.cos(a) * r * .5, h * rnd(.55, 1), z + Math.sin(a) * r * .5, rnd(.3, .55) * r * .7, pickR(['#4f8f3f', '#3f7f3f', '#6aa84a']), { d: 0, sy: .7 }); } }
    const x = 148.6, z = 17, g = G(x, z); g.box(x, .05, z, 2.6, .35, .9, '#6b3f20'); g.cone(x - 1.55, .02, z, .45, .7, '#6b3f20', { rz: 1.35, seg: 4 }); g.box(x + .8, .4, z, .8, .5, .7, WOOD); for (const [a, h] of [[-.7, 2], [.2, 2.7]]) { g.cyl(x + a, .3, z, .04, .05, h + .3, DARK, { seg: 6 }); for (let k = 0; k < 5; k++) g.box(x + a + .1, .7 + k * h * .18, z + .05, 1.05 - Math.abs(k - 1.5) * .14, h * .17, .05, k % 2 ? '#a8482a' : '#b9552f', { ry: .35 }); }
    const p = G(151, 24); for (let k = 0; k < 14; k++) p.box(151, .08, 21.25 + k * .5, 2, .07, .46, k % 2 ? '#c08a4e' : '#b07a40'); for (const s of [0, 2]) for (const zz of [21.2, 24, 27]) p.cyl(150 + s, -.05, zz, .08, .08, .8, DARK, { seg: 7 }); }
  // ---- Chùa Cầu và hai dãy nhà vàng phố cổ ----
  { const x = 114.5, z = 49, g = G(x, z); for (let k = 0; k < 14; k++) g.box(111.25 + k * .5, .08, z, .46, .07, 2, k % 2 ? '#8a5230' : '#7a4628'); for (const a of [112.2, 114.5, 116.8]) g.box(a, -.02, z, .5, .1, 2.2, STONE);
    for (const s of [-1.05, 1.05]) { g.box(x, .1, z + s, 7, .5, .08, '#8e2f22'); for (let k = 0; k < 5; k++) g.cyl(111.2 + k * 1.65, 0, z + s, .08, .1, 2.3, '#8e2f22', { seg: 8 }); }
    const f = new Geo(); f.roof(x, 2.3, z, 5.4, 3.4, 1.05, '#6f4a38'); for (const s of [-3, 3]) f.roof(x + s, 2.2, z, 2.4, 3.6, .8, '#7f5642'); f.box(x, 1.95, z + 1.1, 2.2, .4, .06, '#7a0f14'); fade(f);
    for (const a of [-2.4, 0, 2.4]) E.lantern(g, gl, x + a, 1.9, z + 1.35, .8);
    for (const c of [108, 120]) { const h = G(c, 41), q = new Geo(); q.box(c, 0, 41.5, 4, 2.4, 2.8, '#f2b632'); q.box(c, 0, 42.92, .9, 1.6, .05, '#5a3420'); for (const s of [-1.3, 1.3]) q.box(c + s, .8, 42.92, .7, .85, .05, '#3a7a5a'); q.roof(c, 2.4, 41.5, 4.7, 3.7, 1.1, '#8a5a44'); fade(q); ['#e63946', '#ffd23f', '#3a8fd8', '#ff8fb1'].forEach((m, k) => { h.sph(c - 1.5 + k, 2.05, 43.2, .2, m, { sy: 1.1, seg: 10 }); }); for (const s of [-1.8, 1.8]) for (let k = 0; k < 5; k++) h.ico(c + s + rnd(-.2, .2), 1.4 + k * .22, 43 + rnd(-.1, .15), .2, pickR(['#d63a8a', '#e85aa0', '#4c9443']), { d: 0 }); } }
  // ---- Ngọ Môn ----
  { const f = new Geo(), z = 45, x = 133.5, B = '#b98a72'; for (const s of [-1, 1]) { f.box(x + s * 4.5, 0, z, 6, 2.3, 3.8, B, { jit: .01 }); f.box(x + s * 6.5, 0, 48.4, 2, 2.3, 3, B); f.box(x + s * 3.4, 0, z + 1.93, 1.3, 1.7, .05, '#4a2a20'); f.box(x + s * 5.4, 2.3, z + 1.75, 4.2, .35, .15, '#d9c9a8'); }
    f.box(x, 2, z, 3.2, .3, 3.8, B); f.box(x, 2.3, z, 15.2, .1, 4, '#d9c9a8'); f.box(x, 2.6, z + 1.95, 2.6, .5, .06, '#e0b040');
    for (const [a, w, h, c] of [[0, 5, 1.7, '#e8a92a'], [-4.8, 4.2, 1.25, '#3f8f5a'], [4.8, 4.2, 1.25, '#3f8f5a']]) { f.box(x + a, 2.4, z - .2, w * .72, h, 2, '#8e2f22'); for (let k = 0; k < 4; k++) f.cyl(x + a + (k - 1.5) * w * .28, 2.4, z + 1.2, .1, .12, h, RED, { seg: 8 }); f.roof(x + a, 2.4 + h, z, w * 1.06, 4, 1.1, c); }
    f.box(x, 4.9, z - .1, 3, .6, 1.4, '#8e2f22'); f.roof(x, 5.5, z - .1, 4, 2.6, .95, '#f0b838'); fade(f); const g = G(x, z); for (const s of [-1, 1]) { post(g, x + s * 1.9, 51.5, 2.6); g.cyl(x + s * 4.2, 0, 52.4, .5, .4, .6, '#7a6a5a', { seg: 10 }); g.ico(x + s * 4.2, 1, 52.4, .5, '#ffd23f', { d: 0 }); }
    g.cyl(x, 0, 41.2, .06, .08, 1.2, STONE); }
  // ---- Chợ Bến Thành ----
  { const f = new Geo(), x = 150, z = 44.5, Y = '#f0d28a'; f.box(x, 0, z, 13.6, 2.2, 4.6, Y); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const a = x + s * (2.9 + k * 1.55); f.box(a, 0, z + 2.32, 1.1, 1.5, .05, '#6b4a34'); f.box(a, 1.55, z + 2.6, 1.35, .08, .7, k % 2 ? RED : '#fff6e4', { rx: .3 }); }
    f.box(x, 2.2, z, 14.2, .16, 5.1, '#d9b060'); for (const s of [-1, 1]) f.roof(x + s * 4.5, 2.36, z, 5, 5, 1.1, TILE); f.box(x, 0, z + .5, 3.6, 4.4, 4.2, '#f6dc9a'); f.box(x, 0, z + 2.63, 1.7, 1.9, .05, '#4a3428'); f.cyl(x, 1.87, z + 2.6, .85, .85, .06, '#4a3428', { rx: Math.PI / 2, seg: 18 });
    f.box(x, 4.4, z + .5, 3.9, .18, 4.5, '#d9b060'); f.box(x, 4.58, z + .7, 2.5, 1.5, 2.5, '#f6dc9a'); f.cyl(x, 5.3, z + 1.96, .55, .55, .06, '#fffdf5', { rx: Math.PI / 2, seg: 20 }); f.bar(x, 5.33, z + 2.03, x, 5.7, z + 2.03, .03, '#222'); f.bar(x, 5.33, z + 2.03, x + .27, 5.33, z + 2.03, .035, '#222'); f.roof(x, 6.08, z + .7, 3.2, 3.2, 1, TILE); fade(f);
    const g = G(x, 50); for (const [a, c] of [[-4.2, ['#5cb84a', '#ff8a3a']], [4.2, ['#e63946', '#ffd23f']]]) { g.box(x + a, 0, 51.6, 2.2, .6, .9, '#a8743a'); for (let k = 0; k < 8; k++) g.sph(x + a - .8 + (k % 4) * .5, .72, 51.4 + Math.floor(k / 4) * .4, .2, c[k % 2], { seg: 8 }); g.cyl(x + a, 0, 51.6, .04, .04, 2, DARK, { seg: 6 }); g.cone(x + a, 1.8, 51.6, 1.5, .6, c[0], { seg: 8 }); } }
  // đèn đường
  for (const [x, z] of [[108, 31.6], [118, 31.6], [126, 31.6], [138, 31.6], [146, 31.6], [155, 31.6], [122.6, 14], [140.6, 14], [122.6, 46], [140.6, 46], [130, 53.6], [147, 53.6], [109, 53.6]]) { const g = G(x, z); g.cyl(x, 0, z, .05, .07, 2.2, '#5a3420', { seg: 7 }); g.box(x + .25, 2.1, z, .6, .06, .06, '#5a3420'); E.lantern(g, gl, x + .45, 1.8, z, .9); }
}
