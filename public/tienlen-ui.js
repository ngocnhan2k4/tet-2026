'use strict';
/* Bảng TIẾN LÊN: chọn chiếu, bài trên tay, chọn lá rồi đánh. Luật ở tienlen.js. */
const TienLen = (() => {
  const C = S.TIENLEN, sel = new Set(); let round = '', beep = '', tip = '';
  const mine = () => { const l = ME && ME.tl; if (!l) return -1; const i = l.findIndex((t) => t.me >= 0 && t.ph !== 'result'); return i >= 0 ? i : l.findIndex((t) => t.me >= 0); };
  const btn = (label, k, cls = '', dis = false) => `<button class="btn ${cls}" data-tl="${k}" ${dis ? 'disabled' : ''}>${label}</button>`;
  const cards = (l, cls = '') => l.map((c) => cardHTML(c, cls)).join('');
  const PLACE = ['🥇 Nhất', '🥈 Nhì', '🥉 Ba', '😵 Bét'];
  const myTurn = () => { const b = mine(), t = b >= 0 && ME.tl[b]; return !!t && t.ph === 'play' && t.turn === t.me && !t.s[t.me].auto; };

  function lobby() {
    return '<h3>🃏 TIẾN LÊN MIỀN NAM</h3><p class="note12" style="margin-top:0">Mỗi chiếu 4 người, thiếu thì bà con trong chợ vào đánh cùng.</p>' + ME.tl.map((t, b) => {
      const names = t.s.map((s) => esc(s.n)).join(', '), full = t.ph !== 'wait' || t.s.length >= 4;
      return `<div class="item"><div><div><b>Chiếu ${sh(C.BETS[b])}</b></div><div class="perk note">${t.ph === 'play' ? '🎴 Đang đánh' : t.ph === 'result' ? 'Vừa xong ván' : t.s.length ? `Chờ: ${names}` : C.MIN[b] > 1 ? `Cần ít nhất ${C.MIN[b]} người thật` : 'Trống, ngồi là có người đánh'}</div></div><div class="acts">${btn('Ngồi', 'join' + b, 'sm green', full || ME.money < C.BETS[b])}</div></div>`;
    }).join('') + `<p class="note12"><b>Ăn thua:</b> đặt trước một mức. Về nhất lời ${sh(C.BETS[0])} cho mỗi ${sh(C.BETS[0])} đặt, nhì lời một nửa, ba mất một nửa, bét mất hết. Người lời góp 5% cho làng.</p><p class="note12"><b>Luật:</b> ai giữ 3 bích đánh trước. Heo (lá 2) lớn nhất, không nằm trong sảnh. Ba đôi thông chặt một heo; tứ quý chặt heo và đôi heo; bốn đôi thông chặt tất. Chất: ♠ &lt; ♣ &lt; ♦ &lt; ♥.</p>`;
  }
  function table(b) {
    const t = ME.tl[b], my = t.s[t.me], turn = t.ph === 'play' && t.turn === t.me;
    let h = `<h3>🃏 CHIẾU ${sh(C.BETS[b])}</h3><div class="phaseline"><span>${t.ph === 'wait' ? `🪑 Chờ thêm người (${t.s.length}/4)` : t.ph === 'result' ? '🏁 Hết ván' : turn ? '👉 <b>TỚI LƯỢT BẠN</b>' : `Lượt ${esc(t.s[t.turn].n)}`}</span><b id="tlLeft"></b></div>`;
    if (t.ph === 'wait') return h + t.s.map((s) => `<div class="seat"><span><b>${esc(s.n)}</b></span></div>`).join('') + `<div class="cdacts">${btn(t.go ? '✅ Chờ người kia bấm' : '▶ Đánh luôn', 'go', 'green', t.go || t.s.length < C.MIN[b])}${btn('Đứng dậy', 'leave', 'red')}</div>`;
    if (t.ph === 'result') return h + t.rank.map((i, r) => { const s = t.s[i]; return `<div class="seat ${i === t.me ? 'tlme' : ''}"><span>${PLACE[r]} · <b>${esc(s.n)}</b></span><span class="hand smallh">${cards(s.h || [], 'mini')}</span><b class="${s.out > 0 ? 'pos' : 'neg'}">${s.out > 0 ? '+' : ''}${sh(s.out)}</b></div>`; }).join('') + `<div class="cdacts">${btn(t.again ? '✅ Sẽ đánh tiếp' : `▶ Ván nữa (${sh(C.BETS[b])})`, 'again', 'green', !t.again && ME.money < C.BETS[b])}</div>`;
    h += '<div class="tlfoes">' + [1, 2, 3].map((k) => { const i = (t.me + k) % 4, s = t.s[i], r = t.rank.indexOf(i); return `<div class="${t.turn === i ? 'on' : ''}"><b>${esc(s.n)}</b><span>${r >= 0 ? PLACE[r] : `🂠 ${s.c}${s.ps ? ' · bỏ' : ''}`}</span></div>`; }).join('') + '</div>';
    h += `<div class="tlmid">${t.last ? `<small>${esc(t.s[t.last.by].n)} đánh:</small><div class="hand">${cards(t.last.cards)}</div>` : `<small>${turn ? (t.first ? 'Bạn giữ 3 bích, đánh bộ có lá đó' : 'Bạn được đánh trước, ra bộ nào cũng được') : 'Chiếu trống, chờ bài mới'}</small>`}${turn && tip ? `<small>${tip}</small>` : ''}</div>`;
    if (!my.c) return h + `<p class="center">${PLACE[t.rank.indexOf(t.me)]}! Chờ mọi người đánh xong.</p>`;
    const pickd = t.hand.filter((c) => sel.has(c)), ty = TL.type(pickd), ok = turn && ty && (!t.first || pickd.includes(TL.FIRST)) && (!t.last || TL.beats(ty, TL.type(t.last.cards)));
    h += `<div class="hand tlhand">${t.hand.map((c) => cardHTML(c, sel.has(c) ? 'up' : '', `data-tl="c${c}" role="button"`)).join('')}</div>`;
    return h + (my.auto ? `<div class="cdacts"><span>🤖 Máy đang đánh giúp</span>${btn('Tôi đánh tiếp', 'back', 'green')}</div>` : `<div class="cdacts tlacts">${btn('Đánh', 'play', 'green', !ok)}${btn('Bỏ lượt', 'pass', '', !turn || !t.last)}${btn('💡 Gợi ý', 'hint', '', !turn)}</div>`);
  }
  function side(el) {
    if (!ME || !ME.tl) return; const b = mine(), t = b >= 0 ? ME.tl[b] : null, r = t ? b + '|' + t.rd : '';
    if (r !== round) { round = r; sel.clear(); tip = ''; } if (t && t.hand) for (const c of [...sel]) if (!t.hand.includes(c)) sel.delete(c);
    const h = b < 0 ? lobby() : table(b); if (h !== sideKey) { const y = el.scrollTop; el.innerHTML = h; sideKey = h; el.scrollTop = y; }
    const l = $('#tlLeft'); if (l) l.textContent = Math.ceil(t.left / 1000) + 's';
  }
  function sound() { // báo khi tới lượt mình
    const b = ME && ME.tl ? mine() : -1, k = b >= 0 && myTurn() ? ME.tl[b].rd + '|' + ME.tl[b].hand.length + '|' + (ME.tl[b].last ? ME.tl[b].last.cards.join() : '') : ''; if (k && k !== beep) Sound.play('deal'); beep = k;
  }
  $('#side').addEventListener('click', (e) => {
    const x = e.target.closest('[data-tl]'); if (!x || !joined || !ME.tl) return; const k = x.dataset.tl, b = mine(), t = b >= 0 ? ME.tl[b] : null; Sound.play('click');
    if (k.startsWith('join')) { sendMsg({ t: 'tl_join', b: +k.slice(4) }); Analytics.log('bet', { game: 'tienlen', amount: C.BETS[+k.slice(4)] }); }
    else if (k === 'go' || k === 'leave' || k === 'back' || k === 'again') sendMsg({ t: 'tl_' + k });
    else if (!t || !t.hand) return;
    else if (k === 'play') { sendMsg({ t: 'tl_play', c: t.hand.filter((c) => sel.has(c)) }); sel.clear(); tip = ''; }
    else if (k === 'pass') { sendMsg({ t: 'tl_play', c: null }); sel.clear(); tip = ''; }
    else if (k === 'hint') { const min = Math.min(...t.s.filter((s, i) => i !== t.me && s.c).map((s) => s.c)), m = TL.think(t.hand, t.last && t.last.cards, min, t.first); sel.clear(); if (m) m.forEach((c) => sel.add(c)); tip = m ? '' : '💡 Không có nước nào đáng, bỏ lượt cho chắc'; }
    else if (k[0] === 'c') { const c = +k.slice(1); if (!sel.delete(c)) sel.add(c); }
    renderSide();
  });
  const label = () => { const b = mine(), t = b >= 0 && ME.tl[b]; return !t ? '🃏 Chơi tiến lên' : myTurn() ? `👉 Tới lượt bạn ${Math.ceil(t.left / 1000)}s` : t.ph === 'play' ? '🃏 Đang đánh tiến lên' : '🃏 Chiếu tiến lên'; };
  return { side, sound, label, myTurn };
})();
