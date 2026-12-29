'use strict';
/* CỜ CARO: vẽ như chơi trên giấy ô ly, X mực đỏ, O mực xanh. Luật ở caro-rules.js, máy chủ giữ ván (games/caro.js). */
const Caro = (() => {
  const N = CARO.N, Z = 40, PAD = 14, btn = (t, a, c = '', d = '') => `<button class="btn ${c}" data-caro="${a}" ${d}>${t}</button>`;
  let o = null, had = null, seen = -1, at = 0, mark = -1, hover = -1, raf = 0, key = '';
  const mineTurn = () => o && o.ph === 'play' && o.turn === o.s, who = (s) => (s === o.s ? 'Bạn' : esc(o.foe));
  function sign(g, k, x, y, q, a = 1) { // q: nét vẽ tới đâu (0..1)
    g.save(); g.translate(x, y); g.globalAlpha = a; g.lineCap = 'round'; g.lineWidth = 4.6; const r = 11.5;
    if (k === 1) { g.strokeStyle = '#d3202c'; g.beginPath(); const u = Math.min(1, q * 2), v = Math.max(0, q * 2 - 1); g.moveTo(-r, -r + 1); g.quadraticCurveTo(-1, -2, -r + 2 * r * u, -r + 1 + 2 * r * u); if (v) { g.moveTo(r, -r); g.quadraticCurveTo(1, 1, r - 2 * r * v, -r + 2 * r * v); } g.stroke(); }
    else { g.strokeStyle = '#1d5fc4'; g.beginPath(); g.ellipse(0, 0, r + 1, r - .5, -.25, -1.9, -1.9 + q * 6.6); g.stroke(); }
    g.restore();
  }
  function draw() {
    const c = $('#crCv'); if (!c || !o || o.ph === 'wait') return; const g = c.getContext('2d'), W = N * Z + PAD * 2, k = c.width / W, t = Math.min(1, (performance.now() - at) / 260);
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fffaf0'; g.fillRect(0, 0, W, W);
    g.lineWidth = 1; g.strokeStyle = 'rgba(80,130,190,.18)'; g.beginPath(); for (let i = 0; i <= N * 4; i++) { const p = PAD + i * Z / 4; g.moveTo(p, PAD); g.lineTo(p, W - PAD); g.moveTo(PAD, p); g.lineTo(W - PAD, p); } g.stroke();
    g.strokeStyle = 'rgba(60,110,175,.62)'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i <= N; i++) { const p = PAD + i * Z; g.moveTo(p, PAD); g.lineTo(p, W - PAD); g.moveTo(PAD, p); g.lineTo(W - PAD, p); } g.stroke();
    const xy = (i) => [PAD + (i % N + .5) * Z, PAD + (((i / N) | 0) + .5) * Z];
    if (o.last >= 0) { const [x, y] = xy(o.last); g.fillStyle = 'rgba(255,205,60,.5)'; g.fillRect(x - Z / 2 + 1, y - Z / 2 + 1, Z - 2, Z - 2); }
    for (let i = 0; i < o.b.length; i++) if (o.b[i] !== '0') { const [x, y] = xy(i); sign(g, +o.b[i], x, y, i === o.last ? t : 1); }
    const ghost = mark >= 0 ? mark : hover; if (mineTurn() && ghost >= 0 && o.b[ghost] === '0') { const [x, y] = xy(ghost); sign(g, o.s + 1, x, y, 1, mark >= 0 ? .6 : .3); if (mark >= 0) { g.strokeStyle = '#2aa84a'; g.lineWidth = 3; g.strokeRect(x - Z / 2 + 2, y - Z / 2 + 2, Z - 4, Z - 4); } }
    if (o.line) { const a = xy(o.line[0]), b = xy(o.line[o.line.length - 1]), q = Math.min(1, Math.max(0, (performance.now() - at - 260) / 450)); g.strokeStyle = 'rgba(42,168,74,.85)'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); g.stroke(); }
  }
  function loop() { cancelAnimationFrame(raf); const f = () => { if (modalKind !== 'caro') return; draw(); if (performance.now() - at < 900) raf = requestAnimationFrame(f); }; f(); }
  const cell = (e) => { const r = $('#crCv').getBoundingClientRect(), W = N * Z + PAD * 2, x = Math.floor(((e.clientX - r.left) / r.width * W - PAD) / Z), y = Math.floor(((e.clientY - r.top) / r.height * W - PAD) / Z); return x < 0 || y < 0 || x >= N || y >= N ? -1 : y * N + x; };
  function render() {
    if (modalKind !== 'caro') return; const body = $('#modalBody');
    if (!o || o.ph === 'wait') { const k2 = o ? 'w' + o.left : 'none'; if (k2 === key) return; key = k2; body.innerHTML = `<h2>❌⭕ CỜ CARO</h2><p class="center">${o ? `Đang chờ người vào bàn... còn ${o.left} giây` : 'Ván đã xong.'}</p><div class="vbtns">${o ? btn('Thôi không chờ', 'thoi') : btn('Chơi ván khác', 'lai', 'green')}</div>`; return; }
    if (!$('#crCv')) { body.innerHTML = '<div class="ngBox"><canvas id="crCv" width="1000" height="1000" aria-label="Bàn cờ caro"></canvas><div class="ngSide" id="crSide"></div></div>'; key = ''; }
    const k2 = [o.i, o.n, o.turn, o.left, o.win, o.ph, mark].join('|'); if (k2 === key) return; key = k2;
    const side = (s) => `<div class="crP ${o.ph === 'play' && o.turn === s ? 'on' : ''}"><i class="cr${s + 1}">${s ? '⭕' : '❌'}</i><b>${who(s)}</b><span>${o.ph === 'play' && o.turn === s ? o.left + 's' : ''}</span></div>`;
    $('#crSide').innerHTML = `<h2>❌⭕ CỜ CARO</h2>${side(0)}${side(1)}<p class="crSay">${o.ph === 'end' ? (o.win > 0 ? '🎉 <b>Bạn thắng!</b>' : o.win < 0 ? 'Bạn thua ván này, phục thù không?' : 'Hoà, kín bàn rồi!') : mineTurn() ? (mark >= 0 ? '<b>Chạm lần nữa để đánh</b>' : '<b>Tới lượt bạn!</b>') : `${esc(o.foe)} đang nghĩ...`}</p><p class="sub3">Năm quân liền, ngang dọc hay chéo, là thắng.</p><div class="vbtns">${o.ph === 'end' ? btn('Ván nữa', 'lai', 'green') : btn('Xin thua', 'thoi', '', 'data-sure="Thua thật hả?"')}</div>`;
    loop();
  }
  function onState() {
    o = ME && ME.caro; const id = o ? o.i + o.ph : null;
    if (o && o.ph !== 'wait' && o.i + '|' + o.n !== seen) { if (o.n && typeof seen === 'string' && seen.split('|')[0] === String(o.i) && modalKind === 'caro') Sound.play('click', 60); seen = o.i + '|' + o.n; at = performance.now(); mark = -1; }
    if (o && o.ph === 'play' && had !== id) { key = ''; if (!window.BANCA_ON) openModal('caro'); }
    if (o && o.ph === 'end' && had !== id && had === o.i + 'play') setTimeout(() => Sound.play(o && o.win > 0 ? 'win' : 'lose'), 500);
    had = id; render();
    const p = o && o.ph !== 'end' && modalKind !== 'caro'; $('#crChip').classList.toggle('hidden', !p); setHTML($('#crChip'), p ? btn(o.ph === 'wait' ? `❌⭕ Chờ người vào bàn, ${o.left}s` : mineTurn() ? '❌⭕ Tới lượt bạn đánh caro' : '❌⭕ Mở bàn cờ caro', 'mo', 'sm green') : '');
  }
  function open() { key = ''; $('#modalBody').innerHTML = ''; render(); loop(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-caro]'); if (!b) return; const a = b.dataset.caro;
    if (b.dataset.sure && !b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = b.dataset.sure; return; } Sound.play('click');
    if (a === 'may') sendMsg({ t: 'cr_bot', lv: +b.dataset.i }); else if (a === 'ban') { sendMsg({ t: 'cr_mo' }); closeModal(); } else if (a === 'vao') sendMsg({ t: 'cr_vao', i: +b.dataset.i });
    else if (a === 'mo') openModal('caro'); else if (a === 'thoi') { sendMsg({ t: 'cr_thoi' }); closeModal(); } else if (a === 'lai') { const lv = o ? o.lv : -1; if (o) sendMsg({ t: 'cr_thoi' }); if (lv >= 0) sendMsg({ t: 'cr_bot', lv }); else { Hoi.show('caro'); } }
  });
  $('#modalBody').addEventListener('pointerdown', (e) => {
    if (e.target.id !== 'crCv' || !mineTurn()) return; const c = cell(e); if (c < 0 || o.b[c] !== '0') return;
    if (e.pointerType !== 'mouse' && mark !== c) { mark = c; key = ''; return render(); } // ngón tay to hơn ô: chạm lần đầu để ngắm, lần hai mới đánh
    sendMsg({ t: 'cr_go', c }); mark = -1;
  });
  $('#modalBody').addEventListener('pointermove', (e) => { if (e.target.id !== 'crCv' || e.pointerType !== 'mouse') return; const c = cell(e); if (c !== hover) { hover = c; draw(); } });
  function tabHTML() {
    const wait = ((st && st.caro) || []).filter((g) => !(o && o.i === g.i));
    return `<p>Bàn 15 × 15, thay phiên đánh X và O. Ai có năm quân liền trước là thắng. Không cược tiền.</p>${o && o.ph !== 'end' ? `<div class="vbtns">${btn('❌⭕ Về bàn của bạn', 'mo', 'green')}</div>` : `<h4>Đánh với bạn</h4><div class="vbtns">${wait.map((g) => btn(`Vào bàn của ${esc(g.n)}`, 'vao', 'green', `data-i="${g.i}"`)).join('')}${btn('Mở bàn chờ người vào', 'ban')}</div><h4>Đánh với máy</h4><div class="vbtns">${S.CARO.BOTS.map((b, i) => btn(`${b.name} · ${['dễ', 'vừa', 'khó'][i]}`, 'may', i === 1 ? 'green' : '', `data-i="${i}"`)).join('')}</div><p class="note12">Thắng máy mức vừa trở lên: ván đầu mỗi ngày thưởng ${fmt(S.CARO.reward)}. Bạn đã thắng ${ME.prog.stats.caroWins || 0} ván.</p>`}`;
  }
  return { open, onState, tabHTML };
})();
