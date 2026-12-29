'use strict';
/* BẮN CÁ: kiểu đạn và lưới đổi bằng phiếu, chỉ khác bề ngoài. bullet() vẽ quanh gốc toạ độ, đầu đạn hướng về bên phải; net() vẽ lưới bung, q từ 0 tới 1. */
const BancaDan = (() => {
  const TAU = Math.PI * 2;
  const hoa = (g, r, n, c, nhuy, a0 = 0, k = .62) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; g.beginPath(); g.ellipse(Math.cos(a) * r * .55, Math.sin(a) * r * .55, r * .5, r * k * .55, a, 0, TAU); g.fill(); } g.fillStyle = nhuy; g.beginPath(); g.arc(0, 0, r * .26, 0, TAU); g.fill(); };
  const sao = (g, r, r2, n, a0 = 0) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, q = i % 2 ? r2 : r; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };
  const duoi = (g, z, c1, c2, L = 5) => { const q = g.createLinearGradient(-z * L, 0, 0, 0); q.addColorStop(0, c2); q.addColorStop(1, c1); g.fillStyle = q; g.beginPath(); g.moveTo(0, -z * .8); g.quadraticCurveTo(-z * L * .5, -z * .5, -z * L, 0); g.quadraticCurveTo(-z * L * .5, z * .5, 0, z * .8); g.fill(); };
  const xu = (g, r) => { g.fillStyle = '#ffc21a'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = '#8a5200'; g.lineWidth = r * .16; g.stroke(); g.strokeStyle = '#fff4a0'; g.lineWidth = r * .12; g.beginPath(); g.arc(0, 0, r * .76, 0, TAU); g.stroke(); g.fillStyle = '#8a5200'; g.fillRect(-r * .26, -r * .26, r * .52, r * .52); };
  const vien = (g, w, c = 'rgba(255,255,255,.95)') => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const K = {
    mai: {
      b(g, z, t) { duoi(g, z, 'rgba(255,220,80,.75)', 'rgba(255,220,80,0)'); g.rotate(t * 9); hoa(g, z * 2.1, 5, '#ffd21a', '#e0701a'); },
      n(g, r, q) { g.rotate(q * 1.4); hoa(g, r * 1.05, 5, 'rgba(255,214,40,.75)', '#f08a1a'); g.lineWidth = 2; g.strokeStyle = '#fff6b0'; for (let i = 0; i < 10; i++) { const a = i * TAU / 10; g.beginPath(); g.moveTo(Math.cos(a) * r * .2, Math.sin(a) * r * .2); g.lineTo(Math.cos(a) * r * .5, Math.sin(a) * r * .5); g.stroke(); } },
    },
    lixi: {
      b(g, z, t) { duoi(g, z, 'rgba(255,80,60,.7)', 'rgba(255,80,60,0)'); g.rotate(Math.sin(t * 14) * .3 + Math.PI / 2); g.fillStyle = '#e0202f'; g.beginPath(); g.roundRect(-z * 1.2, -z * 1.7, z * 2.4, z * 3.4, z * .3); g.fill(); vien(g, 1.8, '#ffd23f'); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, z * .6, 0, TAU); g.fill(); },
      n(g, r, q, t) { for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + q; g.save(); g.translate(Math.cos(a) * r * .72, Math.sin(a) * r * .72); g.rotate(a + t * 5); g.fillStyle = '#e0202f'; g.fillRect(-6, -9, 12, 18); g.fillStyle = '#ffd23f'; g.fillRect(-3, -3, 6, 6); g.restore(); } g.beginPath(); g.arc(0, 0, r * .72, 0, TAU); vien(g, 3, '#ffd23f'); },
    },
    den: {
      b(g, z, t) { g.fillStyle = 'rgba(255,170,60,.35)'; g.beginPath(); g.arc(0, 0, z * (2.7 + Math.sin(t * 12) * .3), 0, TAU); g.fill(); const q = g.createLinearGradient(0, -z * 1.6, 0, z * 1.6); q.addColorStop(0, '#ff8a3a'); q.addColorStop(.5, '#ff3a2a'); q.addColorStop(1, '#a80c1c'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, z * 1.8, z * 1.4, 0, 0, TAU); g.fill(); g.strokeStyle = '#ffd98a'; g.lineWidth = 1.3; for (const s of [.35, .75]) { g.beginPath(); g.ellipse(0, 0, z * 1.8, z * 1.4 * s, 0, 0, TAU); g.stroke(); } g.fillStyle = '#ffc21a'; for (const s of [-1, 1]) g.fillRect(s * z * 1.8 - z * .3, -z * .5, z * .6, z); g.strokeStyle = '#ffc21a'; g.lineWidth = 1.8; for (const s of [-.4, 0, .4]) { g.beginPath(); g.moveTo(-z * 2, z * s); g.lineTo(-z * 3.4, z * s * 1.7 + Math.sin(t * 16 + s * 4) * 2); g.stroke(); } },
      n(g, r, q) { const c = g.createRadialGradient(0, 0, 0, 0, 0, r); c.addColorStop(0, 'rgba(255,240,170,.9)'); c.addColorStop(.6, 'rgba(255,120,40,.55)'); c.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = c; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + q * .8; g.save(); g.translate(Math.cos(a) * r * .8, Math.sin(a) * r * .8); g.fillStyle = '#ff3a2a'; g.beginPath(); g.ellipse(0, 0, 9, 7, 0, 0, TAU); g.fill(); vien(g, 1.6, '#ffd23f'); g.restore(); } },
    },
    sao: {
      b(g, z, t) { duoi(g, z * 1.2, 'rgba(160,230,255,.85)', 'rgba(120,120,255,0)', 7); g.rotate(t * 8); sao(g, z * 2.1, z * .95, 5); g.fillStyle = '#fff6b0'; g.fill(); vien(g, 1.8, '#ffb01a'); },
      n(g, r, q) { g.rotate(-q * 1.2); for (const [s, c] of [[1, '#7ad8ff'], [.62, '#fff6b0']]) { sao(g, r * s, r * s * .45, 5, q * 2 * s); vien(g, 4 * s, c); } for (let i = 0; i < 10; i++) { const a = i * TAU / 10; sao(g, 0, 0, 5); g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); sao(g, 6, 2.4, 4); g.fillStyle = '#ffffff'; g.fill(); g.restore(); } },
    },
    xu: {
      b(g, z, t) { duoi(g, z, 'rgba(255,200,40,.7)', 'rgba(255,200,40,0)', 4); g.scale(Math.max(.18, Math.abs(Math.cos(t * 10))), 1); xu(g, z * 1.8); },
      n(g, r, q, t) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + q * 1.6; g.save(); g.translate(Math.cos(a) * r * .78, Math.sin(a) * r * .78); g.scale(Math.max(.2, Math.abs(Math.cos(t * 9 + i))), 1); xu(g, 9); g.restore(); } g.beginPath(); g.arc(0, 0, r * .5, 0, TAU); vien(g, 3, '#ffe27a'); xu(g, r * .24); },
    },
    phao: {
      b(g, z, t) { const C = ['#ff5a8a', '#ffd23f', '#5affd0', '#7ab8ff']; for (let i = 0; i < 9; i++) { const u = ((t * 3 + i / 9) % 1); g.globalAlpha *= 1; g.fillStyle = C[i % 4]; g.beginPath(); g.arc(-z * (1 + u * 5), Math.sin(i * 2.4 + t * 9) * z * u * 1.3, z * .42 * (1 - u), 0, TAU); g.fill(); } g.fillStyle = '#e0202f'; g.beginPath(); g.roundRect(-z * 1.6, -z * .8, z * 2.6, z * 1.6, z * .3); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(z, -z); g.lineTo(z * 2.3, 0); g.lineTo(z, z); g.fill(); g.fillRect(-z * .6, -z * .8, z * .5, z * 1.6); },
      n(g, r, q) { const C = ['#ff5a8a', '#ffd23f', '#5affd0', '#7ab8ff', '#ffffff']; g.lineCap = 'round'; for (let i = 0; i < 20; i++) { const a = i * TAU / 20, d = i % 2 ? 1 : .68; g.strokeStyle = g.fillStyle = C[i % 5]; g.lineWidth = 3; g.beginPath(); g.moveTo(Math.cos(a) * r * d * (.35 + q * .4), Math.sin(a) * r * d * (.35 + q * .4)); g.lineTo(Math.cos(a) * r * d, Math.sin(a) * r * d); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * r * d, Math.sin(a) * r * d, 4, 0, TAU); g.fill(); } },
    },
    sen: {
      b(g, z, t) { duoi(g, z, 'rgba(255,150,200,.7)', 'rgba(255,150,200,0)'); g.scale(1 + Math.sin(t * 10) * .08, 1); for (const [n, s, c] of [[8, 2.1, '#ff8ac0'], [6, 1.5, '#ffc4de']]) hoa(g, z * s, n, c, '#ffe27a', 0, .5); },
      n(g, r, q) { g.rotate(q * .5); for (const [n, s, c, a] of [[12, 1.15, 'rgba(255,110,170,.6)', 0], [10, .85, 'rgba(255,160,205,.75)', .3], [7, .55, 'rgba(255,225,240,.9)', .1]]) hoa(g, r * s, n, c, '#ffe27a', a, .42); },
    },
    rong: {
      b(g, z, t) { for (let i = 7; i > 0; i--) { g.fillStyle = i % 2 ? '#ffb01a' : '#e0401a'; g.beginPath(); g.arc(-i * z * .95, Math.sin(t * 16 - i * .8) * z * .8, z * (1.05 - i * .1), 0, TAU); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(-z * 1.2, -z * 1.2); g.quadraticCurveTo(z * .8, -z * 1.6, z * 2.2, -z * .2); g.lineTo(z * 1.2, z * .2); g.lineTo(z * 2, z * .8); g.quadraticCurveTo(0, z * 1.8, -z * 1.2, z * 1.1); g.fill(); vien(g, 1.6, '#8a2a00'); g.strokeStyle = '#fff4a0'; g.lineWidth = 2; for (const s of [-1, .2]) { g.beginPath(); g.moveTo(-z * .4, -z * 1.1); g.lineTo(-z * 1.8, -z * 2.2 + s * 3); g.stroke(); } g.fillStyle = '#1a0800'; g.beginPath(); g.arc(z * .5, -z * .5, z * .32, 0, TAU); g.fill(); },
      n(g, r, q, t) { g.rotate(q * 2.4); for (const [w, c] of [[11, '#8a2a00'], [7, '#ffb01a'], [2.4, '#fff6b0']]) { g.beginPath(); for (let i = 0; i <= 50; i++) { const u = i / 50, a = u * TAU * 1.5, d = r * (.25 + u * .75) + Math.sin(i * 1.1 + t * 12) * 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.lineCap = 'round'; vien(g, w, c); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.fillStyle = i % 2 ? '#ff5a1a' : '#ffe27a'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, TAU); g.fill(); } },
    },
  };
  const id = (k) => { const q = S.BANCA.DAN[k - 1]; return q && K[q.id]; };
  return { co: (k) => !!id(k), bullet(g, k, z, t) { id(k).b(g, z, t); }, net(g, k, x, y, r, q, t, a) { g.save(); g.translate(x, y); g.globalAlpha = a; id(k).n(g, r, q, t); g.restore(); } };
})();
