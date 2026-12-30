/* HÌNH HAI CHÚ GÀ CHỌI, vẽ nét mượt cùng kiểu với hình bầu cua (baucua-art.js).
   drawCock(c, side, size): 0 = gà Đỏ nhìn phải, 1 = gà Xanh nhìn trái. */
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
  window.drawGa = (c, i, size, flip) => paint(c, size, flip, (k) => cock(k, i));
  window.drawCock = (c, side, size) => paint(c, size, !!side, (k) => cock(k, side));
})();
