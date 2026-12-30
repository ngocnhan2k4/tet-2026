'use strict';
/* TẾT DƯƠNG LỊCH 2027: nút Năm mới ở cột bên trái mở bảng đếm giờ, nhận quà, viết điều ước (games/tetduong.js). Điều ước bay trên con số 2027 ở quảng trường. */
const TetDuong = (() => {
  const C = S.TDL, p2 = (n) => String(n).padStart(2, '0'); let khoa = '', nhap = '';
  const td = () => st && st.td;
  function dem() { const d = Math.max(0, C.at - clockNow()), s = Math.floor(d / 1000); return [Math.floor(s / 86400), p2(Math.floor(s / 3600) % 24), p2(Math.floor(s / 60) % 60), p2(s % 60)]; }
  function render() {
    if (modalKind !== 'tetduong') return; const t = td(); if (!t) { $('#modalBody').innerHTML = '<h2>🎆 NĂM MỚI 2027</h2><p class="center">Hội Tết dương lịch đã kết thúc. Hẹn bạn ở Tết Đinh Mùi!</p>'; return; }
    const cu = $('#tdUoc'); if (cu) nhap = cu.value; const focus = document.activeElement === cu, v = t.moi ? C.QUA : C.CHO;
    $('#modalBody').innerHTML = `<h2>🎆 CHÀO NĂM 2027</h2><div class="mscroll">${t.moi ? '<p class="center" style="font-size:20px"><b>Chúc mừng năm mới!</b></p>' : `<p class="center">Còn tới 0 giờ ngày 1/1/2027</p><div class="bigcd">${['ngày', 'giờ', 'phút', 'giây'].map((n, i) => `<div><b id="tdD${i}">${dem()[i]}</b><span>${n}</span></div>`).join('')}</div>`}
      <div class="quest"><div><b>🎁 Quà mỗi ngày tới 4/1</b><small style="display:block">Hôm nay: ${fmt(v)}${t.moi ? ' và Mũ tiệc 2027' : '. Từ 1/1 là ' + fmt(C.QUA) + ' và Mũ tiệc 2027'}</small></div><button class="btn sm green" data-td="qua" ${ME.tdQua ? '' : 'disabled'}>${ME.tdQua ? 'NHẬN QUÀ' : 'Đã nhận'}</button></div>
      <div class="quest"><div><b>🎆 Đêm giao thừa 31/12</b><small style="display:block">Ai có mặt trong chợ lúc 0 giờ được mừng tuổi ${fmt(C.GIAO)} và danh hiệu "${C.TITLE}". Pháo hoa bắn suốt một giờ.</small></div></div>
      <div class="quest"><div><b>🌠 Mưa sao năm mới</b><small style="display:block">Thỉnh thoảng sao rơi khắp chợ, mỗi ngôi sao đáng gấp đôi bao lì xì.</small></div></div>
      <h3>🌟 Cây điều ước</h3><p class="note12">Viết một điều ước cho năm 2027, cả chợ đều đọc được. Viết lần đầu được tặng Kính năm mới.</p>
      <form id="tdForm" style="display:flex;gap:6px"><input id="tdUoc" maxlength="${C.UOC}" placeholder="Năm 2027 mình ước..." style="flex:1" value="${esc(nhap)}"><button class="btn green">TREO</button></form>
      <div id="tdDs">${t.u.slice().reverse().map(([n, s]) => `<p class="tdu"><b>${esc(n)}</b> ${esc(s)}</p>`).join('') || '<p class="center note12">Chưa ai viết, bạn mở hàng đi!</p>'}</div></div>`;
    if (focus) { const i = $('#tdUoc'); i.focus(); i.setSelectionRange(nhap.length, nhap.length); }
  }
  setInterval(() => { if (modalKind !== 'tetduong') return; const d = dem(); d.forEach((x, i) => { const e = $('#tdD' + i); if (e && e.textContent !== String(x)) e.textContent = x; }); }, 250);
  $('#tdBtn').addEventListener('click', () => openModal('tetduong'));
  document.addEventListener('click', (e) => { if (e.target.closest('[data-td=qua]')) { Sound.play('coin'); sendMsg({ t: 'td_qua' }); } });
  document.addEventListener('submit', (e) => { if (e.target.id !== 'tdForm') return; e.preventDefault(); const s = $('#tdUoc').value.trim(); if (s) { sendMsg({ t: 'td_uoc', s }); nhap = ''; $('#tdUoc').value = ''; $('#tdUoc').blur(); } });
  function overlay(P, base) { // điều ước lần lượt bay lên trên con số 2027
    const t = td(); if (!t || !t.u.length) return; const g = performance.now() / 5200, i = Math.floor(g), u = g - i, w = t.u[i % t.u.length], p = P((29 + (i * 3.7) % 8) * S.TILE, 3.5 * S.TILE, 3.9 + u * .8);
    if (!p.vis || p.d > 24) return; ctx.globalAlpha = Math.min(1, u * 5, (1 - u) * 5); bubble(`🌟 ${w[1]} · ${w[0]}`, p.x, p.y, base - 1); ctx.globalAlpha = 1;
  }
  return { open: render, overlay, onState() { const t = td(), b = $('#tdBtn'); b.classList.toggle('hidden', !t); b.classList.toggle('alert', !!(t && ME.tdQua)); const k = t ? t.moi + '|' + ME.tdQua + '|' + JSON.stringify(t.u) : ''; if (k !== khoa) { khoa = k; render(); } } };
})();
