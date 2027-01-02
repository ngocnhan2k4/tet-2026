'use strict';
/* BẠN BÈ: danh sách bạn, ai đang ở đâu, tới chỗ bạn, rủ bạn tới. Máy chủ giữ danh sách (games/banbe.js). */
const BanBe = (() => {
  let ds = null, last = '', tm = 0, ruTm = 0, asked = 0; const B = (t, m, c = '', x = '') => `<button class="btn sm ${c}" data-msg='${JSON.stringify(m)}' ${x}>${t}</button>`;
  const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return !t ? 'lâu rồi chưa ghé' : m < 60 ? `vắng ${Math.max(1, m)} phút` : m < 1440 ? `vắng ${Math.round(m / 60)} giờ` : `vắng ${Math.round(m / 1440)} ngày`; };
  function paint() {
    if (modalKind !== 'banbe') return; const f = ds ? ds.f : [], on = f.filter((q) => q.on).length;
    const h = `<h2>👥 BẠN BÈ</h2><div class="mscroll"><div class="vbtns"><button class="btn sm green" data-th="hop">💌 Hộp thiệp${ME && ME.th ? ` (${ME.th} mới)` : ''}</button></div>${ds && ds.x.length ? `<h4>🤝 Muốn kết bạn với bạn</h4>${ds.x.map((q) => `<div class="row bbR"><button class="nm" data-hoi="prof" data-id="${q.id}">${esc(q.n)}</button><span>${B('Đồng ý', { t: 'bb_tl', id: q.id, ok: true }, 'green')}${B('Thôi', { t: 'bb_tl', id: q.id, ok: false })}</span></div>`).join('')}` : ''}
      <h4>${f.length ? `Bạn của bạn: ${on}/${f.length} đang trong chợ` : 'Chưa có bạn nào'}</h4>${!ds ? '<p class="center">Đang tìm...</p>' : f.length ? f.map((q) => `<div class="row bbR ${q.on ? '' : 'off'}"><span><button class="nm" data-hoi="prof" data-id="${q.id}">${q.on ? '<i class="dot"></i> ' : ''}${esc(q.n)}</button><small>${q.on ? esc(q.at) : ago(q.seen)}</small></span><span>${q.on ? B('🏃 Tới chỗ', { t: 'bb_den', id: q.id }, 'green', 'data-bbx="1"') + B('👋 Rủ tới đây', { t: 'bb_ru', id: q.id }) : ''}<button class="btn sm" data-th="viet" data-id="${q.id}" data-n="${esc(q.n)}" title="Gửi thiệp" aria-label="Gửi thiệp cho ${esc(q.n)}">💌</button><button class="btn sm bbBo" data-bo="${q.id}" title="Thôi làm bạn" aria-label="Thôi làm bạn với ${esc(q.n)}">✕</button></span></div>`).join('') : '<p>Bấm tên ai đó trong chợ hay trong bảng xếp hạng để mở hồ sơ, rồi bấm 🤝 Kết bạn. Có bạn rồi thì thấy được bạn đang ở đâu và tới thẳng chỗ đó.</p>'}
      <h4>📤 Rủ người ngoài vào chợ</h4><p>Người mới phải có mã mời, hỏi chủ chợ nhé. Bạn mới vào bằng link của bạn và chơi đủ ${S.MOI.days} ngày thì bạn được ${fmt(S.MOI.inviter)}, họ được ${fmt(S.MOI.friend)}.</p><div class="vbtns"><button class="btn green" data-bb="link">📤 Gửi link mời</button></div></div>`;
    const box = $('#modalBody'), y = box.querySelector('.mscroll'), top = y ? y.scrollTop : 0; if (h === last && y) return; last = h; box.innerHTML = h; const z = box.querySelector('.mscroll'); if (z) z.scrollTop = top;
  }
  const ask = () => { asked = Date.now(); sendMsg({ t: 'bb_ds' }); };
  function open() { $('#modalBody').innerHTML = ''; paint(); ask(); clearInterval(tm); tm = setInterval(() => { if (modalKind !== 'banbe') return clearInterval(tm); if (Date.now() - asked > 3500) ask(); }, 4000); }
  function onMsg(m) {
    if (m.ds) { ds = m.ds; paint(); } if (m.st !== undefined) Hoi.friend(m.id, m.st);
    if (m.tiec) chip(`<span>🎉 <b>${esc(m.tiec.n)}</b> mở tiệc tại nhà, mời bạn ghé chơi</span>${B('Vào tiệc', { t: 'v_tiec_den', lot: m.tiec.i }, 'green', 'data-bbx="1"')}`);
    if (m.ru) chip(`<span>👋 <b>${esc(m.ru.n)}</b> rủ bạn tới ${esc(m.ru.at)}</span>${B('Tới ngay', { t: 'bb_den', id: m.ru.id }, 'green', 'data-bbx="1"')}`);
  }
  function chip(h) { const c = $('#bbChip'); clearTimeout(ruTm); Sound.play('pop'); setHTML(c, h + '<button class="btn sm" data-bbx="1" aria-label="Bỏ qua">✕</button>'); c.classList.remove('hidden'); ruTm = setTimeout(() => c.classList.add('hidden'), 20000); }
  let badge = -1; function onState() { const n = (ME && ME.bbx) || 0; if (n === badge) return; badge = n; $('#shareBtn').classList.toggle('co', n > 0); if (modalKind === 'banbe') ask(); }
  const label = { la: '🤝 Kết bạn', cho: '⏳ Đã gửi lời kết bạn', xin: '🤝 Đồng ý kết bạn', ban: '✓ Đã là bạn bè' };
  const profBtn = (id, s) => (!label[s] ? '' : `<button class="btn ${s === 'ban' || s === 'cho' ? '' : 'green'}" ${s === 'ban' || s === 'cho' ? 'disabled' : ''} data-msg='${JSON.stringify({ t: 'bb_xin', id })}'>${label[s]}</button>`);
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target; if (!t) return; if (t.closest('[data-bb="link"]')) return invite();
    const b = t.closest('.bbBo'); if (b) { if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = 'Xoá bạn?'; return; } sendMsg({ t: 'bb_bo', id: b.dataset.bo }); return; }
    if (t.closest('[data-bbx]')) { $('#bbChip').classList.add('hidden'); if (modalKind === 'banbe') closeModal(); if (window.BANCA_ON) Banca.hide(); }
  });
  return { open, onMsg, onState, profBtn, chip };
})();
