'use strict';
/* CỒNG CHIÊNG: bảng năm chiếc cồng ở sân nhà rông. Đánh chơi thì người đứng quanh cùng nghe; "Nhớ nhịp cồng" do games/cong.js giữ nhịp. */
const Cong = (() => {
  const C = S.CONG, SZ = [112, 100, 88, 78, 70], B = (t, a, c = '', off = false) => `<button class="btn ${c}" data-cg="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
  let o = null, hen = [], het = null; // o: { nhip, vt, nghe: đang nghe già làng, qua }
  const con = () => (ME && ME.cg !== undefined ? ME.cg : C.LUOT), gan = () => Math.hypot(me.x / S.TILE - C.X, me.y / S.TILE - C.Y) < C.R;
  function rung(i, sai) { const e = document.querySelector(`[data-go="${i}"]`); window.CONG_HIT = { i, at: performance.now() }; Sound.play('cong' + i, 40); if (!e) return; e.classList.remove('rung', 'sai'); void e.offsetWidth; e.classList.add(sai ? 'sai' : 'rung'); }
  function loi(s) { const e = $('#cgLoi'); if (e) e.innerHTML = s; }
  function nut() {
    const e = $('#cgNut'); if (!e) return; e.innerHTML = o ? `<b>Nhịp ${o.qua + 1}/${C.TOP}</b><span class="cgCham">${o.nhip.map((_, k) => `<i class="${k < o.vt ? 'on' : ''}"></i>`).join('')}</span>` : B(`🎵 Học nhịp với già làng (còn ${con()})`, 'hoc', 'green', con() < 1);
  }
  function render() {
    if (modalKind !== 'cong') return;
    $('#modalBody').innerHTML = `<h2>🔔 CỒNG CHIÊNG TÂY NGUYÊN</h2><div class="cgDan"><div class="cgXa"></div>${SZ.map((s, i) => `<button class="cgC" data-go="${i}" style="--s:${s}px" aria-label="Cồng ${i + 1}"><i></i><small>${i + 1}</small></button>`).join('')}</div>
      <p class="center" id="cgLoi">Bấm vào cồng hoặc phím 1 tới 5. Người đứng quanh sân đều nghe.</p><div class="vbtns center" id="cgNut"></div><p class="center note12">Già làng đánh một nhịp, bạn đánh lại cho đúng. Qua mỗi nhịp được ${sh(C.THUONG)}, nhịp sau dài thêm một tiếng.</p>`; nut();
  }
  const xoa = () => { hen.forEach(clearTimeout); hen = []; };
  function nghe(nhip, qua) {
    xoa(); o = { nhip, vt: 0, nghe: true, qua }; nut(); loi('👂 Lắng nghe già làng...'); const b = Math.max(330, 560 - qua * 26);
    nhip.forEach((i, k) => hen.push(setTimeout(() => { if (modalKind === 'cong') rung(i); }, 750 + k * b))); hen.push(setTimeout(() => { if (o) { o.nghe = false; loi('👉 Tới lượt bạn!'); } }, 750 + nhip.length * b));
  }
  function go(i) { if (modalKind !== 'cong' || (o && (o.nghe || o.vt >= o.nhip.length))) return; if (performance.now() - (go.at || 0) < C.NHANH + 25) return; go.at = performance.now(); rung(i, o && o.nhip[o.vt] !== i); sendMsg({ t: 'cg_go', i }); if (o && o.nhip[o.vt] === i) { o.vt++; nut(); if (o.vt === o.nhip.length) loi('✨ Đúng rồi!'); } }
  function onMsg(m) {
    if (ME && m.con !== undefined) ME.cg = m.con;
    if (m.i !== undefined) { rung(m.i); return; }
    if (m.nhip) { if (m.qua) Sound.play('coin'); if (modalKind === 'cong') nghe(m.nhip, m.qua); return; }
    if (m.het) { xoa(); o = null; nut(); const tien = m.qua ? `, được ${sh(m.qua * C.THUONG)}` : ''; loi(m.qua >= C.TOP ? `🏆 Nhớ trọn cả bài${tien}!` : m.sai !== undefined ? `Lạc nhịp rồi, tiếng đó là cồng số ${m.sai + 1}. Bạn qua ${m.qua} nhịp${tien}.` : `Lâu quá già làng nghỉ tay rồi. Bạn qua ${m.qua} nhịp${tien}.`); if (m.qua >= C.TOP) Sound.play('win'); else if (m.sai !== undefined) setTimeout(() => rung(m.sai), 500); }
  }
  function open() { xoa(); o = null; render(); }
  document.addEventListener('pointerdown', (e) => { const b = e.target.closest && e.target.closest('[data-go]'); if (b) { e.preventDefault(); go(+b.dataset.go); } });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-cg]'); if (b && !o) { Sound.play('click'); sendMsg({ t: 'cg_hoc' }); Analytics.log('cong_chieng', {}); } });
  addEventListener('keydown', (e) => { if (modalKind !== 'cong' || e.repeat || !/^(Digit|Numpad)[1-5]$/.test(e.code)) return; e.preventDefault(); e.stopPropagation(); go(+e.code.slice(-1) - 1); }, true);
  return { open, onMsg, gan };
})();
