'use strict';
/* HỒ CÁ CẢNH: hồ riêng của mỗi người, vẽ bằng bộ tranh của sạp bắn cá. Máy chủ giữ cá, chỗ, tim (games/hoca.js). */
const HoCa = (() => {
  const C = S.HOCA, F = S.BANCA.FISH, W = 960, H = 540, TAU = Math.PI * 2, num = (n) => n.toLocaleString('vi-VN'), B = (t, a, c = '', x = '') => `<button class="btn sm ${c}" data-hc="${a}" ${x}>${t}</button>`;
  let ho = null, ds = [], tab = 'ho', muon = null, raf = 0, nen = null, nenKey = -1, boi = [], moi = [], tims = [], ten = null, last = 0;
  const seed = (i, k) => { const r = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return r - Math.floor(r); };
  function xep() { boi = ho.ca.map((k, i) => { const f = F[k], cu = boi[i] && boi[i].k === k ? boi[i] : null; return cu || { k, x: 120 + seed(i, k) * 720, dir: seed(i, k + 1) < .5 ? -1 : 1, y0: 130 + seed(i, k + 2) * 250, ph: seed(i, k + 3) * TAU, v: 26 + seed(i, k + 4) * 34, r: clamp(f.r * 1.15, 30, 74), dx: 0 }; }); }
  function paint() {
    if (modalKind !== 'hoca') return; const box = $('#modalBody'); if (!ho) { box.innerHTML = '<h2>🐠 HỒ CÁ</h2><p class="center">Đang múc nước...</p>'; return; } const s = ME.prog.stats, y = box.querySelector('.mscroll') ? box.querySelector('.mscroll').scrollTop : 0, m = ho.minh;
    let h = `<h2>🐠 HỒ CÁ ${m ? 'CỦA BẠN' : 'CỦA ' + esc(ho.n).toUpperCase()}</h2><div class="mscroll"><canvas id="hcCv" width="${W}" height="${H}" aria-label="Hồ cá"></canvas><p class="center hcTt">❤️ <b>${num(ho.tim)}</b> tim · 🐟 <b>${ho.ca.length}/${ho.mo}</b> con${m ? ` · 🎟️ <b>${num(s.caVe)}</b> phiếu` : ''}</p>`;
    if (!m) h += `<div class="vbtns">${B(ho.da ? '❤️ Đã thả tim hôm nay' : '🤍 Thả tim', 'tim', ho.da ? '' : 'green', ho.da || !ho.ca.length ? 'disabled' : '')}${B('🏠 Về hồ của tôi', 've')}</div>`;
    else {
      h += `<div class="vbtns">${B(ho.an ? '🍚 Cá no rồi, mai cho ăn tiếp' : `🍚 Cho ăn, +${ho.ca.length * C.AN} phiếu`, 'an', 'green', ho.an || !ho.ca.length ? 'disabled' : '')}${ho.mo < C.MAX ? B(`➕ Thêm chỗ, ${num(C.MO[ho.mo - C.O])} phiếu`, 'mo', '', s.caVe < C.MO[ho.mo - C.O] ? 'disabled' : '') : ''}${B(`🌊 ${BancaArt.sceneName(ho.canh)}`, 'canh', '', 'title="Đổi cảnh hồ"')}</div>`;
      h += `<div class="tabs mtabs">${[['ho', '🐟 Trong hồ'], ['tha', '➕ Rước cá mới'], ['top', '🏆 Hồ đẹp']].map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-hc="tab" data-k="${k}">${l}</button>`).join('')}</div>`;
      if (tab === 'ho') h += ho.ca.length ? `<div class="hcG">${ho.ca.map((k, i) => `<div><canvas width="150" height="96" data-n="${k}"></canvas><b>${F[k].name}</b>${B(`Thả về biển, +${num(Math.floor(S.hcGia(k) / 2))}`, 'vot', '', `data-i="${i}" data-k="${k}"`)}</div>`).join('')}</div>` : '<p class="center">Hồ còn trống. Bấm "Rước cá mới" để chọn con đầu tiên nhé!</p>';
      else if (tab === 'tha') { const co = F.map((f, k) => k).filter((k) => F[k].sp !== 'raid' && S.dexHas(s, k)).sort((a, b) => F[a].x - F[b].x); h += `<p class="center">Nuôi được những loài bạn đã hạ ở sạp bắn cá: ${co.length}/${F.filter((f) => f.sp !== 'raid').length} loài.</p>` + (co.length ? `<div class="hcG">${co.map((k) => `<div><canvas width="150" height="96" data-n="${k}"></canvas><b>${F[k].name}</b>${B(`🎟️ ${num(S.hcGia(k))}`, 'tha', 'green', `data-k="${k}" ${s.caVe < S.hcGia(k) || ho.ca.length >= ho.mo ? 'disabled' : ''}`)}</div>`).join('')}</div>` : `<div class="vbtns"><button class="btn green" data-msg='{"t":"v_go","to":"banca"}'>🐟 Ra sạp bắn cá</button></div>`); }
    }
    if (!m || tab === 'top') h += `<h4>🏆 Hồ được thương nhiều nhất</h4>${ds.length ? ds.map((q, i) => `<div class="row"><span>${['🥇', '🥈', '🥉'][i] || i + 1 + '.'} ${esc(q.n)} <small>${q.c} con</small></span><span>❤️ ${num(q.tim)} ${q.id === ho.id ? '' : B('Xem', 'xem', 'green', `data-id="${q.id}"`)}</span></div>`).join('') : '<p class="center">Chưa ai nuôi cá, bạn mở hàng đi!</p>'}<p class="note12">Mỗi ngày thả tim được ${C.CHO} hồ. Chủ hồ được ${C.TIM} phiếu mỗi tim, tối đa ${C.NHAN} tim có phiếu một ngày.</p>`;
    box.innerHTML = h + '</div>'; box.querySelector('.mscroll').scrollTop = y; box.querySelectorAll('.hcG canvas').forEach((c) => { const f = F[+c.dataset.n], x = c.getContext('2d'), z = Math.min(1.5, 38 / f.r); x.translate(75, 50); x.scale(z, z); BancaArt.draw(x, f.id, f.r, 1); }); chay();
  }
  function chay() {
    cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(function loop(ts) { const cv = $('#hcCv'); if (modalKind !== 'hoca' || !cv || !ho) return; const dt = Math.min(.05, (ts - last) / 1000); last = ts; ve(cv.getContext('2d'), ts / 1000, dt); raf = requestAnimationFrame(loop); });
  }
  function ve(g, t, dt) {
    if (nenKey !== ho.canh) { nenKey = ho.canh; nen = document.createElement('canvas'); nen.width = W; nen.height = H; BancaArt.back(nen.getContext('2d'), W, H, ho.canh); }
    g.drawImage(nen, 0, 0, W, H); BancaArt.ambient(g, W, H, t, dt, !!settings.low, ho.canh);
    moi = moi.filter((q) => { q.t += dt; q.y += (q.y < 420 ? 62 : 0) * dt; return !q.an && q.t < 9; });
    for (const b of [...boi].sort((a, c) => a.r - c.r)) { // đói thì bơi tới viên cám gần nhất
      let y = b.y0 + Math.sin(t * .5 + b.ph) * 46; const m = moi.filter((q) => q.t > .5).sort((a, c) => Math.hypot(a.x - b.x, a.y - (b.y || y)) - Math.hypot(c.x - b.x, c.y - (b.y || y)))[0], v = m ? 150 : b.v; b.y = b.y || y;
      if (m) { b.dir = m.x > b.x ? 1 : -1; if (Math.abs(m.x - b.x) > 6) b.x += b.dir * v * dt; b.y += clamp(m.y - b.y, -110 * dt, 110 * dt); if (Math.hypot(m.x - b.x, m.y - b.y) < b.r * .8 + 8) { m.an = 1; tims.push({ x: b.x, y: b.y - b.r, t: 0 }); } }
      else { b.x += b.dir * v * dt; if (b.x > W - b.r - 20) b.dir = -1; if (b.x < b.r + 20) b.dir = 1; b.y += (y - b.y) * Math.min(1, dt * 1.4); }
      b.dx += (b.dir - b.dx) * Math.min(1, dt * 5); const s = Math.abs(b.dx) < .12 ? .12 * Math.sign(b.dx || 1) : b.dx; g.save(); g.translate(b.x, b.y); g.scale(s, 1); g.rotate(Math.cos(t * .5 + b.ph) * .1); BancaArt.draw(g, F[b.k].id, b.r, t + b.ph); g.restore();
    }
    for (const q of moi) { g.fillStyle = '#e8b04a'; g.strokeStyle = '#7a4a10'; g.lineWidth = 1.5; g.beginPath(); g.arc(q.x + Math.sin(q.t * 3 + q.x) * 5, q.y, 5, 0, TAU); g.fill(); g.stroke(); }
    tims = tims.filter((q) => (q.t += dt) < 1.6); g.textAlign = 'center'; for (const q of tims) { g.globalAlpha = Math.min(1, 2 * (1.6 - q.t)); g.font = '30px "Segoe UI Emoji",sans-serif'; g.fillText('❤️', q.x + Math.sin(q.t * 5) * 8, q.y - q.t * 60); } g.globalAlpha = 1;
    if (ten && (ten.t += dt) < 2.4 && boi[ten.i]) { const b = boi[ten.i]; g.font = '900 22px "Segoe UI",sans-serif'; g.lineWidth = 5; g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,20,40,.85)'; g.fillStyle = '#ffe27a'; const y = Math.max(28, b.y - b.r - 14), x = clamp(b.x, 130, W - 130); g.strokeText(F[b.k].name, x, y); g.fillText(F[b.k].name, x, y); }
    if (!ho.ca.length) { g.font = '900 30px "Segoe UI",sans-serif'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,20,40,.8)'; g.fillStyle = '#fff'; g.strokeText('Hồ còn trống', W / 2, H / 2); g.fillText('Hồ còn trống', W / 2, H / 2); }
  }
  function open() { ho = null; boi = []; moi = []; tims = []; paint(); sendMsg(muon ? { t: 'hc_xem', id: muon } : { t: 'hc_xem' }); muon = null; }
  function onMsg(m) {
    if (!ME || !ME.prog) return; ME.prog.stats.caVe = m.ve; if (m.top) ds = m.top; if (!ho || ho.id !== m.ho.id) { boi = []; moi = []; } ho = m.ho; xep(); if (m.an) { for (let i = 0; i < 26; i++) moi.push({ x: 90 + Math.random() * 780, y: -10 - Math.random() * 90, t: 0 }); Sound.play('ach', 200); } if (m.them !== undefined) { Sound.play('coin'); tab = 'ho'; ten = { i: ho.ca.length - 1, t: 0 }; } if (m.tim) { for (let i = 0; i < 9; i++) tims.push({ x: 200 + Math.random() * 560, y: 220 + Math.random() * 240, t: -Math.random() * .5 }); Sound.play('pop'); } paint();
  }
  document.addEventListener('click', (e) => {
    const cv = e.target.closest && e.target.closest('#hcCv'); if (cv && ho) { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; let i = -1, d = 1e9; boi.forEach((b, j) => { const z = Math.hypot(b.x - x, b.y - y) - b.r; if (z < 14 && z < d) { d = z; i = j; } }); if (i >= 0) { ten = { i, t: 0 }; Sound.play('pop'); } return; }
    const b = e.target.closest && e.target.closest('[data-hc]'); if (!b || b.disabled) return; const a = b.dataset.hc; Sound.play('click');
    if (a === 'mo_hc') { muon = b.dataset.id || null; if (window.BANCA_ON) Banca.hide(); openModal('hoca'); } else if (modalKind !== 'hoca' || !ho) return; else if (a === 'tab') { tab = b.dataset.k; paint(); } else if (a === 'xem') sendMsg({ t: 'hc_xem', id: b.dataset.id }); else if (a === 've') { tab = 'ho'; sendMsg({ t: 'hc_xem' }); }
    else if (a === 'canh') sendMsg({ t: 'hc_canh', c: (ho.canh + 1) % S.BANCA.SCENES }); else if (a === 'tha') sendMsg({ t: 'hc_tha', k: +b.dataset.k }); else if (a === 'vot') { if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Thả thật nhé?'; return; } b.disabled = true; sendMsg({ t: 'hc_vot', i: +b.dataset.i, k: +b.dataset.k }); }
    else if (a === 'tim') sendMsg({ t: 'hc_tim', id: ho.id }); else if (a === 'an' || a === 'mo') sendMsg({ t: 'hc_' + a });
  });
  return { open, onMsg, laiMang() { if (modalKind === 'hoca' && !ho) sendMsg({ t: 'hc_xem' }); }, nut: (id, label = '🐠 Hồ cá') => `<button class="btn" data-hc="mo_hc" ${id ? `data-id="${id}"` : ''}>${label}</button>` };
})();
