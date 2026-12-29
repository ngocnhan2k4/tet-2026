'use strict';
/* Ô CHỮ TẾT: mỗi ngày một từ, sáu lần đoán. Màu từng ô do máy chủ chấm (games/ochu.js), đáp án không có ở máy người chơi. */
const OChu = (() => {
  const ROWS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'], T = S.OCHU.TRIES; let d = null, cur = '', shown = 0, busy = 0;
  const B = (t, a, c = '') => `<button class="btn ${c}" data-oc="${a}">${t}</button>`;
  function keyCol() { const k = {}; for (const [w, m] of d.g) for (let i = 0; i < w.length; i++) k[w[i]] = Math.max(k[w[i]] === undefined ? -1 : k[w[i]], +m[i]); return k; }
  const grid = () => d.g.map(([, m]) => [...m].map((c) => ['⬜', '🟨', '🟩'][+c]).join('')).join('\n');
  function render(flip = -1) {
    if (modalKind !== 'ochu') return; const b = $('#modalBody'); if (!d) { b.innerHTML = '<h2>🧩 Ô CHỮ TẾT</h2><p class="center">Đang tìm...</p>'; return; }
    const kc = keyCol(); let h = `<h2>🧩 Ô CHỮ TẾT</h2><div class="ocBox"><div class="ocG" style="--n:${d.n}">`;
    for (let r = 0; r < T; r++) for (let i = 0; i < d.n; i++) { const g = d.g[r], ch = g ? g[0][i] : r === d.g.length ? cur[i] || '' : ''; h += `<i class="${g ? 'm' + g[1][i] : ch ? 'on' : ''}${r === flip ? ' fl' : ''}"${r === flip ? ` style="animation-delay:${i * .12}s"` : ''}>${ch}</i>`; }
    h += `</div><div class="ocS"><p class="ocH">${esc(d.hint)}<small>${d.n} chữ cái, viết liền không dấu</small></p>`;
    if (d.over) h += `<p class="ocA">${d.win ? 'Giải được rồi!' : 'Hết lượt.'} Đáp án: <b>${esc(d.ans)}</b></p><p>${d.solved ? `${d.solved} người giải được hôm nay.` : 'Hôm nay chưa ai giải được.'}${d.s > 1 ? ` Bạn đã giải ${d.s} ngày liền.` : ''} Nửa đêm có từ mới.</p><div class="vbtns">${B('📤 Khoe kết quả', 'khoe', 'green')}</div>`;
    else h += `<div class="ocK">${ROWS.map((r, j) => `<div>${j === 2 ? '<button data-oc="go" class="w">Đoán</button>' : ''}${[...r].map((c) => `<button data-oc="c" data-c="${c}" class="${kc[c] === undefined ? '' : 'm' + kc[c]}">${c}</button>`).join('')}${j === 2 ? '<button data-oc="xoa" class="w" aria-label="Xoá">⌫</button>' : ''}</div>`).join('')}</div><p class="sub3"><b class="m2">Xanh</b> đúng chỗ, <b class="m1">vàng</b> có chữ nhưng sai chỗ. Đoán trúng lần này được ${sh(S.OCHU.PRIZE[d.g.length])}.</p>`;
    b.innerHTML = h + '</div></div>';
  }
  function press(a, c) {
    if (!d || d.over) return; if (a === 'c') { if (cur.length < d.n) cur += c; } else if (a === 'xoa') cur = cur.slice(0, -1);
    else if (a === 'go') { if (cur.length < d.n) { addFeed(`🧩 Cần đủ ${d.n} chữ cái`); return; } if (Date.now() - busy < 500) return; busy = Date.now(); return sendMsg({ t: 'oc_doan', w: cur }); }
    Sound.play('click', 40); render();
  }
  function onMsg(m) { const more = d && d.day === m.day && m.g.length > d.g.length; d = m; if (more) cur = ''; if (more && !m.over) Sound.play('pop'); render(more ? m.g.length - 1 : -1); }
  function open() { cur = ''; render(); sendMsg({ t: 'oc_xem' }); }
  function onState() { const n = ME && ME.oc === 0; if (n === shown) return; shown = n; $('#hoiBtn').classList.toggle('co', !!n); }
  async function brag() {
    const text = `🧩 Ô chữ Tết ${d.day.slice(8)}/${d.day.slice(5, 7)}: ${d.win ? d.g.length : 'X'}/${T}\n${grid()}\nGiải thử ở https://${location.host}`;
    try { if (navigator.share && document.body.classList.contains('mobile')) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); addFeed('📋 Đã chép kết quả, dán gửi bạn bè nhé'); } } catch (e) { if (e.name !== 'AbortError') addFeed('Máy này chưa chép được'); }
    Analytics.log('ochu', { act: 'khoe' });
  }
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-oc]'); if (!b) return; if (b.dataset.oc === 'khoe') return brag(); press(b.dataset.oc, b.dataset.c); });
  addEventListener('keydown', (e) => { if (modalKind !== 'ochu' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) press('c', k); else if (k === 'BACKSPACE') press('xoa'); else if (k === 'ENTER') press('go'); else return; e.preventDefault(); });
  return { open, onMsg, onState };
})();
