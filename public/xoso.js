'use strict';
/* VÉ SỐ KIẾN THIẾT: mua vé 6 số, xổ 16:15 mỗi ngày, dò vé trên bảng kết quả như tờ dò ngoài đời. Dùng chung biến với game.js. */
const Xoso = (() => {
  const X = S.XOSO;
  let draws = [], at = 0, typed = '', probe = '', seller = null, pick = null;
  const dm = (d) => `${d.slice(8)}/${d.slice(5, 7)}`;
  const vso = () => (ME && ME.vso) || { t: [], last: null };
  const money = (v) => (v >= 1e9 ? v / 1e9 + ' tỷ' : S.short(v));
  // người bán dạo đang đứng đủ gần để mua (-1: không có ai)
  function near() { const t = Date.now() + (window.gioLech || 0); return X.NGUOI.findIndex((_, i) => { const a = S.vsAt(i, t); return Math.hypot(me.x - a.x * S.TILE, me.y - a.y * S.TILE) <= X.NEAR * S.TILE - 6; }); }
  function sheafHtml() {
    const ng = X.NGUOI[seller], day = st.xoso.day, his = vso().t.filter((v) => v[0] === day && v[2] === seller).map((v) => v[1]), full = his.length >= X.PER;
    return `<p class="center">${ng.ten}: "Vé số đây, chiều xổ liền nè!" · bạn đã mua <b>${his.length}/${X.PER}</b> tờ</p><div class="vsT">${S.vsSheaf(day, seller).map((so) => { const had = his.includes(so); return `<button class="ve" data-vs="one" data-so="${so}" ${had || full ? 'disabled' : ''}><small>XSKT Chợ Tết · ${dm(day)}</small><b>${so}</b><small>${had ? '✔ Đã mua' : S.short(X.PRICE)}</small></button>`; }).join('')}</div>`;
  }
  function open() { seller = pick; pick = null; at = 0; sendMsg({ t: 'vs_xem' }); render(); }
  function onMsg(m) { draws = m.draws || []; at = Math.min(at, Math.max(0, draws.length - 1)); if (modalKind === 'xoso') render(); }
  function wait() {
    const x = st && st.xoso; if (!x) return '';
    const m = Math.max(0, Math.ceil((x.at - Date.now() - (window.gioLech || 0)) / 60000));
    return `Kỳ kế xổ <b>16:15 ngày ${dm(x.day)}</b> · còn ${m >= 60 ? Math.floor(m / 60) + ' giờ ' : ''}${m % 60} phút`;
  }
  // vé đang chờ xổ, gộp các tờ trùng số
  function ticketsHtml() {
    const by = new Map();
    for (const [d, so] of vso().t) by.set(d + '|' + so, (by.get(d + '|' + so) || 0) + 1);
    if (!by.size) return '<p class="sub3 center">Bạn chưa có vé nào chờ xổ.</p>';
    return '<div class="vsT">' + [...by].map(([k, n]) => { const [d, so] = k.split('|'); return `<div class="ve"><small>XSKT Chợ Tết · ${dm(d)}</small><b>${so}</b><small>${n > 1 ? n + ' tờ' : '1 tờ'}</small></div>`; }).join('') + '</div>';
  }
  function resultsHtml() {
    const d = draws[at]; if (!d) return '<p class="sub3 center">Chưa có kỳ nào. Kỳ đầu xổ lúc 16:15.</p>';
    const l = vso().last, check = /^\d{6}$/.test(probe) ? [probe] : l ? l.hits.filter((h) => h[0] === d.day).map((h) => h[1]) : [];
    // tô đúng phần đuôi số đã trúng
    const paint = (k, v) => (check.some((so) => (k === 'db' ? so === v : so.endsWith(v))) ? `<i class="hit">${v}</i>` : `<i>${v}</i>`);
    let h = `<div class="vsDays">${draws.map((x, i) => `<button class="${i === at ? 'on' : ''}" data-vs="day" data-i="${i}">${dm(x.day)}</button>`).join('')}</div>`;
    h += `<table class="vsKq"><tbody>${X.GIAI.map(([k, name, , , amt]) => `<tr class="${k}"><th>${name}<small>${money(amt)}</small></th><td>${d.kq[k].map((v) => paint(k, v)).join('')}</td></tr>`).join('')}</tbody></table>`;
    h += `<div class="vsDo"><input id="vsProbe" inputmode="numeric" maxlength="6" placeholder="Gõ số vé để dò kỳ ${dm(d.day)}" value="${esc(probe)}">`;
    if (/^\d{6}$/.test(probe)) { const hit = S.xsoDo(probe, d.kq); h += hit.length ? `<p class="pos">🎉 Trúng ${hit.map(([n, a]) => `${n} ${money(a)}`).join(' + ')}</p>` : '<p class="neg">Không trúng giải nào.</p>'; }
    return h + '</div>';
  }
  function render() {
    const l = vso().last;
    let h = `<h3>🎟️ Xổ số kiến thiết Chợ Tết</h3><p class="center">${wait()}<br><span class="sub3">Vé 6 số, ${S.fmt(X.PRICE)} một tờ, tối đa ${X.MAX} tờ mỗi kỳ. Giải đặc biệt <b>2 tỷ</b>.</span></p>`;
    h += seller !== null && st.xoso ? sheafHtml() : `<div class="vsBuy"><input id="vsSo" inputmode="numeric" maxlength="6" placeholder="Số đẹp (bỏ trống: ngẫu nhiên)" value="${esc(typed)}"><div>${[1, 5, 10].map((n) => `<button class="btn" data-vs="buy" data-i="${n}">Mua ${n} tờ · ${S.short(n * X.PRICE)}</button>`).join('')}</div></div>`;
    h += `<h4>Vé đang chờ xổ (${vso().t.length})</h4>${ticketsHtml()}`;
    if (l) h += `<h4>Kỳ ${dm(l.day)} của bạn: ${l.win ? `<span class="pos">trúng ${S.fmt(l.win)}</span>` : `${l.n} tờ, chưa trúng`}</h4>` + l.hits.slice(0, 8).map(([d, so, n, a]) => `<p class="sub3">Số <b>${so}</b> · ${n} · ${money(a)}</p>`).join('');
    h += `<h4>Dò số</h4>${resultsHtml()}<p class="sub3">Trúng đuôi số là trúng giải. Giải phụ đặc biệt ${money(X.PHU)}: đúng 5 số cuối, sai số đầu. Khuyến khích ${money(X.KK)}: đúng số đầu, sai một số trong 5 số sau. Số quay ngẫu nhiên trên máy chủ, tính trung bình trả lại 50% tiền vé như vé thật.</p>`;
    const box = $('#modalBody'), f = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : null;
    const top = $('#modalBody .mscroll'), y = top ? top.scrollTop : 0;
    box.innerHTML = `<div class="mscroll vsBody">${h}</div>`; $('#modalBody .mscroll').scrollTop = y;
    if (f) { const el = $('#' + f); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }
  }
  let key = '';
  function onState() { if (modalKind !== 'xoso') return; const x = st.xoso || {}, k = JSON.stringify([ME.vso, x.day, x.last]); if (k === key) return; key = k; if (x.last && (!draws[0] || draws[0].day !== x.last)) sendMsg({ t: 'vs_xem' }); render(); }
  $('#vsBtn').addEventListener('click', () => openModal('xoso'));
  $('#near').addEventListener('click', (e) => { const b = e.target.closest('[data-vsnear]'); if (!b) return; Sound.play('click'); pick = +b.dataset.vsnear; openModal('xoso'); });
  $('#modalBody').addEventListener('input', (e) => {
    const el = e.target; if (el.id !== 'vsSo' && el.id !== 'vsProbe') return;
    const v = el.value.replace(/\D/g, '').slice(0, 6); el.value = v;
    if (el.id === 'vsSo') typed = v; else { probe = v; if (v.length === 6 || v.length === 0) render(); }
  });
  $('#modalBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vs]'); if (!b || modalKind !== 'xoso') return; Sound.play('click');
    if (b.dataset.vs === 'day') { at = +b.dataset.i; return render(); }
    if (b.dataset.vs === 'one') return sendMsg({ t: 'vs_mua', nb: seller, so: b.dataset.so });
    if (typed && typed.length !== 6) return addFeed('Số vé gồm đúng 6 chữ số');
    sendMsg({ t: 'vs_mua', so: typed || undefined, n: +b.dataset.i });
  });
  return { open, onMsg, onState, near };
})();
