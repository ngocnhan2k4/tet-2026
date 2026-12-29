'use strict';
/* GÀ CHIẾN: chuồng gà của mình, tập luyện, chọn đối thủ, xem trận. Kết quả do máy chủ tính (games/gachien.js), ở đây chỉ diễn lại. */
const GaChien = (() => {
  const C = S.GACHIEN, CS = [['da', 'Sức đá', '🦵'], ['nh', 'Nhanh', '💨'], ['be', 'Bền', '🛡️']]; let d = null, ten = '', mau = 0, tr = null, raf = 0;
  const B = (t, a, c = '', x = '', off = false) => `<button class="btn ${c}" data-gc="${a}" ${x} ${off ? 'disabled' : ''}>${t}</button>`, img = (c, z = 96) => `<canvas class="gcI" width="${z * 2}" height="${z * 2}" data-c="${c}"></canvas>`;
  const paint = () => document.querySelectorAll('#modalBody .gcI').forEach((c) => drawGa(c.getContext('2d'), +c.dataset.c, c.width, false));
  function render() {
    if (modalKind !== 'gachien' || tr) return; const box = $('#modalBody'), old = box.querySelector('.mscroll'), top = old ? old.scrollTop : 0; if (!d) { box.innerHTML = '<h2>🐓 GÀ CHIẾN</h2><p class="center">Đang tìm...</p>'; return; }
    const g = d.g, topH = d.top.length ? `<h4>🏆 Gà mạnh nhất chợ</h4>${d.top.map((q, i) => `<div class="row ${q.me ? 'me' : ''}"><span>${i + 1}. <b>${esc(q.n)}</b> <small>của ${esc(q.own)}</small></span><b>${q.pts}</b></div>`).join('')}` : '';
    if (!g) box.innerHTML = `<h2>🐓 GÀ CHIẾN</h2><div class="mscroll"><p>Nuôi một chú gà, mỗi ngày cho tập ${C.TAP} lượt rồi đem so tài lấy điểm. Đấu được cả với gà của người đang vắng. Không cược tiền.</p><div class="gcM">${C.MAU.map((n, i) => `<button data-gc="mau" data-i="${i}" class="${i === mau ? 'on' : ''}">${img(i)}<span>${n}</span></button>`).join('')}</div><input id="gcT" type="text" maxlength="${C.TEN}" placeholder="Tên gà, ví dụ Tía Lửa" value="${esc(ten)}" aria-label="Tên gà"><div class="vbtns">${B(`🐓 Mua gà con, ${sh(C.GIA)}`, 'nuoi', 'green')}</div>${topH}</div>`;
    else box.innerHTML = `<h2>🐓 ${esc(g.n)}</h2><div class="mscroll"><div class="gcH">${img(g.c, 130)}<div><p><b class="gcP">${g.pts} điểm</b> · thắng ${g.w}, thua ${g.l}</p>${CS.map(([k, n, i]) => `<div class="gcS"><span>${i} ${n}</span><i><u style="width:${g[k] / C.MAX * 100}%"></u></i><b>${g[k]}</b>${B('Tập', 'tap', 'sm green', `data-k="${k}"`, g.tap >= C.TAP || g[k] >= C.MAX)}</div>`).join('')}<p class="sub3">Còn ${C.TAP - g.tap} lượt tập hôm nay, mỗi lượt ${sh(C.TAP_GIA)} tiền thóc.</p></div></div>
      <h4>⚔️ Đối thủ <small>còn ${C.DAU - g.dau} trận hôm nay, thắng được ${sh(C.THUONG)}</small></h4>${d.ds.map((q) => `<div class="row gcR">${img(q.c, 44)}<span><b>${esc(q.n)}</b><small>của ${esc(q.own)} · ${q.pts} điểm · đá ${q.da}, nhanh ${q.nh}, bền ${q.be}</small></span>${B('Đấu', 'dau', 'sm green', `data-id="${esc(q.id)}"`, g.dau >= C.DAU)}</div>`).join('')}
      ${g.log.length ? `<h4>📜 Lúc bạn vắng</h4>${g.log.map((x) => `<div class="row"><span>${esc(x.n)} tới thách đấu</span><b class="${x.w ? 'gcW' : 'gcL'}">${x.w ? 'gà nhà thắng' : 'gà nhà thua'}</b></div>`).join('')}` : ''}${topH}</div>`;
    paint(); const z = box.querySelector('.mscroll'); if (z) z.scrollTop = top; const t = $('#gcT'); if (t) t.addEventListener('input', () => { ten = t.value; });
  }
  /* ---- xem trận ---- */
  function show(m) {
    tr = { ...m, i: -1, at: performance.now(), hp: [60 + m.me.be * 3, 60 + m.foe.be * 3], fx: [], end: 0 }; tr.max = [...tr.hp]; cancelAnimationFrame(raf);
    $('#modalBody').innerHTML = `<h2>⚔️ ${esc(m.me.n)} gặp ${esc(m.foe.n)}</h2><canvas id="gcCv" width="1120" height="560"></canvas><div class="vbtns" id="gcB">${B('Xem kết quả luôn', 'nhanh')}</div>`; loop();
  }
  const STEP = 380;
  function next() { // sang đòn kế tiếp
    tr.i++; const h = tr.hits[tr.i]; if (!h) { finish(); return; } const [s, dm, cr] = h; tr.hp[1 - s] = Math.max(0, tr.hp[1 - s] - dm); tr.fx.push({ s: 1 - s, txt: dm ? (cr ? `Cựa! ${dm}` : String(dm)) : 'hụt', cr, miss: !dm, at: performance.now() }); if (tr.fx.length > 6) tr.fx.shift(); Sound.play(dm ? 'dice' : 'miss', 60);
  }
  function finish() { if (tr.end) return; tr.end = performance.now(); Sound.play(tr.won ? 'win' : 'lose'); $('#gcB').innerHTML = `<b class="${tr.won ? 'gcW' : 'gcL'}">${tr.won ? 'THẮNG' : 'THUA'} · ${tr.d >= 0 ? '+' : ''}${tr.d} điểm${tr.tien ? ` · +${sh(tr.tien)}` : ''}</b>${B('Về chuồng', 've', 'green')}`; }
  function loop() {
    const f = (t) => {
      if (!tr || modalKind !== 'gachien' || !$('#gcCv')) { tr = null; return; } const c = $('#gcCv'), g = c.getContext('2d'), W = 1120, H = 560; if (!tr.end && t - tr.at > STEP) { tr.at = t; next(); }
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#5a1a10'); sky.addColorStop(.62, '#a8481c'); g.fillStyle = sky; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.fillStyle = ['#3a1208', '#4a1a0c', '#2c0e08'][i % 3]; const x = i * 46 - 20, y = 238 + (i * 37 % 26); g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillRect(x - 32, y + 20, 64, 90); } // khán giả
      g.fillStyle = '#d9a45a'; g.beginPath(); g.ellipse(W / 2, 460, 540, 128, 0, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#7a3a12'; g.stroke(); g.fillStyle = 'rgba(255,230,170,.3)'; g.beginPath(); g.ellipse(W / 2, 450, 400, 84, 0, 0, 7); g.fill();
      const h = tr.hits[tr.i], u = Math.min(1, (t - tr.at) / STEP), z = 300; for (const s of [0, 1]) {
        const o = [tr.me, tr.foe][s], hit = !tr.end && h && h[0] === s, hurt = !tr.end && h && h[0] !== s && h[1], dir = s ? -1 : 1, lose = tr.end && (tr.won ? 1 : 0) === s, jump = hit ? Math.sin(u * Math.PI) : 0, bx = W / 2 - dir * 215 + dir * jump * 150 - (hurt ? dir * Math.sin(u * Math.PI) * 30 : 0), by = 440 - jump * 90 - (tr.end && !lose ? Math.abs(Math.sin(t / 160)) * 26 : Math.abs(Math.sin(t / 210 + s)) * 7);
        g.save(); g.fillStyle = 'rgba(60,20,0,.35)'; g.beginPath(); g.ellipse(bx, 462, 90 - jump * 30, 15, 0, 0, 7); g.fill(); g.translate(bx, by); if (hit) g.rotate(-dir * jump * .35); if (lose) { const q = Math.min(1, (t - tr.end) / 500); g.translate(dir * q * 60, -q * 46); g.rotate(-dir * q * 1.45); } if (hurt && u < .5) g.filter = 'brightness(1.7)'; g.translate(-z / 2, -z * .88); drawGa(g, o.c, z, !!s); g.restore();
        const x0 = s ? W - 430 : 30; g.fillStyle = 'rgba(30,6,4,.75)'; g.beginPath(); g.roundRect(x0, 24, 400, 78, 14); g.fill(); g.fillStyle = '#ffe9b0'; g.font = '800 28px "Segoe UI",sans-serif'; g.textAlign = s ? 'right' : 'left'; g.fillText(o.n, s ? x0 + 384 : x0 + 16, 58, 368); g.fillStyle = '#4a1a10'; g.fillRect(x0 + 16, 72, 368, 18); const r = tr.hp[s] / tr.max[s]; g.fillStyle = r > .5 ? '#4ad06a' : r > .22 ? '#ffc21e' : '#ff4a3a'; g.fillRect(s ? x0 + 384 - 368 * r : x0 + 16, 72, 368 * r, 18);
      }
      g.textAlign = 'center'; tr.fx = tr.fx.filter((e) => t - e.at < 900); for (const e of tr.fx) { const q = (t - e.at) / 900, x = W / 2 + (e.s ? 215 : -215), y = 210 - q * 70; g.globalAlpha = 1 - q * q; g.font = `900 ${e.cr ? 58 : e.miss ? 34 : 46}px "Segoe UI",sans-serif`; g.lineWidth = 9; g.strokeStyle = '#3a0a04'; g.lineJoin = 'round'; g.strokeText(e.txt, x, y); g.fillStyle = e.miss ? '#d8d8d8' : e.cr ? '#ffd23f' : '#fff'; g.fillText(e.txt, x, y); } g.globalAlpha = 1;
      raf = requestAnimationFrame(f);
    }; raf = requestAnimationFrame(f);
  }
  function onMsg(m) { d = m; if (m.tran && modalKind === 'gachien') show(m.tran); else render(); }
  function open() { tr = null; render(); sendMsg({ t: 'gc_xem' }); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-gc]'); if (!b) return; const a = b.dataset.gc; Sound.play('click');
    if (a === 'mau') { mau = +b.dataset.i; render(); } else if (a === 'nuoi') { if (ten.trim().length < 2) return $('#gcT').focus(); sendMsg({ t: 'gc_nuoi', n: ten, c: mau }); Analytics.log('ga_chien', { act: 'nuoi' }); } else if (a === 'tap') sendMsg({ t: 'gc_tap', k: b.dataset.k }); else if (a === 'dau') sendMsg({ t: 'gc_dau', id: b.dataset.id });
    else if (a === 'nhanh' && tr) { while (!tr.end) next(); } else if (a === 've') { tr = null; render(); }
  });
  return { open, onMsg };
})();
