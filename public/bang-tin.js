'use strict';
/* BẢNG TIN: chụp cảnh đang chơi, đóng khung có tên và chuyện vừa làm được, đăng cho cả chợ xem; thả cảm xúc, bình luận, trang riêng (games/bangtin.js).
   Chỉ chụp trong game, không nhận ảnh từ máy. Dùng chung biến với game.js (ME, me, myId, sendMsg, session, $…). */
const BangTin = (() => {
  const C = S.BANGTIN, E = (the, id, html = '') => { const e = document.createElement(the); e.id = id; e.className = 'btNoi hidden'; e.innerHTML = html; document.body.append(e); return e; };
  const cam = E('button', 'btCam', '📸'), chip = E('div', 'btChip'), soan = E('div', 'btSoan'); cam.title = 'Chụp ảnh (P)'; cam.setAttribute('aria-label', 'Chụp ảnh'); chip.setAttribute('role', 'status'); soan.setAttribute('role', 'dialog'); soan.setAttribute('aria-label', 'Đăng ảnh');
  const gio = (t) => { const d = (Date.now() - t) / 60000; return d < 1 ? 'vừa xong' : d < 60 ? `${Math.floor(d)} phút trước` : d < 1440 ? `${Math.floor(d / 60)} giờ trước` : new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }); };

  /* ---- chụp ---- */
  let doi = null, van = null, ca = null; // doi: đang chờ khung hình kế tiếp; van: cảnh cuối ván vừa xong; ca: cú ăn lớn vừa rồi
  function chep(lop) { // chép các lớp hình ra một tấm riêng, cạnh dài tối đa bằng cỡ bảng tin nhận
    const a = lop[0]; if (!a || !a.width || !a.height) return null; const k = Math.min(1, 1120 / a.width, 1120 / a.height), c = document.createElement('canvas'); c.width = Math.round(a.width * k); c.height = Math.round(a.height * k);
    const x = c.getContext('2d'); try { for (const b of lop) if (b && b.width) x.drawImage(b, 0, 0, c.width, c.height); } catch { return null; } return c.width >= 200 && c.height >= 120 ? c : null;
  }
  function sau(lop) { if (!doi) return; const f = doi; doi = null; f(chep(lop)); } // gọi ngay sau khi vẽ xong một khung, lúc ảnh 3D còn trong bộ nhớ
  function giu() { const t = $('#vhCv'); let c = null; if (t) c = chep([t]); else if (document.body.classList.contains('phong3d') && Tro3D.sc && Tro3D.cam) { window.World3D.ve(Tro3D.sc, Tro3D.cam); c = chep([$('#world')]); } van = c ? { c, t: Date.now() } : null; } // trò sắp dọn cảnh: giữ lại hình cuối
  function lay(xong) { // lấy hình của thứ đang hiện trên màn
    if (window.BANCA_ON) return xong(chep([$('#bnCv')]));
    if (window.PHONG_ON && $('#vhCv')) return xong(chep([$('#vhCv')]));
    if (window.PHONG_ON && !document.body.classList.contains('phong3d')) return xong(van && Date.now() - van.t < 60000 ? van.c : null);
    let roi = false; const f = (c) => { if (roi) return; roi = true; if (doi === f) doi = null; xong(c); }; doi = f; setTimeout(() => f(null), 1500);
  }
  function thiep(xong) { // màn không có hình để chụp (phòng chờ, ma sói): vẽ tấm thiệp chân dung
    const c = document.createElement('canvas'), x = c.getContext('2d'), im = new Image(); c.width = 1000; c.height = 620; const g = x.createRadialGradient(500, 260, 40, 500, 300, 640); g.addColorStop(0, '#d2303a'); g.addColorStop(1, '#5a0a10'); x.fillStyle = g; x.fillRect(0, 0, 1000, 620);
    x.save(); x.translate(500, 300); x.fillStyle = 'rgba(255,210,63,.13)'; for (let i = 0; i < 18; i++) { x.rotate(Math.PI / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(-60, -760); x.lineTo(60, -760); x.fill(); } x.restore();
    im.onload = () => { x.drawImage(im, 320, 110, 360, 360); xong(c); }; im.onerror = () => xong(c); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Phong.mat(look, '#ffd23f', 99).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="360" '));
  }
  const coHinh = (f) => (c) => (c ? f(c) : thiep(f));
  function khung(a, chu, xong) { // đóng khung vàng, ghi tên và chuyện vừa làm được, nén cho vừa cỡ máy chủ nhận
    const w = a.width, bar = Math.round(Math.max(w * .085, 44)), hh = Math.min(a.height, C.RONG - bar), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w; c.height = hh + bar; x.drawImage(a, 0, 0, w, hh);
    x.fillStyle = '#7a0f14'; x.fillRect(0, hh, w, bar); const l = Math.max(4, w * .006); x.strokeStyle = '#ffd23f'; x.lineWidth = l; x.strokeRect(l / 2, l / 2, w - l, hh + bar - l); x.fillStyle = '#ffd23f'; x.fillRect(0, hh, w, l * .6);
    const d = new Date(), y = hh + bar * .54, phai = chu || `Chợ Tết ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; x.textBaseline = 'middle'; x.fillStyle = '#ffe08a'; x.font = `900 ${bar * .42}px "Segoe UI",sans-serif`; x.textAlign = 'left'; x.fillText('🧧 ' + myName, bar * .4, y, w * .34); x.textAlign = 'right'; x.font = `800 ${bar * (chu ? .4 : .32)}px "Segoe UI",sans-serif`; x.fillStyle = '#fff3d6'; x.fillText(phai, w - bar * .4, y, w * .56);
    const nen = (q) => c.toBlob((b) => { if (!b) return xong(null); if (b.size > C.NANG - 20000 && q > .4) return nen(q - .14); xong(b); }, 'image/jpeg', q); nen(.84);
  }

  /* ---- mời khoe ---- */
  let moi = null, tatMoi = 0, im = {}; // moi: { k, l, s, c }
  function moiKhoe(k, c) { // hiện nút nhỏ, không chắn màn; bấm ✕ thì loại đó im 5 phút
    if (!c || soanMo() || (im[k.l] || 0) > Date.now()) return; moi = { ...k, c }; chip.innerHTML = `<canvas width="168" height="104" aria-hidden="true"></canvas><p>${esc(k.s || 'Khoảnh khắc trúng lớn!')}</p><button class="btn sm green" data-bt="khoe">📸 Khoe</button><button class="btDong" data-bt="thoi" aria-label="Để sau">✕</button>`;
    const x = chip.querySelector('canvas').getContext('2d'), z = Math.max(168 / c.width, 104 / c.height); x.drawImage(c, (168 - c.width * z) / 2, (104 - c.height * z) / 2, c.width * z, c.height * z); chip.classList.remove('hidden'); document.body.classList.add('cochip'); clearTimeout(tatMoi); tatMoi = setTimeout(anMoi, 15000);
  }
  function anMoi() { moi = null; document.body.classList.remove('cochip'); chip.classList.add('hidden'); chip.innerHTML = ''; }
  function coKhoe(k) { // máy chủ báo vừa có chuyện đáng khoe
    if (k.l === 'ca') { ca = { k, t: Date.now() }; setTimeout(() => lay((c) => { if (ca && ca.k === k && !ca.co) moiKhoe(k, c); }), 1500); }
    else if (k.l === 'tro') { const c = van && Date.now() - van.t < 8000 ? van.c : null; setTimeout(() => coHinh((h) => moiKhoe(k, h))(c), 900); } else setTimeout(() => lay((c) => moiKhoe(k, c)), 1000);
  }
  function caLon(cv) { const c = chep([cv]), gan = ca && Date.now() - ca.t < 12000; if (gan) ca.co = true; if (c) moiKhoe(gan ? ca.k : { id: '', l: 'ca', s: '' }, c); } // bắn cá giữ đúng lúc vòng quay trúng lớn đẹp nhất

  /* ---- soạn bài ---- */
  let bai = null, hen = 0; const soanMo = () => !soan.classList.contains('hidden');
  function moSoan(c, k) {
    anMoi(); if (bai && bai.url) URL.revokeObjectURL(bai.url); const b = bai = { k, gui: false, blob: null, url: '' }; for (const q in keys) keys[q] = false; if (chatEl === document.activeElement) chatEl.blur();
    soan.innerHTML = `<form><h2>📸 Đăng lên bảng tin</h2><img alt="Ảnh vừa chụp"><input maxlength="${C.CHU}" placeholder="Viết vài lời (không bắt buộc)" aria-label="Lời ghi" autocomplete="off"><small>Cả chợ đều xem được ảnh này. Ảnh tự xoá sau ${C.GIU / 864e5} ngày, bạn xoá sớm lúc nào cũng được.</small><p class="btLoi" role="alert"></p><div class="btNut"><button class="btn green" type="submit" disabled>Đăng</button><button class="btn" type="button" data-bt="tai">💾 Lưu về máy</button><button class="btn" type="button" data-bt="dongsoan">Thôi</button></div></form>`;
    window.BT_SOAN = true; soan.classList.remove('hidden'); khung(c, k ? k.s : '', (bl) => { if (bai !== b) return; if (!bl) return loi('Máy này chưa chụp được ảnh.'); b.blob = bl; b.url = URL.createObjectURL(bl); soan.querySelector('img').src = b.url; soan.querySelector('[type=submit]').disabled = false; }); if (!IS_MOBILE) soan.querySelector('input').focus();
  }
  function dongSoan() { clearTimeout(hen); if (bai && bai.url) URL.revokeObjectURL(bai.url); bai = null; window.BT_SOAN = false; soan.classList.add('hidden'); soan.innerHTML = ''; }
  function loi(s) { clearTimeout(hen); const e = soan.querySelector('.btLoi'), n = soan.querySelector('[type=submit]'); if (!e) return; e.textContent = s; if (bai) bai.gui = false; n.textContent = 'Đăng'; n.disabled = !(bai && bai.blob); }
  async function dang() {
    const b = bai; if (!b || !b.blob || b.gui) return; b.gui = true; const n = soan.querySelector('[type=submit]'), s = soan.querySelector('input').value.trim(); n.disabled = true; n.textContent = 'Đang đăng...'; soan.querySelector('.btLoi').textContent = '';
    let d = null; try { const r = await fetch('/api/anh', { method: 'POST', headers: { Authorization: 'Bearer ' + session, 'Content-Type': 'image/jpeg' }, body: b.blob }); d = await r.json(); } catch { }
    if (bai !== b) return; if (!d || !d.ok) return loi((d && d.error) || 'Mạng lỗi, bấm đăng lại nhé'); sendMsg({ t: 'bt_dang', s, k: b.k ? b.k.id : undefined }); hen = setTimeout(() => loi('Chưa thấy chợ trả lời, bấm đăng lại nhé'), 9000); Analytics.log('bangtin', { act: 'dang', l: b.k ? b.k.l : 'anh' });
  }
  function tai() { // điện thoại mở bảng lưu hoặc gửi ảnh, máy tính thì tải về
    if (!bai || !bai.blob) return; const f = new File([bai.blob], 'cho-tet.jpg', { type: 'image/jpeg' }); if (IS_MOBILE && navigator.canShare && navigator.canShare({ files: [f] })) return void navigator.share({ files: [f] }).catch(() => { });
    const l = document.createElement('a'); l.href = bai.url; l.download = 'cho-tet.jpg'; l.click();
  }
  function chup() { if (!joined || soanMo()) return; Sound.play('pop'); const k = moi; if (k) return moSoan(k.c, k.id ? k : null); lay(coHinh((c) => moSoan(c, null))); }

  /* ---- xem bảng tin ---- */
  let tab = 'moi', ai = '', tin = [], het = true, ho = null, mot = '', bao = null, cho = false, soMoi = 0;
  const B = (chu, viec, lop = '', them = '') => `<button class="btn ${lop}" data-bt="${viec}" ${them}>${chu}</button>`, mat = (b) => Phong.mat(b.lk, '#ffd23f', parseInt(b.id.slice(0, 6), 16) || 1);
  const timHTML = (b) => C.TIM.map((t, i) => `<button class="${b.toi === i ? 'on' : ''}" data-bt="tim" data-id="${b.id}" data-k="${i}" aria-pressed="${b.toi === i}" aria-label="${['Thả tim', 'Cười', 'Wow'][i]}, ${b.t[i]}">${t} ${b.t[i] || ''}</button>`).join('') + `<span>${b.nb ? `${b.nb} bình luận` : ''}</span>`;
  const blHTML = (b) => (b.nb > b.bl.length ? `<div><button data-bt="het" data-id="${b.id}">Xem cả ${b.nb} bình luận</button></div>` : '') + b.bl.map((c) => `<div><p><b>${esc(c.n)}</b> ${esc(c.s)} <small>${gio(c.at)}</small></p>${c.x ? `<button data-bt="xbl" data-id="${b.id}" data-c="${esc(c.id)}" aria-label="Xoá bình luận">Xoá</button>` : ''}</div>`).join('');
  const baiHTML = (b) => `<article class="btBai" data-bai="${b.id}"><div class="btDau">${mat(b)}<button class="btTen" data-bt="trang" data-id="${esc(b.u)}"><b>${esc(b.n)}</b><small>${b.ti ? esc(b.ti) + ' · ' : ''}${gio(b.at)}</small></button>${b.x ? `<button class="btXoa" data-bt="xoa" data-id="${b.id}" data-sure="Chắc xoá?">Xoá</button>` : ''}</div><img class="btAnh" src="/bt/${b.id}.jpg" width="${b.w}" height="${b.h}" loading="lazy" alt="${esc(b.kh || b.s || 'Ảnh của ' + b.n)}">${b.s ? `<p class="btLoiG">${esc(b.s)}</p>` : ''}<div class="btT">${timHTML(b)}</div><div class="btBl">${blHTML(b)}</div><form class="btG" data-id="${b.id}"><input maxlength="${C.BL}" placeholder="Viết bình luận..." aria-label="Bình luận" autocomplete="off"><button class="btn sm">Gửi</button></form></article>`;
  const o = (b) => `<button data-bt="bai" data-id="${b.id}" aria-label="${esc(b.kh || b.s || 'Xem ảnh')}"><img src="/bt/${b.id}.jpg" loading="lazy" alt=""><span>❤️ ${b.t[0] + b.t[1] + b.t[2]} 💬 ${b.nb}</span></button>`;
  const dau = () => `<h2>📰 BẢNG TIN</h2><div class="btTab"><button class="tab ${tab === 'moi' ? 'on' : ''}" data-bt="tab" data-k="moi">Mới nhất</button><button class="tab ${tab === 'trang' && ai === myId ? 'on' : ''}" data-bt="tab" data-k="toi">Trang của tôi</button><button class="tab ${tab === 'bao' ? 'on' : ''}" data-bt="tab" data-k="bao">Thông báo${soBao() ? ` (${soBao()})` : ''}</button></div>`, soBao = () => (ME && ME.bt ? ME.bt[1] : 0);
  function ve() {
    if (modalKind !== 'bangtin') return; const them = het || cho ? '' : `<p class="center">${B('Xem thêm', 'them')}</p>`; let h = dau() + '<div class="mscroll">';
    if (tab === 'bao') h += !bao ? '<p class="center">Đang tìm...</p>' : bao.length ? `<div class="btBao">${bao.map((x) => `<button data-bt="bai" data-id="${x.id}">${x.k === 'tim' ? `${C.TIM[x.s] || '❤️'} <b>${esc(x.n)}</b> thả cảm xúc vào ảnh của bạn` : `💬 <b>${esc(x.n)}</b>: ${esc(x.s)}`}<small>${gio(x.at)}</small></button>`).join('')}</div>` : '<p class="center">Chưa có ai thả tim hay bình luận. Đăng thử một tấm xem!</p>';
    else if (mot) { const b = tin.find((x) => x.id === mot); h += `<p>${B('← Quay lại', 'lui', 'sm')}</p>` + (b ? baiHTML(b) : '<p class="center">Đang tìm...</p>'); }
    else if (tab === 'trang') h += !ho ? '<p class="center">Đang tìm...</p>' : `<div class="btHo">${Phong.mat(ho.lk, '#ffd23f', 7)}<div><h3>${esc(ho.n)}</h3><p>${ho.ti ? `🎖️ ${esc(ho.ti)} · ` : ''}${ho.bai} ảnh · ${ho.tim} cảm xúc · ${ho.bl} bình luận</p><p>${ho.id === myId ? B('📸 Chụp ảnh mới', 'chup', 'sm green') : `<button class="btn sm" data-hoi="prof" data-id="${esc(ho.id)}">Xem hồ sơ</button>`}</p></div></div>${tin.length ? `<div class="btLuoi">${tin.map(o).join('')}</div>` : `<p class="center">${ho.id === myId ? 'Bạn chưa đăng ảnh nào.' : 'Chưa có ảnh nào.'}</p>`}${them}`;
    else h += `<button class="btn sm green btMoi ${soMoi ? '' : 'hidden'}" data-bt="tab" data-k="moi">↑ Có ảnh mới</button>${B('📸 Chụp cảnh đang chơi', 'chup', 'green btMoi')}${tin.length ? tin.map(baiHTML).join('') : `<p class="center">${cho ? 'Đang tìm...' : 'Bảng tin còn trống. Đăng tấm đầu tiên đi!'}</p>`}${them}`;
    const s = $('#modalBody .mscroll'), y = s ? s.scrollTop : 0; $('#modalBody').innerHTML = h + '</div>'; const s2 = $('#modalBody .mscroll'); if (s2) s2.scrollTop = ve.dau ? 0 : y; ve.dau = false;
  }
  function tai1(truoc) { cho = true; if (!truoc) { tin = []; ho = null; het = true; } sendMsg({ t: 'bt_ds', ai: tab === 'trang' ? ai : undefined, truoc }); setTimeout(() => { if (cho) { cho = false; ve(); } }, 4000); }
  function sang(k, id) { tab = k; ai = id || ''; mot = ''; soMoi = 0; ve.dau = true; if (k === 'bao') { bao = null; sendMsg({ t: 'bt_tb' }); } else tai1(0); ve(); }
  function mo() { if (mo.san) { mo.san = false; return ve(); } sang('moi'); }
  const trang = (id) => { if (modalKind !== 'bangtin') { mo.san = true; openModal('bangtin'); } sang('trang', id); };
  function xem(id) { mot = id; ve.dau = true; if (tab === 'bao') { tab = 'moi'; tin = []; het = true; } sendMsg({ t: 'bt_xem', id }); ve(); }
  function capNhat(b) { // chỉ thay phần cảm xúc và bình luận, khỏi mất chữ đang gõ
    const e = document.querySelector(`#modalBody [data-bai="${b.id}"]`); if (!e) return; e.querySelector('.btT').innerHTML = timHTML(b); e.querySelector('.btBl').innerHTML = blHTML(b);
  }
  function onMsg(m) {
    if (m.khoe) return coKhoe(m.khoe);
    if (m.dang) { dongSoan(); addFeed('📸 Đã đăng lên bảng tin', 'win'); if (modalKind === 'bangtin') sang('moi'); return; }
    if (m.loi) return loi(m.loi);
    if (m.tb) { bao = m.tb; return tab === 'bao' ? ve() : undefined; }
    if (m.ds) { const d = m.ds; if (d.ai !== (tab === 'trang' ? ai : '') || tab === 'bao') return; cho = false; const co = new Set(d.truoc ? tin.map((b) => b.id) : []); tin = d.truoc ? [...tin, ...d.tin.filter((b) => !co.has(b.id))] : d.tin; het = !!d.het; if (d.ho) ho = d.ho; if (!mot) ve(); return; }
    if (m.tin) { const b = m.tin, i = tin.findIndex((x) => x.id === b.id); if (i < 0) { if (mot === b.id) { tin.push(b); ve(); } return; } const cu = tin[i]; if (!m.du && cu.du) { tin[i] = { ...b, bl: cu.bl, du: true }; if (b.nb !== cu.nb && modalKind === 'bangtin') sendMsg({ t: 'bt_xem', id: b.id }); } else tin[i] = { ...b, du: !!m.du }; return capNhat(tin[i]); }
    if (m.mat) { const n = tin.length; tin = tin.filter((b) => b.id !== m.mat); if (mot === m.mat) { mot = ''; if (modalKind === 'bangtin') addFeed('Bài này không còn nữa'); ve(); } else if (tin.length !== n) { const e = document.querySelector(`#modalBody [data-bai="${m.mat}"]`); if (e) e.remove(); else ve(); } }
  }
  function onState() {
    const b = ME && ME.bt; cam.classList.toggle('hidden', !joined); if (!b) return; const n = b[0] + b[1], s = n ? (n > 99 ? '99+' : String(n)) : ''; let i = $('#btBtn i'); if (!i) { i = document.createElement('i'); $('#btBtn').append(i); } if (i.textContent !== s) { i.textContent = s; $('#btBtn').setAttribute('aria-label', n ? `Bảng tin, ${n} tin mới` : 'Bảng tin'); }
    if (modalKind === 'bangtin' && tab === 'moi' && !cho && b[0] && !soMoi) { soMoi = b[0]; const e = $('#modalBody .btMoi'); if (e) e.classList.remove('hidden'); } else if (!b[0]) soMoi = 0;
  }

  document.addEventListener('click', (e) => {
    if (e.target === cam) { chup(); return cam.blur(); } const b = e.target.closest('[data-bt]'); if (!b || !joined || b.disabled) return; const v = b.dataset.bt, id = b.dataset.id; Sound.play('click');
    if (v === 'khoe') { const k = moi; if (k) moSoan(k.c, k.id ? k : null); } else if (v === 'thoi') { if (moi) im[moi.l] = Date.now() + 300000; anMoi(); } else if (v === 'dongsoan') dongSoan(); else if (v === 'tai') tai();
    else if (v === 'chup') { closeModal(); chup(); } else if (v === 'tab') { const k = b.dataset.k; sang(k === 'toi' ? 'trang' : k, k === 'toi' ? myId : ''); } else if (v === 'trang') trang(id); else if (v === 'bai') xem(id); else if (v === 'lui') { mot = ''; if (!tin.length || tin.length === 1) sang(tab, ai); else { ve.dau = true; ve(); } }
    else if (v === 'them') { if (!cho && tin.length) { tai1(tin[tin.length - 1].at); b.disabled = true; b.textContent = 'Đang tải...'; } } else if (v === 'tim') sendMsg({ t: 'bt_tim', id, k: +b.dataset.k }); else if (v === 'het') sendMsg({ t: 'bt_xem', id }); else if (v === 'xbl') sendMsg({ t: 'bt_xbl', id, c: b.dataset.c }); else if (v === 'xoa') sendMsg({ t: 'bt_xoa', id });
  });
  document.addEventListener('submit', (e) => {
    if (soan.contains(e.target)) { e.preventDefault(); return void dang(); } if (!e.target.classList.contains('btG')) return; e.preventDefault(); const i = e.target.querySelector('input'), s = i.value.trim(); if (!s) return; sendMsg({ t: 'bt_bl', id: e.target.dataset.id, s }); i.value = '';
  });
  const chan = (e) => { if (!soanMo()) return; e.stopImmediatePropagation(); if (e.type === 'keydown' && e.key === 'Escape') dongSoan(); }; addEventListener('keydown', chan, true); addEventListener('keyup', chan, true); // đang soạn thì phím không điều khiển nhân vật
  addEventListener('keydown', (e) => { if (e.code !== 'KeyP' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !joined || modalKind || /INPUT|TEXTAREA/.test(document.activeElement && document.activeElement.tagName)) return; e.preventDefault(); chup(); }, true);
  $('#btBtn').addEventListener('click', () => openModal('bangtin'));
  return { chup, sau, giu, caLon, onMsg, onState, mo, trang };
})();
