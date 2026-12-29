'use strict';
/* CỜ CÁ NGỰA: bàn cờ vẽ bằng canvas, ngựa nhảy từng ô. Luật ở ngua-rules.js, ván do máy chủ giữ (games/ngua.js). */
const Ngua = (() => {
  const N = NGUA, C = S.NGUA, Q = 40, TAU = Math.PI * 2;
  const COL = [['#ff6a5a', '#d3202c', '#7a0a14'], ['#ffe27a', '#f0a81e', '#8a5200'], ['#8aea8a', '#1f9a4a', '#0a4a24'], ['#8ac8ff', '#2a6ad0', '#0e2c6a']];
  const rot = (x, y, q) => { let a = x - 7, b = y - 7; for (let i = 0; i < q; i++) [a, b] = [-b, a]; return [(a + 7.5) * Q, (b + 7.5) * Q]; };
  const ARM = []; for (let y = 14; y >= 8; y--) ARM.push([6, y]); for (let x = 5; x >= 0; x--) ARM.push([x, 8]); ARM.push([0, 7]);
  const PEN = [[1.6, 10.6], [3.4, 10.6], [1.6, 12.4], [3.4, 12.4]];
  // toạ độ: q là góc đang nhìn của nhà đó (0: phía mình ngồi)
  const xy = (q, p, k) => { if (p < 0) return rot(PEN[k][0], PEN[k][1], q); if (p < N.RING) { const c = (q * 14 + p) % 56, a = ARM[c % 14]; return rot(a[0], a[1], c / 14 | 0); } return rot(7, 13 - (p - N.RING), q); };
  const HORSE = new Path2D('M24 40 L-26 40 C-32 40 -33 33 -28 29 L-19 25 C-24 6 -20 -9 -9 -21 L-13 -40 L0 -31 C16 -31 28 -18 35 -1 C39 8 35 16 27 14 L12 8 C9 12 12 19 19 25 L27 29 C32 33 31 40 24 40 Z'), MANE = new Path2D('M-9 -23 C-24 -14 -30 6 -25 24 M-4 -25 C-17 -14 -22 4 -17 22');
  let o = null, h = null, hops = [], seen = -1, die = { v: 6, t: 9 }, raf = 0, last = 0, board = null, had = '', htmlKey = '', conf = [];
  const view = (s) => (s - Math.max(0, o.s) + 4) % 4;

  function paintBoard() { // nền bàn vẽ một lần, xoay theo chỗ ngồi
    const c = document.createElement('canvas'); c.width = c.height = 1200; const x = c.getContext('2d'); x.scale(2, 2);
    const w = x.createLinearGradient(0, 0, 600, 600); w.addColorStop(0, '#f7e2b4'); w.addColorStop(1, '#dcb070'); x.fillStyle = w; x.fillRect(0, 0, 600, 600);
    x.strokeStyle = 'rgba(120,70,20,.12)'; x.lineWidth = 2; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(0, i * 24 + 6); x.bezierCurveTo(200, i * 24 - 8, 400, i * 24 + 20, 600, i * 24 + 4); x.stroke(); }
    x.strokeStyle = '#8a1420'; x.lineWidth = 10; x.strokeRect(5, 5, 590, 590); x.strokeStyle = '#ffd23f'; x.lineWidth = 3; x.strokeRect(12, 12, 576, 576);
    for (let s = 0; s < 4; s++) {
      const q = view(s), [a, b, d] = COL[s], [cx, cy] = rot(2.5, 11.5, q);
      const g = x.createRadialGradient(cx, cy, 20, cx, cy, 130); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.roundRect(cx - 104, cy - 104, 208, 208, 24); x.fill(); x.strokeStyle = d; x.lineWidth = 4; x.stroke();
      x.fillStyle = 'rgba(255,250,235,.92)'; x.beginPath(); x.arc(cx, cy, 82, 0, TAU); x.fill(); x.strokeStyle = d; x.lineWidth = 3; x.stroke();
      for (let k = 0; k < C.HORSES; k++) { const [px, py] = xy(q, -1, k); x.fillStyle = a; x.beginPath(); x.arc(px, py, 25, 0, TAU); x.fill(); x.lineWidth = 2.5; x.stroke(); }
      for (let p = N.RING; p <= N.TOP; p++) { const [px, py] = xy(q, p); x.fillStyle = b; x.beginPath(); x.roundRect(px - 17, py - 17, 34, 34, 7); x.fill(); x.strokeStyle = d; x.lineWidth = 2; x.stroke(); x.fillStyle = '#fff'; x.font = '900 19px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(p - N.RING + 1, px, py + 1); }
    }
    for (let i = 0; i < 56; i++) { const a = ARM[i % 14], [px, py] = rot(a[0], a[1], i / 14 | 0), start = i % 14 === 0, s = (((i / 14 | 0) + Math.max(0, o.s)) % 4); x.fillStyle = start ? COL[s][1] : '#fffaf0'; x.beginPath(); x.arc(px, py, 17, 0, TAU); x.fill(); x.strokeStyle = start ? COL[s][2] : '#a8743a'; x.lineWidth = start ? 3 : 2; x.stroke(); if (start) { x.fillStyle = '#fff'; x.font = '900 17px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★', px, py + 1); } }
    x.fillStyle = '#d3202c'; x.beginPath(); x.arc(300, 300, 19, 0, TAU); x.fill(); x.fillStyle = '#ffe27a'; x.font = '900 18px "Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', 300, 301);
    return c;
  }
  function horse(g, s, x, y, z, face, glow, t) {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,20,10,.35)'; g.beginPath(); g.ellipse(0, 19 * z, 17 * z, 6 * z, 0, 0, TAU); g.fill();
    if (glow) { g.strokeStyle = `rgba(255,255,255,${.6 + Math.sin(t * 7) * .4})`; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 25 + Math.sin(t * 7) * 2, 0, TAU); g.stroke(); g.strokeStyle = COL[s][1]; g.lineWidth = 2; g.stroke(); }
    g.scale(.52 * z * face, .52 * z); g.translate(0, -5); const q = g.createLinearGradient(-20, -40, 20, 40); q.addColorStop(0, COL[s][0]); q.addColorStop(.55, COL[s][1]); q.addColorStop(1, COL[s][2]);
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 9; g.stroke(HORSE); g.strokeStyle = COL[s][2]; g.lineWidth = 5; g.stroke(HORSE); g.fillStyle = q; g.fill(HORSE); g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 4; g.stroke(MANE);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(12, -12, 5.6, 0, TAU); g.fill(); g.fillStyle = '#1a0a08'; g.beginPath(); g.arc(13.4, -11.4, 3, 0, TAU); g.fill(); g.strokeStyle = '#ffe27a'; g.lineWidth = 3; g.beginPath(); g.moveTo(22, -18); g.lineTo(16, 9); g.moveTo(-26, 33); g.lineTo(25, 33); g.stroke(); g.restore();
  }
  function drawDie(g, v, z) { // xí ngầu: mặt 1 và 4 chấm đỏ
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-z, -z, z * 2, z * 2, z * .4); g.fill(); g.strokeStyle = '#c9a56a'; g.lineWidth = z * .09; g.stroke();
    const D = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
    g.fillStyle = v === 1 || v === 4 ? '#d3202c' : '#1c1c24'; for (const [a, b] of D) { g.beginPath(); g.arc(a * z * .5, b * z * .5, z * (v === 1 ? .3 : .17), 0, TAU); g.fill(); }
  }
  function frame(ts) {
    raf = 0; const cv = $('#ngCv'); if (modalKind !== 'ngua' || !cv || !o || !h) return; raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (ts - last) / 1000 || 0), t = ts / 1000, px = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * px); last = ts; if (!w) return;
    if (cv.width !== w) cv.width = cv.height = w; const g = cv.getContext('2d'); g.setTransform(w / 600, 0, 0, w / 600, 0, 0); g.drawImage(board, 0, 0, 600, 600);
    if (o.ph === 'play') { const [cx, cy] = rot(2.5, 11.5, view(o.turn)); g.strokeStyle = '#fff'; g.lineWidth = 7; g.setLineDash([18, 12]); g.lineDashOffset = -t * 40; g.beginPath(); g.roundRect(cx - 104, cy - 104, 208, 208, 24); g.stroke(); g.setLineDash([]); }
    for (let s = 0; s < 4; s++) { const q = view(s), [cx, cy] = rot(2.5, 11.5, q), x = o.seats[s], name = (s === o.s ? 'BẠN' : x.n) + (x.m === 2 ? ' 💤' : x.m === 3 ? ' 📴' : ''), up = cy < 300; g.font = '900 21px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = COL[s][2]; const ty = up ? cy - 92 : cy + 92; g.strokeText(name, cx, ty, 196); g.fillStyle = '#fff'; g.fillText(name, cx, ty, 196); }
    // ngựa: con đang nhảy vẽ sau cùng
    const hop = hops[0]; if (hop) { hop.t += dt; if (hop.t >= hop.len) { h[hop.s][hop.k] = hop.to; if (hop.kick) h[hop.kick[0]][hop.kick[1]] = -1; hops.shift(); } }
    const can = o.ph === 'play' && o.turn === o.s && o.step === 'pick' && o.go && !hops.length ? N.moves(o.h, o.s, o.d) : [], list = [];
    for (let s = 0; s < 4; s++) for (let k = 0; k < C.HORSES; k++) { const [x, y] = xy(view(s), h[s][k], k); list.push([s, k, x, y]); }
    list.sort((a, b) => a[3] - b[3]); const mv = hops[0];
    for (const [s, k, x, y] of list) {
      if (mv && mv.s === s && mv.k === k) continue; if (mv && mv.kick && mv.kick[0] === s && mv.kick[1] === k && mv.t > mv.run) continue;
      const pick = s === o.s && can.includes(k); horse(g, s, x, y - (pick ? Math.abs(Math.sin(t * 5)) * 7 : 0), 1, x > 300 ? -1 : 1, pick, t);
    }
    if (mv) {
      const u = Math.min(1, mv.t / mv.run), n = mv.from < 0 ? 1 : mv.to - mv.from, i = Math.min(n - 1, Math.floor(u * n)), f = u * n - i, q = view(mv.s), a = xy(q, mv.from < 0 ? -1 : mv.from + i, mv.k), b = xy(q, mv.from < 0 ? 0 : mv.from + i + 1, mv.k), e = f * f * (3 - 2 * f);
      if (i !== mv.i) { mv.i = i; Sound.play('click', 40); } horse(g, mv.s, a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(Math.PI * Math.min(1, f)) * 20, 1.16, b[0] < a[0] ? -1 : 1, false, t);
      if (mv.kick && mv.t > mv.run) { const v = (mv.t - mv.run) / (mv.len - mv.run), [s, k] = mv.kick, A = xy(view(s), h[s][k], k), B2 = xy(view(s), -1, k); if (!mv.hit) { mv.hit = 1; Sound.play('no', 200); } g.save(); g.translate(A[0] + (B2[0] - A[0]) * v, A[1] + (B2[1] - A[1]) * v - Math.sin(v * Math.PI) * 120); g.rotate(v * TAU * 2); horse(g, s, 0, 0, 1.1, 1, false, t); g.restore(); }
    }
    if (o.ph === 'end' && !hops.length) { // pháo giấy
      if (conf.length < 90 && Math.random() < .7) conf.push([Math.random() * 600, -10, 60 + Math.random() * 120, Math.random() * 6, COL[Math.random() * 4 | 0][Math.random() * 2 | 0]]);
      for (const c of conf) { c[1] += c[2] * dt; if (c[1] > 610) c[1] = -10; g.save(); g.translate(c[0] + Math.sin(t * 2 + c[3]) * 14, c[1]); g.rotate(t * 3 + c[3]); g.fillStyle = c[4]; g.fillRect(-5, -3, 10, 6); g.restore(); }
      g.fillStyle = 'rgba(70,8,14,.88)'; g.beginPath(); g.roundRect(80, 236, 440, 128, 26); g.fill(); g.strokeStyle = '#ffd23f'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#ffe27a'; g.font = '900 38px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText(o.win === o.s ? 'BẠN VỀ ĐÍCH!' : `${o.seats[o.win].n} THẮNG`, 300, 284, 410); g.fillStyle = '#fff'; g.font = '700 20px "Segoe UI",sans-serif'; g.fillText(o.win === o.s ? 'Đủ ngựa lên chuồng đầu tiên' : 'Thua keo này ta bày keo khác', 300, 330, 410);
    }
    const dc = $('#ngDie canvas'); if (dc) { die.t += dt; const x = dc.getContext('2d'), roll = die.t < .55; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 120, 120); x.translate(60, 60 - (roll ? Math.abs(Math.sin(die.t * 17)) * 16 : 0)); if (roll) x.rotate(die.t * 15); drawDie(x, roll ? 1 + (ts / 60 | 0) % 6 : die.v, 38); }
  }
  function html() {
    if (!o) return `<h2>🐴 CỜ CÁ NGỰA</h2><p class="center">Bàn cờ đã xong.</p><div class="vbtns">${btn('Chơi ván khác', 'vao', 'green')}</div>`;
    if (o.ph === 'wait') return `<h2>🐴 CỜ CÁ NGỰA</h2><p class="center">Chờ thêm bạn, <b>${o.left}s</b> nữa bắt đầu. Thiếu người thì máy ngồi thế.</p><div class="ngWait">${[0, 1, 2, 3].map((i) => `<span class="${o.seats[i] ? 'on' : ''}">${o.seats[i] ? esc(o.seats[i].n) : 'Còn trống'}</span>`).join('')}</div><div class="vbtns">${o.host ? btn('▶ Bắt đầu luôn', 'batdau', 'green') : ''}${btn('Rời bàn', 'thoi', 'red')}</div>`;
    const my = o.ph === 'play' && o.turn === o.s, end = o.ph === 'end', x = o.seats[o.turn];
    const msg = end ? (o.win === o.s ? '🎉 Bạn thắng rồi!' : `${esc(o.seats[o.win].n)} về đích trước`) : o.auto ? 'Máy đang đánh thay bạn' : !my ? `Tới lượt <b>${esc(x.n)}</b>` : o.step === 'roll' ? `<b>Tới lượt bạn!</b> Đổ xí ngầu (${o.left}s)` : N.moves(o.h, o.s, o.d).length > 1 ? `Đổ được <b>${o.d}</b>, chạm con ngựa muốn đi (${o.left}s)` : `Đổ được <b>${o.d}</b>`;
    return `<div class="ngBox"><canvas id="ngCv" width="600" height="600" aria-label="Bàn cờ cá ngựa"></canvas><div class="ngSide"><h2>🐴 CỜ CÁ NGỰA</h2><p class="center" id="ngMsg">${msg}</p><button id="ngDie" class="${my && o.step === 'roll' && o.go || o.auto ? 'on' : ''}" data-ng="do" aria-label="Đổ xí ngầu"><canvas width="120" height="120"></canvas></button><p class="sub3 center">1 hoặc 6: ra ngựa và được đổ tiếp. Tới đúng ô có ngựa khác là đá về chuồng. Đưa ${C.HORSES} con lên bậc trên cùng trước là thắng.</p><div class="vbtns">${end ? btn('Chơi ván khác', 'vao', 'green') : btn('Rời bàn', 'thoi', 'red', 'data-sure="Chắc rời?"')}</div></div></div>`;
  }
  const btn = (l, a, c = '', d = '') => `<button class="btn ${c}" data-ng="${a}" ${d}>${l}</button>`;
  function render() {
    const k = html(); if (k === htmlKey && $('#modalBody').firstChild) return; const cv = $('#ngCv'), msg = $('#ngMsg');
    if (cv && msg && o && o.ph === 'play') { // chỉ thay chữ và nút, giữ nguyên bàn cờ đang vẽ
      const t = document.createElement('div'); t.innerHTML = k; msg.innerHTML = t.querySelector('#ngMsg').innerHTML; $('#ngDie').className = t.querySelector('#ngDie').className; htmlKey = k; return;
    }
    htmlKey = k; $('#modalBody').innerHTML = k; go();
  }
  const go = () => { if (!raf && $('#ngCv')) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  function sync() { // nhận nước mới: xếp hàng cho ngựa nhảy, lệch nhiều thì đặt lại cả bàn
    if (o.n === seen) return; const l = o.last, was = seen; seen = o.n;
    if (h && l && o.n === was + 1 && !document.hidden && modalKind === 'ngua') {
      if (l.k < 0) { die = { v: l.d, t: 0 }; Sound.play('pop', 80); }
      else { const run = (l.from < 0 ? 1 : l.to - l.from) * .115; hops.push({ ...l, t: 0, run, len: run + (l.kick ? .6 : .02), i: -1 }); if (hops.length > 3) { hops = []; h = o.h.map((a) => [...a]); } return; }
    } else { hops = []; h = o.h.map((a) => [...a]); if (o.d) die = { v: o.d, t: 9 }; }
  }
  function onState() {
    const p = ME.ngua || null, start = p && p.ph === 'play' && had !== 'play', fresh = p && p.ph === 'wait' && had !== 'wait' && had !== 'play'; o = p;
    if (start) { h = null; hops = []; seen = -1; conf = []; board = paintBoard(); htmlKey = ''; }
    if (p && p.ph !== 'wait') { if (!board) board = paintBoard(); sync(); }
    if (p && p.ph === 'end' && had === 'play' && p.win === p.s) Sound.play('win');
    if (!p) { h = null; hops = []; seen = -1; board = null; }
    had = p ? p.ph : ''; if ((start || fresh) && !window.BANCA_ON && modalKind !== 'ngua') openModal('ngua'); else if (modalKind === 'ngua') { render(); go(); }
    setHTML($('#ngChip'), p && modalKind !== 'ngua' && p.ph !== 'end' ? btn(p.ph === 'wait' ? `🐴 Bàn cá ngựa: ${p.seats.length}/4, còn ${p.left}s` : p.turn === p.s && p.step === 'roll' ? '🐴 Tới lượt bạn đổ xí ngầu' : '🐴 Mở bàn cờ cá ngựa', 'mo', 'sm green') : '');
  }
  function open() { htmlKey = ''; $('#modalBody').innerHTML = ''; if (o && o.ph !== 'wait') { hops = []; h = o.h.map((a) => [...a]); seen = o.n; } render(); go(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ng]'); if (!b || !joined) return; const a = b.dataset.ng; Sound.play('click');
    if (a === 'vao') { sendMsg({ t: 'ng_vao' }); Analytics.log('ngua', {}); } else if (a === 'batdau') sendMsg({ t: 'ng_batdau' }); else if (a === 'do') sendMsg({ t: 'ng_do' }); else if (a === 'mo') openModal('ngua'); else if (a === 'thoi') { sendMsg({ t: 'ng_thoi' }); closeModal(); }
  });
  $('#modalBody').addEventListener('pointerdown', (e) => {
    if (e.target.id !== 'ngCv' || !o || o.ph !== 'play' || o.turn !== o.s || o.step !== 'pick') return; const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 600, y = (e.clientY - r.top) / r.height * 600; let best = -1, d = 44;
    for (const k of N.moves(o.h, o.s, o.d)) { const [a, b] = xy(0, o.h[o.s][k], k), q = Math.hypot(a - x, b - y); if (q < d) { d = q; best = k; } } if (best >= 0) sendMsg({ t: 'ng_di', k: best });
  });
  addEventListener('keydown', (e) => { if (modalKind === 'ngua' && o && o.ph === 'play' && e.code === 'Space' && document.activeElement !== chatEl) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) sendMsg({ t: 'ng_do' }); } }, true);
  // tab trong bảng Vui hội
  function tabHTML() {
    const w = st && st.ngua; return `<p>Bốn người một bàn, mỗi người ${C.HORSES} con ngựa, ván chừng 5 phút. Đổ 1 hoặc 6 thì ngựa ra chuồng, đi trọn một vòng rồi leo lên bậc 6. Đi tới đúng ô có ngựa khác thì đá nó về chuồng, không được nhảy qua đầu ngựa.</p><p class="sub3">Không ăn tiền. Ván đầu tiên bạn thắng trong ngày được ${sh(C.reward)}. Thiếu người thì máy ngồi thế.</p>${w ? `<p class="center">🐴 Đang có bàn chờ: <b>${w.n}/4</b> người, còn ${w.left}s</p>` : ''}<div class="vbtns">${ME.ngua ? btn('🐴 Mở bàn đang chơi', 'mo', 'green') : btn(w ? '🐴 Vào bàn' : '🐴 Lập bàn mới', 'vao', 'green')}</div>`;
  }
  return { open, onState, tabHTML, dbg: () => ({ o, h, hops: hops.length, seen }) };
})();
