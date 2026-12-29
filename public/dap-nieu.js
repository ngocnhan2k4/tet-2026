'use strict';
/* ĐẬP NIÊU ĐẤT: nhìn sân, bịt mắt, đi theo tiếng hô rồi vung gậy. Niêu và phần thưởng do máy chủ quyết (games/dapnieu.js). */
const DapNieu = (() => {
  const C = S.NIEU, W = C.W, H = C.H, B = (t, a, c = '', off = false) => `<button class="btn ${c}" data-dn="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
  let o = null, raf = 0, re = 0; // o: lượt đang chơi; re: -1 rẽ trái, 1 rẽ phải
  const con = () => (ME && ME.dn !== undefined ? ME.dn : C.LUOT);
  function render() {
    if (modalKind !== 'dapnieu' || o) return;
    $('#modalBody').innerHTML = `<h2>🏺 ĐẬP NIÊU ĐẤT</h2><div class="mscroll"><p>Nhìn kỹ chỗ treo niêu trong ${C.NHIN / 1000} giây, rồi bịt mắt đi tới và vung gậy. Bà con đứng quanh sẽ hô chỉ đường, nhưng cũng có người hô ghẹo.</p>
      <p>Giữ <b>◀ ▶</b> (hoặc phím mũi tên, A D) để rẽ, bấm <b>ĐẬP</b> (hoặc phím cách) khi thấy tới chỗ. Trúng niêu thì được đồ bên trong, xui thì ướt nước hay dính bột.</p><p class="center">Miễn phí, hôm nay còn <b>${con()}</b> lượt.</p><div class="vbtns">${B('🏺 Vào sân', 'vao', 'green', con() < 1)}</div></div>`;
  }
  function start(ds) {
    re = 0; o = { ds, ph: 'nhin', at: performance.now(), t: performance.now(), x: C.X0, y: C.Y0, a: -Math.PI / 2, lac: 0, vet: [[C.X0, C.Y0]], ho: [], hoAt: 0, vung: 0, kq: null };
    $('#modalBody').innerHTML = `<h2>🏺 ĐẬP NIÊU ĐẤT</h2><canvas id="dnCv" width="${W * 2}" height="${H * 2}"></canvas><div class="dnB" id="dnB"><button class="btn" data-re="-1" aria-label="Rẽ trái">◀</button>${B('ĐẬP!', 'dap', 'green', true)}<button class="btn" data-re="1" aria-label="Rẽ phải">▶</button></div>`;
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  }
  function dap() { if (!o || o.ph !== 'mu') return; o.ph = 'cho'; o.vung = performance.now(); Sound.play('ban'); sendMsg({ t: 'dn_dap', x: Math.round(o.x), y: Math.round(o.y) }); }
  function hoTieng(t) { // bà con hô: nhìn niêu gần nhất theo hướng đang đi mà chỉ, bốn câu có một câu ghẹo
    if (t < o.hoAt) return; o.hoAt = t + 1050; let best = null; for (const [x, y] of o.ds) { const d = Math.hypot(x - o.x, y - o.y), g = Math.atan2(Math.sin(Math.atan2(y - o.y, x - o.x) - o.a), Math.cos(Math.atan2(y - o.y, x - o.x) - o.a)), s = d + Math.abs(g) * 120; if (!best || s < best.s) best = { s, d, g }; }
    let c = best.d < C.R * .8 ? 'dap' : best.g < -.22 ? 'trai' : best.g > .22 ? 'phai' : 'thang'; const gheo = Math.random() < .22; if (gheo) c = ['trai', 'phai', 'thang', 'dap'].filter((q) => q !== c)[Math.floor(Math.random() * 3)];
    const cau = { trai: ['Trái, trái!', 'Qua trái chút!', 'Quẹo trái đi!'], phai: ['Phải, phải!', 'Qua phải chút!', 'Quẹo phải đi!'], thang: ['Thẳng tới!', 'Đi tới đi!', 'Tới nữa!'], dap: ['Đập đi!', 'Đó đó, đập!', 'Ngay đó!'] }[c];
    const b = Math.random() < .5; o.ho.push({ s: cau[Math.floor(Math.random() * 3)], x: b ? 30 + Math.random() * 90 : W - 120 + Math.random() * 90, y: 60 + Math.random() * (H - 150), at: t, c: ['#ffe27a', '#9fe8ff', '#ffb0c8', '#c8ffb0'][Math.floor(Math.random() * 4)] }); Sound.play('pop', 200);
  }
  function nieu(g, x, y, vo, t, i) {
    const lac = Math.sin(t / 700 + i * 2) * 3; g.strokeStyle = '#7a4f2c'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 46); g.lineTo(x + lac, y - 16); g.stroke(); g.fillStyle = 'rgba(40,20,5,.28)'; g.beginPath(); g.ellipse(x, y + 25, 17, 5, 0, 0, 7); g.fill();
    if (vo) { g.fillStyle = '#b5623a'; for (let k = 0; k < 9; k++) { const a = k * .7, r = 16 + (k * 7) % 17; g.beginPath(); g.moveTo(x + Math.cos(a) * r, y + 8 + Math.sin(a) * r * .7); g.lineTo(x + Math.cos(a + .3) * (r + 8), y + 8 + Math.sin(a + .3) * (r + 8) * .7); g.lineTo(x + Math.cos(a + .5) * r, y + 12 + Math.sin(a + .5) * r * .7); g.fill(); } return; }
    g.save(); g.translate(x + lac, y); const m = g.createRadialGradient(-6, -5, 2, 0, 0, 21); m.addColorStop(0, '#e2945f'); m.addColorStop(1, '#94472a'); g.fillStyle = m; g.beginPath(); g.ellipse(0, 1, 19, 16, 0, 0, 7); g.fill(); g.strokeStyle = '#5e2a16'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#7e3a20'; g.beginPath(); g.ellipse(0, -13, 11, 4, 0, 0, 7); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,225,180,.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-15, 3); g.quadraticCurveTo(0, 9, 15, 3); g.stroke(); g.restore();
  }
  function nguoi(g, x, y, a, vung, t) { // nhìn từ sau lưng: áo đỏ, khăn bịt mắt, cây gậy
    const buoc = o.ph === 'mu' ? Math.sin(t / 90) * 3 : 0; g.fillStyle = 'rgba(40,20,5,.35)'; g.beginPath(); g.ellipse(x, y + 17, 14, 5, 0, 0, 7); g.fill(); g.fillStyle = '#2b2d42'; g.fillRect(x - 7, y + 6 + buoc, 5, 10 - buoc); g.fillRect(x + 2, y + 6 - buoc, 5, 10 + buoc);
    const q = vung ? Math.min(1, (t - vung) / 180) : 0, ga = a + (q ? -1.1 + q * 1.5 : .35); g.strokeStyle = '#8a5a30'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + Math.cos(a) * 6, y - 2 + Math.sin(a) * 4); g.lineTo(x + Math.cos(ga) * 34, y - 6 + Math.sin(ga) * 30); g.stroke();
    g.fillStyle = '#d62839'; g.beginPath(); g.roundRect(x - 10, y - 8, 20, 18, 7); g.fill(); g.fillStyle = '#f6d2ab'; g.beginPath(); g.arc(x, y - 15, 9.5, 0, 7); g.fill(); g.fillStyle = '#1d1a1a'; g.beginPath(); g.arc(x, y - 17, 9.8, Math.PI, 0); g.fill(); g.fillStyle = '#ffd23f'; g.fillRect(x - 10, y - 18, 20, 5);
  }
  function loop(t) {
    const cv = $('#dnCv'); if (!o || modalKind !== 'dapnieu' || !cv) { o = null; return; } const g = cv.getContext('2d'), dt = Math.min(.05, (t - o.t) / 1000); o.t = t; const u = t - o.at; g.setTransform(2, 0, 0, 2, 0, 0);
    if (o.ph === 'nhin' && u >= C.NHIN) { o.ph = 'mu'; o.hoAt = t + 500; const b = document.querySelector('[data-dn=dap]'); if (b) b.disabled = false; Sound.play('bao'); }
    if (o.ph === 'mu') { // bịt mắt thì đi hơi lạng
      o.lac += (Math.random() - .5) * dt * 9; o.lac *= 1 - dt * 1.2; o.a += (re * 1.7 + o.lac) * dt; o.x += Math.cos(o.a) * C.DI * dt; o.y += Math.sin(o.a) * C.DI * dt;
      const cx = Math.max(24, Math.min(W - 24, o.x)), cy = Math.max(40, Math.min(H - 24, o.y)); if (cx !== o.x || cy !== o.y) { o.x = cx; o.y = cy; } const v = o.vet[o.vet.length - 1]; if (Math.hypot(v[0] - o.x, v[1] - o.y) > 7) o.vet.push([o.x, o.y]); hoTieng(t);
      if (u > C.NHIN + C.GIAY * 1000) dap();
    }
    const san = g.createLinearGradient(0, 0, 0, H); san.addColorStop(0, '#d9b277'); san.addColorStop(1, '#c1935a'); g.fillStyle = san; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(120,75,35,.16)'; for (let i = 0; i < 46; i++) { g.beginPath(); g.ellipse((i * 137) % W, (i * 89) % H, 9 + i % 7, 3, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 24; i++) { const x = i * W / 23, c = ['#8a2f2f', '#2f5a7a', '#3f7a4a', '#a8742a'][i % 4]; g.fillStyle = c; g.beginPath(); g.roundRect(x - 11, 8, 22, 18, 7); g.fill(); g.fillStyle = '#e2ad7f'; g.beginPath(); g.arc(x, 9 + Math.sin(t / 200 + i) * 1.5, 7, 0, 7); g.fill(); }
    g.strokeStyle = '#6b4424'; g.lineWidth = 3; for (const y of [42, 124]) { g.beginPath(); g.moveTo(14, y); g.quadraticCurveTo(W / 2, y + 12, W - 14, y); g.stroke(); g.fillStyle = '#6b4424'; for (const x of [10, W - 16]) g.fillRect(x, y - 8, 6, 44); }
    o.ds.forEach(([x, y], i) => nieu(g, x, y, o.kq && o.kq.i === i && t - o.vung > 170, t, i));
    if (o.ph === 'xong') { g.strokeStyle = 'rgba(180,20,30,.75)'; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); o.vet.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.setLineDash([]); }
    nguoi(g, o.x, o.y, o.a, o.vung, t);
    if (o.ph === 'mu' || o.ph === 'cho') { // tối om, chỉ thấy mờ mờ dưới chân
      const m = Math.min(1, (u - C.NHIN) / 260), r = g.createRadialGradient(o.x, o.y, 14, o.x, o.y, 58); r.addColorStop(0, `rgba(16,8,20,${.35 * m})`); r.addColorStop(1, `rgba(16,8,20,${.998 * m})`); g.fillStyle = r; g.fillRect(0, 0, W, H);
      o.ho = o.ho.filter((h) => t - h.at < 1300); g.textAlign = 'center'; g.font = '900 19px "Segoe UI",sans-serif'; for (const h of o.ho) { const q = (t - h.at) / 1300; g.globalAlpha = 1 - q * q; g.fillStyle = h.c; g.fillText(h.s, Math.max(70, Math.min(W - 70, h.x)), h.y - q * 14); } g.globalAlpha = 1;
      const left = Math.max(0, C.GIAY - (u - C.NHIN) / 1000); g.fillStyle = '#ffe27a'; g.font = '900 17px "Segoe UI",sans-serif'; g.fillText(`${Math.ceil(left)} giây`, W / 2, H - 12);
    }
    if (o.ph === 'nhin') { g.textAlign = 'center'; g.font = '900 54px "Segoe UI",sans-serif'; g.lineWidth = 9; g.strokeStyle = '#5a1a10'; g.fillStyle = '#ffe27a'; const s = String(Math.ceil((C.NHIN - u) / 1000)); g.strokeText(s, W / 2, H / 2 + 60); g.fillText(s, W / 2, H / 2 + 60); }
    raf = requestAnimationFrame(loop);
  }
  function onMsg(m) {
    if (ME && m.con !== undefined) ME.dn = m.con; if (modalKind !== 'dapnieu') return; if (m.ds) return start(m.ds); if (!m.kq || !o) return; o.kq = m.kq; o.ph = 'xong';
    setTimeout(() => { const b = $('#dnB'), q = m.kq; if (!b) return; Sound.play(q.v ? 'win' : q.i >= 0 ? 'pop' : 'lose'); b.innerHTML = `<b class="${q.v ? 'gcW' : ''}">${q.i < 0 ? 'Hụt rồi! Cả sân cười ồ' : q.v ? `Trúng niêu có ${q.k}: +${sh(q.v)}` : `Trúng niêu có ${q.k}, ướt hết cả áo rồi!`.replace(q.k === 'nước' ? '' : ', ướt hết cả áo rồi', q.k === 'nước' ? '' : ', trắng cả mặt')}</b>${con() > 0 ? B(`Chơi lượt nữa (${con()})`, 'vao', 'green') : B('Hết lượt hôm nay', 've')}`; }, 350);
  }
  function open() { o = null; render(); }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-dn]'); if (!b) return; const a = b.dataset.dn; if (a === 'vao') { Sound.play('click'); sendMsg({ t: 'dn_vao' }); Analytics.log('dap_nieu', {}); } else if (a === 'dap') dap(); else if (a === 've') { o = null; render(); } });
  const tha = () => { re = 0; }; document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-re]'); if (b) { re = +b.dataset.re; e.preventDefault(); } }); for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, tha);
  const KEY = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
  addEventListener('keydown', (e) => { if (modalKind !== 'dapnieu' || !o) return; if (KEY[e.code]) re = KEY[e.code]; else if (e.code === 'Space') { if (!e.repeat) dap(); } else return; e.preventDefault(); e.stopPropagation(); }, true);
  addEventListener('keyup', (e) => { if (KEY[e.code] && KEY[e.code] === re) re = 0; }, true);
  return { open, onMsg };
})();
