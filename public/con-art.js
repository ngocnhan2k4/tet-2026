/* HÌNH SÁU CON ĐUA VÀ HAI CHÚ GÀ CHỌI, vẽ nét mượt cùng kiểu với hình bầu cua (baucua-art.js).
   drawRacer(c, i, size): i theo S.RACERS (chuột, trâu, hổ, mèo, rồng, dê). drawCock(c, side, size): 0 = gà Đỏ nhìn phải, 1 = gà Xanh nhìn trái. */
(function () {
  const INK = '#2a1408';
  const pen = (c) => {
    const P = (d) => new Path2D(d);
    return {
      f(d, col, w = 2.6) { const p = P(d); c.fillStyle = col; c.fill(p); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(p); } },
      l(d, w = 2.6, col = INK) { c.strokeStyle = col; c.lineWidth = w; c.stroke(P(d)); },
      e(x, y, a, b, col, w = 2.6, r = 0) { c.beginPath(); c.ellipse(x, y, a, b, r, 0, 7); c.fillStyle = col; c.fill(); if (w) { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); } },
      eye(x, y, r = 4) { this.e(x, y, r, r, '#fff', 1.6); this.e(x + r * .2, y, r * .55, r * .55, '#160c08', 0); this.e(x, y - r * .35, r * .22, r * .22, '#fff', 0); },
    };
  };
  const shadow = (k) => k.e(50, 92, 34, 4, 'rgba(0,0,0,.22)', 0);
  // bốn chân đang chạy: hai chân sau tối hơn
  const legs = (k, col, dark, w = 8) => {
    for (const [d, c] of [['M34 70 L27 88', dark], ['M62 70 L72 86', dark], ['M40 72 L43 89', col], ['M68 70 L64 89', col]]) { k.l(d, w + 3.6); k.l(d, w, c); }
  };
  const body = (k, col, belly) => { k.e(47, 62, 27, 18, col); k.e(49, 71, 18, 7, belly, 0); };

  const RACER = [
    (k) => { // Tý
      shadow(k); k.l('M22 64 C6 66 4 50 14 46 C20 44 22 50 17 52', 6.6); k.l('M22 64 C6 66 4 50 14 46 C20 44 22 50 17 52', 3.4, '#f2a9b4');
      legs(k, '#9da0ad', '#5f6270', 7); body(k, '#9da0ad', '#e4e5ec');
      k.e(64, 27, 12, 12, '#9da0ad'); k.e(64, 27, 6.5, 6.5, '#f2a9b4', 0);
      k.f('M58 46 C62 30 78 30 84 40 L96 52 C92 60 78 62 68 60 C60 58 56 52 58 46Z', '#9da0ad'); k.e(95, 52, 4, 3.6, '#e98a9a', 1.8);
      k.eye(76, 44, 4.6); k.l('M86 56 L97 62 M84 58 L90 68', 1.4);
    },
    (k) => { // Sửu
      shadow(k); k.l('M22 56 C10 58 10 70 8 76', 5, '#2c2a33'); k.e(8, 79, 4, 5.5, '#2c2a33', 2);
      legs(k, '#6b6776', '#3f3c49', 10); body(k, '#6b6776', '#908c9c');
      k.f('M62 38 C52 34 50 22 58 16 C58 26 66 30 72 32Z', '#f3e8cf'); k.f('M84 36 C94 32 96 22 90 14 C88 24 82 28 76 30Z', '#f3e8cf');
      k.e(74, 46, 18, 17, '#6b6776'); k.e(80, 58, 13, 9, '#e9b9a9'); k.e(76, 58, 1.8, 2.6, INK, 0); k.e(86, 58, 1.8, 2.6, INK, 0);
      k.eye(69, 42, 4.2); k.eye(83, 42, 4.2); k.l('M62 34 L72 38 M90 34 L80 38', 2.2);
    },
    (k) => { // Dần
      shadow(k); k.l('M22 58 C6 56 6 38 16 32', 10); k.l('M22 58 C6 56 6 38 16 32', 6.4, '#ee8b22'); k.l('M10 50 L17 48 M10 42 L18 43', 2.4);
      legs(k, '#ee8b22', '#b9640f'); body(k, '#ee8b22', '#fff0d6'); k.l('M34 46 L37 58 M45 44 L47 57 M56 45 L56 56', 3.6);
      k.e(62, 28, 7, 7, '#ee8b22'); k.e(86, 28, 7, 7, '#ee8b22'); k.e(74, 44, 19, 17, '#ee8b22'); k.e(74, 53, 12, 8, '#fff0d6', 0);
      k.l('M71 29 L71 36 M77 29 L77 36 M66 32 L68 37 M82 32 L80 37 M56 44 L63 46 M92 44 L85 46', 2.4);
      k.eye(67, 42, 4.2); k.eye(81, 42, 4.2); k.f('M71 50 L77 50 L74 54Z', '#7a2a14', 1.4); k.l('M74 54 C72 58 69 58 67 56 M74 54 C76 58 79 58 81 56', 1.6);
    },
    (k) => { // Mão
      shadow(k); k.l('M22 58 C8 52 6 34 18 26', 10); k.l('M22 58 C8 52 6 34 18 26', 6.4, '#f1d7a4');
      legs(k, '#f1d7a4', '#b88b4a'); body(k, '#f1d7a4', '#fff7e6');
      k.f('M58 36 L57 18 L71 28Z', '#f1d7a4'); k.f('M90 36 L92 18 L78 28Z', '#f1d7a4'); k.f('M61 31 L61 24 L67 29Z', '#f2a9b4', 0); k.f('M87 31 L88 24 L82 29Z', '#f2a9b4', 0);
      k.e(74, 43, 19, 16, '#f1d7a4'); k.eye(67, 41, 4.6); k.eye(82, 41, 4.6); k.f('M72 49 L77 49 L74.5 52Z', '#e98a9a', 1.2); k.l('M74.5 52 C72 55 69 55 68 53 M74.5 52 C77 55 80 55 81 53', 1.5); k.l('M62 49 L50 47 M62 53 L51 56 M87 49 L98 47 M87 53 L97 56', 1.2);
    },
    (k) => { // Thìn
      shadow(k); k.f('M24 60 C8 62 4 46 14 36 C14 46 20 50 30 50Z', '#3fbf5f'); k.f('M14 36 L6 28 L20 30Z', '#e23b3b', 2);
      legs(k, '#3fbf5f', '#268a40'); body(k, '#3fbf5f', '#ffe27a');
      for (const x of [28, 40, 52]) k.f(`M${x} 47 L${x + 6} 35 L${x + 12} 46Z`, '#e23b3b', 2);
      k.f('M62 30 C58 18 62 10 66 8 C66 16 70 22 74 26Z', '#ffd23f', 2.2); k.f('M76 26 C78 16 84 10 90 10 C86 16 84 22 84 28Z', '#ffd23f', 2.2);
      k.f('M60 44 C60 30 74 24 84 32 L97 46 C98 56 90 60 82 60 C70 62 60 56 60 44Z', '#3fbf5f'); k.f('M78 55 C84 57 92 56 96 52 C94 62 84 64 78 55Z', '#e23b3b', 2);
      k.eye(74, 39, 5); k.e(92, 47, 1.8, 1.8, INK, 0); k.l('M90 52 C100 54 100 66 94 70 M82 58 C84 66 80 72 76 72', 2.2, '#d99a0a');
    },
    (k) => { // Mùi
      shadow(k); k.f('M22 56 C14 48 16 42 22 44 C26 46 26 52 28 54Z', '#f7f4ee', 2.2);
      legs(k, '#8a8a8a', '#5c5c5c', 7); body(k, '#f7f4ee', '#dcd8cf'); for (const [x, y] of [[30, 56], [42, 50], [56, 50], [36, 68], [52, 66]]) k.l(`M${x} ${y} c3 -5 9 -5 12 0`, 1.6, '#b9b4a8');
      k.f('M66 30 C56 26 52 14 60 10 C58 18 66 22 74 24Z', '#c9a56a', 2.2); k.f('M82 30 C92 26 96 14 88 10 C90 18 82 22 74 24Z', '#c9a56a', 2.2);
      k.f('M62 38 C50 36 48 46 56 48Z', '#efe9dd', 2); k.f('M62 34 C66 24 84 24 88 34 C92 46 86 62 75 64 C64 62 58 46 62 34Z', '#f7f4ee');
      k.eye(69, 40, 4); k.eye(81, 40, 4); k.f('M71 52 L79 52 L75 56Z', '#e98a9a', 1.4); k.f('M71 63 C72 72 75 76 75 76 C77 72 79 68 79 63Z', '#dcd8cf', 1.8);
    },
  ];

  // màu lông: thân, cánh, cổ, hai màu đuôi. Hai màu đầu là gà Đỏ và gà Xanh ở sới, còn lại là gà chiến nuôi riêng
  const LONG = [['#c8402c', '#8e2a1e', '#f6a01c', '#221c1c', '#2f7a3a'], ['#2c5270', '#1b3347', '#5f97b8', '#17463a', '#2f8a63'], ['#2a2630', '#14121a', '#4a4458', '#0c0a10', '#2a4a5a'], ['#8a929c', '#5c646e', '#c8d0d8', '#2c3038', '#6a7a88'], ['#f4efe2', '#d8cdb4', '#fffaf0', '#c8c0ac', '#8a8474'], ['#a8742c', '#6e4614', '#e8c05a', '#3a2410', '#7a5a1c']];
  function cock(k, side) { // nhìn sang phải
    const [body, wing, neck, t1, t2] = LONG[side] || LONG[0];
    shadow(k);
    k.f('M34 52 C22 40 14 22 4 20 C12 34 8 52 24 62Z', t1); k.f('M36 56 C20 52 10 40 2 42 C10 50 12 66 30 68Z', t2); k.f('M36 50 C30 34 30 16 18 8 C20 24 14 34 28 50Z', t2);
    for (const d of ['M46 72 L42 88 M42 88 L34 90 M42 88 L50 90', 'M60 72 L64 88 M64 88 L56 90 M64 88 L72 90']) { k.l(d, 6.6); k.l(d, 3.4, '#f0b020'); }
    k.f('M26 56 C28 42 46 40 58 46 C68 40 72 32 72 26 L84 30 C86 44 82 66 66 74 C50 82 28 74 26 56Z', body);
    k.f('M36 56 C46 48 66 52 68 60 C60 72 44 72 36 56Z', wing); k.l('M42 60 C48 62 56 62 62 60 M44 65 C50 68 56 68 60 66', 1.6, 'rgba(255,255,255,.45)');
    k.f('M64 26 C66 40 58 48 56 56 L66 50 L68 56 L74 46 L80 50 C84 40 86 34 84 28Z', neck);
    k.f('M66 14 C64 6 70 4 72 10 C72 2 80 2 80 10 C86 6 88 12 82 18Z', '#e3202c', 2.2); k.e(75, 24, 11, 10, neck);
    k.f('M84 20 L98 25 L85 29Z', '#f7c531', 2); k.f('M80 31 C78 40 86 42 86 34 C86 32 84 31 80 31Z', '#e3202c', 2); k.eye(78, 22, 3.6);
    k.l('M72 16 L84 19', 2); // lông mày dữ
  }

  const paint = (c, size, flip, f) => { c.save(); c.scale(size / 100, size / 100); if (flip) { c.translate(100, 0); c.scale(-1, 1); } c.lineJoin = c.lineCap = 'round'; f(pen(c)); c.restore(); };
  window.drawRacer = (c, i, size) => paint(c, size, false, RACER[i]);
  window.drawGa = (c, i, size, flip) => paint(c, size, flip, (k) => cock(k, i));
  window.drawCock = (c, side, size) => paint(c, size, !!side, (k) => cock(k, side));
})();
