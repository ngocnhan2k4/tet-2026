'use strict';
/* BẢNG CỦA CÁC TRÒ Ở QUẢNG TRƯỜNG, NHÀ CHƠI, BẾP TẾT: mỗi trò tự đăng ký bằng Tro.reg(khu, { open, side, onState }).
   Trò nào chưa dựng xong thì hiện biển "sắp mở". Tên và lời giới thiệu ở S.TRO. */
const Tro = (() => {
  const ds = {};
  function side(el, z) {
    const t = S.TRO[z], g = ds[z], them = g && g.side ? g.side() : '';
    const h = `<h3>${t.i} ${t.n.toUpperCase()}</h3><p class="note12" style="margin-top:0">${t.d}</p>` + (g ? them + `<button class="btn green" data-tro="${z}">VÀO CHƠI</button>` : '<p class="center">🔨 Đang dựng, sắp mở cửa. Ghé lại sau nhé!</p>');
    if (sideKey !== 'tro' + h) { sideKey = 'tro' + h; el.innerHTML = h; }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-tro]'); if (b && joined && ds[b.dataset.tro]) { Sound.play('click'); ds[b.dataset.tro].open(); Analytics.log('tro', { game: b.dataset.tro }); } });
  return { side, reg(z, g) { ds[z] = g; }, get: (z) => ds[z], onState() { for (const k in ds) if (ds[k].onState) ds[k].onState(); } };
})();
