'use strict';
/* CỜ TƯỚNG: bàn gỗ, quân tròn khắc chữ. Luật ở cotuong-rules.js, máy chủ giữ ván (games/cotuong.js). Chạm quân mình rồi chạm chỗ muốn đi. */
const CoTuong = (() => {
  const R = COTUONG, Z = 60, PX = 46, PY = 46, W = Z * 8 + PX * 2, H = Z * 9 + PY * 2, TAU = Math.PI * 2, btn = (t, a, c = '', d = '') => `<button class="btn ${c}" data-cot="${a}" ${d}>${t}</button>`;
  let o = null, had = null, seen = '', at = 0, chon = -1, raf = 0, key = '', viet = store.get('chotet_covn') !== '0';
  const mineTurn = () => o && o.ph === 'play' && o.turn === o.s, ben = () => (o.s ? -1 : 1), who = (s) => (s === o.s ? 'Bạn' : esc(o.foe));
  const xy = (i) => { const k = o.s ? 89 - i : i; return [PX + (k % 9) * Z, PY + ((k / 9) | 0) * Z]; }; // bên Đen thì xoay bàn cho quân mình nằm dưới
  function quan(g, v, x, y, r, sang) {
    g.save(); g.translate(x, y); g.fillStyle = 'rgba(40,16,0,.4)'; g.beginPath(); g.ellipse(2, 5, r, r * .97, 0, 0, TAU); g.fill();
    const m = g.createRadialGradient(-r * .35, -r * .45, r * .1, 0, 0, r * 1.05); m.addColorStop(0, '#fff3d2'); m.addColorStop(.7, '#ecc98a'); m.addColorStop(1, '#b98440'); g.fillStyle = m; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.strokeStyle = '#6a3c12'; g.lineWidth = 1.6; g.stroke();
    const c = v > 0 ? '#c0141f' : '#16202e'; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r * .8, 0, TAU); g.stroke(); g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (viet) { const n = R.NAMES[Math.abs(v)]; g.font = `900 ${n.length > 4 ? 13 : n.length > 3 ? 14 : 19}px "Segoe UI",sans-serif`; g.fillText(n, 0, 1); } else { g.font = '900 28px "KaiTi","STKaiti","Noto Serif CJK SC","Songti SC","SimSun",serif'; g.fillText(R.CHU[v], 0, 2); }
    if (sang) { g.strokeStyle = sang; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r + 3, 0, TAU); g.stroke(); } g.restore();
  }
  function ban(g) {
    const m = g.createLinearGradient(0, 0, W, H); m.addColorStop(0, '#e9b973'); m.addColorStop(.5, '#dca45a'); m.addColorStop(1, '#c98c42'); g.fillStyle = m; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(130,70,20,.13)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(0, i * 25); g.bezierCurveTo(W * .3, i * 25 + Math.sin(i) * 16, W * .6, i * 25 - Math.cos(i * 2) * 14, W, i * 25 + 6); g.stroke(); }
    g.strokeStyle = '#5a2c0a'; g.lineWidth = 1.7; g.beginPath(); for (let y = 0; y < 10; y++) { g.moveTo(PX, PY + y * Z); g.lineTo(PX + 8 * Z, PY + y * Z); } for (let x = 0; x < 9; x++) { g.moveTo(PX + x * Z, PY); g.lineTo(PX + x * Z, PY + (x % 8 ? 4 : 9) * Z); if (x % 8) { g.moveTo(PX + x * Z, PY + 5 * Z); g.lineTo(PX + x * Z, PY + 9 * Z); } }
    for (const y of [0, 7]) { g.moveTo(PX + 3 * Z, PY + y * Z); g.lineTo(PX + 5 * Z, PY + (y + 2) * Z); g.moveTo(PX + 5 * Z, PY + y * Z); g.lineTo(PX + 3 * Z, PY + (y + 2) * Z); } g.stroke(); g.lineWidth = 3.6; g.strokeRect(PX - 7, PY - 7, 8 * Z + 14, 9 * Z + 14);
    g.lineWidth = 1.6; g.beginPath(); for (const [x, y] of [[1, 2], [7, 2], [1, 7], [7, 7], ...[0, 2, 4, 6, 8].flatMap((x) => [[x, 3], [x, 6]])]) for (const [a, c] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { if ((x === 0 && a < 0) || (x === 8 && a > 0)) continue; const X = PX + x * Z + a * 5, Y = PY + y * Z + c * 5; g.moveTo(X + a * 9, Y); g.lineTo(X, Y); g.lineTo(X, Y + c * 9); } g.stroke();
    g.fillStyle = 'rgba(90,44,10,.62)'; g.font = 'italic 800 26px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SÔNG', PX + 2 * Z, PY + 4.5 * Z); g.fillText('CHỢ TẾT', PX + 6 * Z, PY + 4.5 * Z);
  }
  function draw() {
    const c = $('#ctCv'); if (!c || !o || o.ph === 'wait') return; const g = c.getContext('2d'), k = c.width / W, t = performance.now(), q = Math.min(1, (t - at) / 320), e = q * q * (3 - 2 * q), b = R.doc(o.b), F = (o.last / 100) | 0, T = o.last % 100;
    g.setTransform(k, 0, 0, k, 0, 0); ban(g); if (o.n) for (const i of [F, T]) { const [x, y] = xy(i); g.strokeStyle = 'rgba(30,130,70,.75)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 27, 0, TAU); g.stroke(); }
    const tuong = o.chk && o.ph === 'play' ? b.indexOf(o.turn ? -1 : 1) : -1; for (let i = 0; i < 90; i++) if (b[i] && !(o.n && i === T)) quan(g, b[i], ...xy(i), 25, i === chon ? '#2aa84a' : i === tuong ? (Math.sin(t / 120) > 0 ? '#ff2a2a' : '#ffd23f') : null);
    if (o.n && b[T]) { const [x0, y0] = xy(F), [x1, y1] = xy(T); if (q < 1 && o.an) { g.globalAlpha = 1 - q; quan(g, o.an, x1, y1, 25); g.globalAlpha = 1; } quan(g, b[T], x0 + (x1 - x0) * e, y0 + (y1 - y0) * e - Math.sin(q * Math.PI) * 10, 25 + Math.sin(q * Math.PI) * 4, T === chon ? '#2aa84a' : T === tuong ? '#ff2a2a' : null); }
    if (chon >= 0 && mineTurn()) for (const m of R.legal(b, ben())) if (((m / 100) | 0) === chon) { const [x, y] = xy(m % 100); if (b[m % 100]) { g.strokeStyle = 'rgba(220,30,30,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 29, 0, TAU); g.stroke(); } else { g.fillStyle = 'rgba(30,150,70,.8)'; g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); } }
    if (o.chk && t - at < 1500 && t - at > 250) { const z = Math.min(1, (t - at - 250) / 160); g.save(); g.translate(W / 2, H / 2); g.scale(1.6 - z * .6, 1.6 - z * .6); g.globalAlpha = Math.min(1, (1500 - (t - at)) / 350); g.font = '900 54px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#6a0a12'; const s = o.ph === 'end' && o.win ? 'CHIẾU BÍ!' : 'CHIẾU TƯỚNG!'; g.strokeText(s, 0, 0); g.fillStyle = '#ffe27a'; g.fillText(s, 0, 0); g.restore(); }
  }
  function loop() { cancelAnimationFrame(raf); const f = () => { if (modalKind !== 'cotuong') return; draw(); if (performance.now() - at < 1600 || (o && o.chk && o.ph === 'play')) raf = requestAnimationFrame(f); }; f(); }
  const cell = (e) => { const r = $('#ctCv').getBoundingClientRect(), x = Math.round(((e.clientX - r.left) / r.width * W - PX) / Z), y = Math.round(((e.clientY - r.top) / r.height * H - PY) / Z); if (x < 0 || y < 0 || x > 8 || y > 9) return -1; const i = y * 9 + x; return o.s ? 89 - i : i; };
  const mat = (s) => { const c = o.b; let r = ''; for (let k = 7; k >= 2; k--) { const ch = 'ABCDEFG.abcdefg'[(s ? -k : k) + 7], n = [0, 1, 2, 2, 2, 2, 2, 5][k] - [...c].filter((x) => x === ch).length; if (n > 0) r += `<i>${R.NAMES[k]}${n > 1 ? ' ×' + n : ''}</i>`; } return r; }; // quân bên s đã mất
  function render() {
    if (modalKind !== 'cotuong') return; const body = $('#modalBody');
    if (!o || o.ph === 'wait') { const k2 = o ? 'w' + o.left : 'none'; if (k2 === key) return; key = k2; body.innerHTML = `<h2>♟️ CỜ TƯỚNG</h2><p class="center">${o ? `Đang chờ người vào bàn... còn ${o.left} giây` : 'Ván đã xong.'}</p><div class="vbtns">${o ? btn('Thôi không chờ', 'thoi') : btn('Chơi ván khác', 'lai', 'green')}</div>`; return; }
    if (!$('#ctCv')) { body.innerHTML = `<div class="ngBox"><canvas id="ctCv" width="${W * 2}" height="${H * 2}" aria-label="Bàn cờ tướng"></canvas><div class="ngSide" id="ctSide"></div></div>`; key = ''; }
    const k2 = [o.i, o.n, o.turn, o.left, o.win, o.ph, chon, viet].join('|'); if (k2 === key) return; key = k2;
    const side = (s) => `<div class="crP ${o.ph === 'play' && o.turn === s ? 'on' : ''}"><i class="ct${s}">${s ? 'Đen' : 'Đỏ'}</i><b>${who(s)}</b><span>${o.ph === 'play' && o.turn === s ? o.left + 's' : ''}</span></div><div class="ctMat">${mat(s)}</div>`;
    $('#ctSide').innerHTML = `<h2>♟️ CỜ TƯỚNG</h2>${side(1 - o.s)}${side(o.s)}<p class="crSay">${o.ph === 'end' ? (o.win > 0 ? '🎉 <b>Bạn thắng!</b>' : o.win < 0 ? 'Bạn thua ván này, phục thù không?' : 'Hoà!') + (o.lap ? '<br><small>Thế cờ lặp ba lần</small>' : '') : mineTurn() ? (o.chk ? '<b>Bạn đang bị chiếu!</b>' : chon >= 0 ? '<b>Chạm chỗ muốn đi</b>' : '<b>Tới lượt bạn!</b> Chạm quân của mình') : `${esc(o.foe)} đang nghĩ...`}</p><div class="vbtns">${btn(viet ? 'Quân chữ Hán' : 'Quân chữ Việt', 'chu')}${o.ph === 'end' ? btn('Ván nữa', 'lai', 'green') : btn('Xin thua', 'thoi', '', 'data-sure="Thua thật hả?"')}</div>`;
    loop();
  }
  function onState() {
    o = ME && ME.cot; const id = o ? o.i + o.ph : null;
    if (o && o.ph !== 'wait' && o.i + '|' + o.n !== seen) { if (o.n && seen.split('|')[0] === String(o.i) && modalKind === 'cotuong') Sound.play(o.chk ? 'trong' : 'click', 60); seen = o.i + '|' + o.n; at = performance.now(); chon = -1; }
    if (o && o.ph === 'play' && had !== id) { key = ''; if (!window.BANCA_ON) openModal('cotuong'); }
    if (o && o.ph === 'end' && had !== id && had === o.i + 'play') setTimeout(() => Sound.play(o && o.win > 0 ? 'win' : 'lose'), 600);
    had = id; render();
    const p = o && o.ph !== 'end' && modalKind !== 'cotuong'; $('#ctChip').classList.toggle('hidden', !p); setHTML($('#ctChip'), p ? btn(o.ph === 'wait' ? `♟️ Chờ người vào bàn, ${o.left}s` : mineTurn() ? '♟️ Tới lượt bạn đi cờ' : '♟️ Mở bàn cờ tướng', 'mo', 'sm green') : '');
  }
  function open() { key = ''; $('#modalBody').innerHTML = ''; render(); loop(); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-cot]'); if (!b) return; const a = b.dataset.cot;
    if (b.dataset.sure && !b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = b.dataset.sure; return; } Sound.play('click');
    if (a === 'may') sendMsg({ t: 'cot_bot', lv: +b.dataset.i }); else if (a === 'ban') { sendMsg({ t: 'cot_mo' }); closeModal(); } else if (a === 'vao') sendMsg({ t: 'cot_vao', i: +b.dataset.i });
    else if (a === 'mo') openModal('cotuong'); else if (a === 'chu') { viet = !viet; store.set('chotet_covn', viet ? '1' : '0'); render(); loop(); } else if (a === 'thoi') { sendMsg({ t: 'cot_thoi' }); closeModal(); } else if (a === 'lai') { const lv = o ? o.lv : -1; if (o) sendMsg({ t: 'cot_thoi' }); if (lv >= 0) sendMsg({ t: 'cot_bot', lv }); else Hoi.show('cot'); }
  });
  $('#modalBody').addEventListener('pointerdown', (e) => {
    if (e.target.id !== 'ctCv' || !mineTurn()) return; const c = cell(e), b = R.doc(o.b); if (c < 0) return;
    if (b[c] * ben() > 0) { chon = chon === c ? -1 : c; Sound.play('click', 60); render(); return loop(); }
    if (chon < 0) return; const m = chon * 100 + c; if (R.legal(b, ben()).includes(m)) { sendMsg({ t: 'cot_go', m }); chon = -1; } else if (R.moves(b, ben()).includes(m)) toastMe(o.chk ? 'Đang bị chiếu, phải cứu Tướng trước đã' : 'Đi vậy là hở mặt Tướng rồi'); else { chon = -1; } render(); loop();
  });
  const toastMe = (t) => { const p = $('#ctSide .crSay'); if (p) p.innerHTML = `<b>${t}</b>`; };
  function tabHTML() {
    const wait = ((st && st.cot) || []).filter((g) => !(o && o.i === g.i));
    return `<p>Bên Đỏ đi trước. Chạm quân của mình thì bàn cờ chỉ các chỗ đi được. Bắt được Tướng, hoặc bên kia hết nước đi, là thắng. Không cược tiền.</p>${o && o.ph !== 'end' ? `<div class="vbtns">${btn('♟️ Về bàn của bạn', 'mo', 'green')}</div>` : `<h4>Đánh với bạn</h4><div class="vbtns">${wait.map((g) => btn(`Vào bàn của ${esc(g.n)}`, 'vao', 'green', `data-i="${g.i}"`)).join('')}${btn('Bày bàn chờ người vào', 'ban')}</div><h4>Đánh với máy</h4><div class="vbtns">${S.COT.BOTS.map((b, i) => btn(`${b.name} · ${['dễ', 'vừa', 'khó'][i]}`, 'may', i === 1 ? 'green' : '', `data-i="${i}"`)).join('')}</div><p class="note12">Thắng máy mức vừa trở lên: ván đầu mỗi ngày thưởng ${fmt(S.COT.reward)}. Mỗi nước nghĩ tối đa ${S.COT.TURN / 1000} giây. Bạn đã thắng ${ME.prog.stats.cotWins || 0} ván.</p>`}`;
  }
  return { open, onState, tabHTML };
})();
