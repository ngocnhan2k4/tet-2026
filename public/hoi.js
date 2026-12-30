'use strict';
/* VUI HỘI: đèn trời, pháo hoa, chụp ảnh, ô ăn quan, sổ cá, hồ sơ người chơi. Dùng chung biến với game.js (st, ME, me, sendMsg, $…). */
const Hoi = (() => {
  const V = S.V, H = S.HOI, R = OAQ, B = (label, act, cls = '', data = '', dis = false) => `<button class="btn ${cls}" data-hoi="${act}" ${data} ${dis ? 'disabled' : ''}>${label}</button>`;
  let tab = 'tro', wish = '', kl = null, prof = null, shot = null, want = false;
  const paint = (h) => { if (h === modalKey) return; const y = ($('#modalBody .mscroll') || {}).scrollTop || 0; modalKey = h; $('#modalBody').innerHTML = h; const s = $('#modalBody .mscroll'); if (s) s.scrollTop = y; };

  /* ---- cửa sổ chính ---- */
  function hoiModal() {
    const tabs = [['tro', '🎮 Trò mới'], ['vui', '🎆 Đèn, pháo, ảnh'], ['chu', '🧩 Ô chữ'], ['ga', '🐓 Gà chiến'], ['nieu', '🏺 Đập niêu'], ['ngua', '🐴 Cá ngựa'], ['cot', '♟️ Cờ tướng'], ['caro', '❌⭕ Caro'], ['oaq', '🌰 Ô ăn quan'], ['gapthu', '🧸 Gắp thú'], ['hoca', '🐠 Hồ cá'], ['ca', '🎣 Sổ cá'], ['dau', '📮 Sổ dấu']];
    let h = `<h2>🎪 VUI HỘI</h2><div class="tabs mtabs hoiTabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-hoi="tab" data-k="${k}">${l}</button>`).join('')}</div><div class="mscroll">`;
    if (tab === 'vui') h += `<h4>🏮 Thả đèn trời <small>${sh(H.DEN)}</small></h4><p>Viết một điều ước, đèn bay lên cho cả chợ cùng thấy.</p><input id="hWish" type="text" maxlength="${H.WISH}" placeholder="VD: Năm mới cả nhà mạnh khoẻ" aria-label="Điều ước"><div class="vbtns">${B('🏮 Thả đèn', 'den', 'green')}</div>
      <h4>🎆 Bắn pháo hoa <small>${sh(H.PHAO)}</small></h4><p>Một dàn pháo bắn ngay chỗ bạn đứng, ai ở gần cũng xem được.</p><div class="vbtns">${B('🎆 Bắn pháo hoa', 'phao', 'green')}</div>
      <h4>📸 Chụp ảnh khoe</h4><p>Chụp góc đang nhìn, đóng khung chợ Tết để gửi bạn bè. Miễn phí.</p><div class="vbtns">${B('📸 Chụp ảnh', 'chup', 'green')}</div>`;
    else if (tab === 'oaq') h += `<p>Trò chơi dân gian: bốc dân một ô rồi rải mỗi ô một quân. Rải hết mà ô kế trống, ô sau nữa có quân thì ăn cả ô đó. Quan 10 điểm, dân 1 điểm. Hết hai quan thì ai nhiều điểm hơn là thắng.</p><p class="sub3">Không ăn tiền. Thắng máy từ mức vừa thì ván đầu trong ngày được ${sh(S.OAQ.reward)}.</p>
      <h4>Đánh với máy</h4><div class="vbtns">${S.OAQ.BOTS.map((b, i) => B(`${b.name} · ${['dễ', 'vừa', 'khó'][i]}`, 'bot', i === 1 ? 'green' : '', `data-i="${i}"`)).join('')}</div><h4>Đánh với bạn</h4><p>Đứng gần ai thì trên tên người đó có nút ♟️ để rủ.</p>`;
    else if (tab === 'gapthu') h += `<p>Máy gắp thú như ngoài siêu thị: đưa càng tới ngay trên con thú, chờ bớt đung đưa rồi bấm gắp. Mỗi ngày một lượt miễn phí, chơi thêm ${S.GAP.GIA} phiếu bắn cá một lượt. Có ${S.GAP.THU.length} loại thú bông để sưu tầm.</p><div class="vbtns">${GapThu.nut()}</div>`;
    else if (tab === 'hoca') h += `<p>Hạ được loài nào ở sạp bắn cá thì dùng phiếu quà rước loài đó về nuôi. Chọn cảnh hồ, cho ăn mỗi ngày, khách tới xem thả tim cho bạn.</p><div class="vbtns">${HoCa.nut('', '🐠 Mở hồ cá của tôi')}<button class="btn" data-msg='{"t":"v_go","to":"banca"}'>🐟 Ra sạp bắn cá</button></div>`;
    else if (tab === 'tro') h += Phong.tabHTML();
    else if (tab === 'ngua') h += Ngua.tabHTML();
    else if (tab === 'caro') h += Caro.tabHTML();
    else if (tab === 'cot') h += CoTuong.tabHTML();
    else if (tab === 'dau') {
      const tr = ME.vil.trip || {}, today = ME.vil.day; h += `<p>Tới bục vàng trước mỗi nơi để đóng dấu. Lần đầu được ${sh(V.TRIP.first)} mỗi nơi, đủ khu Danh lam thưởng ${sh(V.TRIP.all)}, đủ bờ Nam thưởng ${sh(V.TRIP.all2)}, đủ vùng cao thưởng ${sh(V.TRIP.all3)}, đủ miền di sản thưởng ${sh(V.TRIP.all4)}, đủ biển đảo thưởng ${sh(V.TRIP.all5)}. Những ngày sau ghé lại được ${sh(V.TRIP.again)}.</p>` +
        V.DANH.map((d, i) => (i === 0 ? '<h4>🏯 Khu Danh lam (phía đông)</h4>' : d.b !== V.DANH[i - 1].b ? (d.b === 5 ? '<h4>🏝️ Biển đảo (ra cầu tàu bãi biển, đi cầu gỗ)</h4>' : d.b === 4 ? '<h4>🏺 Miền di sản (tây nam, theo đường bờ Nam)</h4>' : d.b === 3 ? '<h4>⛰️ Vùng cao (phía tây, qua đồng lúa)</h4>' : '<h4>🌉 Bờ Nam (qua cầu)</h4>') : '') + `<div class="quest ${tr[d.id] ? 'done' : ''}"><div><b>${tr[d.id] ? d.i : '⬜'} ${d.n}</b><small style="display:block">${d.o}${tr[d.id] ? '. ' + d.s : ''}</small></div><div class="qr"><b>${tr[d.id] === today ? 'hôm nay' : tr[d.id] ? 'đã ghé' : 'chưa tới'}</b></div></div>`).join('') + `<div class="vbtns"><button class="btn sm green" data-msg='{"t":"v_go","to":"danhlam"}'>🏯 Tới khu Danh lam</button><button class="btn sm green" data-msg='{"t":"v_go","to":"pho"}'>🌉 Qua bờ Nam</button><button class="btn sm green" data-msg='{"t":"v_go","to":"dao"}'>🏝️ Ra biển đảo</button></div>`;
    } else {
      const mine = ME.prog.stats; h += `<p>Con to nhất bạn từng câu ở bến sông, bờ biển và kỷ lục của cả chợ. Câu đủ 5 loài ở sông thì được danh hiệu "${S.ACHIEVEMENTS.su_ngu.name}", đủ 5 loài ở biển thì được "${S.ACHIEVEMENTS.ngu_phu.name}".</p>` + Object.keys(V.FISH_G).map((id) => {
        const g = mine['w_' + id] || 0, k = kl && kl[id], x = V.item(id); return `<div class="quest ${g ? 'done' : ''}"><div><b>${g ? x.i : '❔'} ${x.n}</b><small style="display:block">${k ? `👑 ${esc(k.n)}: ${V.kg(k.g)}` : kl ? 'Chưa ai ghi kỷ lục' : '...'}</small></div><div class="qr"><b>${g ? V.kg(g) : 'chưa có'}</b></div></div>`;
      }).join('') + `<div class="vbtns"><button class="btn sm green" data-msg='{"t":"v_go","to":"ben"}'>🎣 Ra bến sông</button></div>`;
    }
    paint(h + '</div>'); const w = $('#hWish'); if (w && w._on !== 1) { w._on = 1; w.value = wish; w.addEventListener('input', () => { wish = w.value; }); w.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendWish(); }); }
  }
  function sendWish() { if (wish.trim().length < 2) { $('#hWish').focus(); return; } sendMsg({ t: 'hoi_den', text: wish }); wish = ''; closeModal(); Analytics.log('hoi', { act: 'den' }); }

  /* ---- hồ sơ ---- */
  function profModal() {
    const p = prof; if (!p) return paint('<p class="center">Đang tìm...</p>'); const near = st.players.some((q) => q.id === p.id && p.id !== myId && Math.hypot(q.x - me.x, q.y - me.y) <= S.RPS_RANGE);
    const wear = Object.values(p.equip || {}).filter((id) => S.ITEMS[id]).map((id) => S.ITEMS[id].name), fish = Object.entries(p.fish);
    paint(`<h2>${esc(p.name)}</h2><p class="center">${p.title ? `🎖️ ${esc(p.title)} · ` : ''}${p.on ? '<i class="dot"></i> đang trong chợ' : p.seen ? 'ghé lần cuối ' + new Date(p.seen).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }) : 'đang vắng'}</p><div class="mscroll">
      <div class="row"><span>💰 Tài sản</span><b>${fmt(p.nw)}</b></div>${p.split ? [['🪙 Xu đang có', 'cash'], ['🚗 Xe', 'xe'], ['👘 Đồ mặc, thú cưng', 'gear'], ['🏡 Nhà đất, hàng trong túi', 'vil']].filter(([, k]) => p.split[k]).map(([t, k]) => `<div class="row part"><span>${t}</span><span>${fmt(p.split[k])}</span></div>`).join('') + '<p class="note12">Xe, đồ và nhà đất tính nửa giá mua, vì bán lại chỉ được chừng đó.</p>' : ''}<div class="row"><span>🎲 Ván đã chơi</span><b>${p.games.toLocaleString('vi-VN')}</b></div><div class="row"><span>🎣 Cá đã câu</span><b>${p.nfish.toLocaleString('vi-VN')}</b></div><div class="row"><span>🌾 Nông sản</span><b>${p.crops.toLocaleString('vi-VN')}</b></div><div class="row"><span>♟️ Thắng ô ăn quan</span><b>${p.oaq}</b></div>
      ${wear.length ? `<h4>👘 Đang mặc</h4><p>${wear.join(' · ')}</p>` : ''}${p.own.length ? '<h4>🏡 Nhà đất</h4>' + p.own.map((o) => `<div class="row"><span>${o.nm ? `<b>${esc(o.nm)}</b> · ` : ''}${V.LOTS[o.i].name}, ${o.lv ? V.HOUSES[o.lv].name.toLowerCase() + (o.up ? ' có lầu' : '') : 'đất trống'} ❤️ ${o.hb}</span><button class="btn sm green" data-msg='{"t":"v_go","lot":${o.i}}'>Ghé chơi</button></div>`).join('') : ''}
      ${p.dau && p.dau.length ? `<h4>📮 Dấu danh thắng ${p.dau.length}/${V.DANH.length}</h4><p>${V.DANH.filter((d) => p.dau.includes(d.id)).map((d) => `${d.i} ${d.n}`).join(' · ')}</p>` : ''}
      ${p.ca ? `<h4>🎯 Tay súng bắn cá</h4><div class="tuK"><canvas width="220" height="150" id="tuCa"></canvas><div><b>${S.BANCA.CAP[p.ca.cap][2]} ${S.BANCA.CAP[p.ca.cap][1]}</b><span>📘 Sổ cá ${p.ca.dex}/${p.ca.n} loài</span><span>🥇 ${p.ca.bac[2]} · 🥈 ${p.ca.bac[1]} · 🥉 ${p.ca.bac[0]}</span>${p.ca.to ? `<span>Ăn lớn nhất: ${S.BANCA.FISH[p.ca.to[0]].name}, ${fmt(p.ca.to[1])}</span>` : ''}${p.ca.thi || p.ca.rong ? `<span>${[p.ca.thi ? `🏆 ${p.ca.thi} lần vô địch hội thi` : '', p.ca.rong ? `🐉 ${p.ca.rong} lần gọi Rồng Thần` : ''].filter(Boolean).join(' · ')}</span>` : ''}</div></div>` : ''}
      ${p.thu && p.thu.length ? `<h4>🧸 Thú bông ${p.thu.length}/${S.GAP.THU.length}</h4><div class="tuT">${p.thu.map((k) => `<canvas width="120" height="120" data-thu="${k}" title="${S.GAP.THU[k].n}"></canvas>`).join('')}</div>` : ''}
      ${fish.length ? '<h4>🐟 Con cá to nhất</h4><p>' + fish.map(([id, g]) => `${V.item(id).i} ${V.item(id).n} ${V.kg(g)}`).join(' · ') + '</p>' : ''}
      <h4>🏅 Thành tựu ${p.ach.length}</h4><p>${p.ach.filter((id) => S.ACHIEVEMENTS[id]).map((id) => S.ACHIEVEMENTS[id].name).join(' · ') || 'Chưa có'}</p></div><div class="vbtns">${BanBe.profBtn(p.id, p.bb)}${Thiep.profBtn(p.id, p.name, p.bb)}${p.hc ? HoCa.nut(p.id, `🐠 Hồ cá ${p.hc} con`) : ''}${near ? B('♟️ Rủ đánh ô ăn quan', 'inv', 'green', `data-id="${p.id}"`) : ''}</div>`);
    document.querySelectorAll('#modalBody [data-thu]').forEach((c) => c.getContext('2d').drawImage(GapThu.hinh(+c.dataset.thu), 0, 0, 120, 120)); const c = $('#tuCa'); if (c) { const f = S.BANCA.FISH[p.ca.to ? p.ca.to[0] : 0], x = c.getContext('2d'), z = Math.min(2, 56 / f.r); x.setTransform(1, 0, 0, 1, 0, 0); BancaArt.back(x, 220, 150, 0); x.translate(110, 80); x.scale(z, z); if (f.nac) BancaArt.nac = 3; BancaArt.draw(x, f.id, f.r, 1); BancaArt.nac = 0; }
  }
  function friend(id, s) { if (prof && prof.id === id) { prof.bb = s; if (modalKind === 'prof') profModal(); } }
  function openProf(id) { prof = null; openModal('prof'); sendMsg({ t: 'prof', id }); }

  /* ---- chụp ảnh ---- */
  function snap() { // gọi ngay sau khi vẽ xong một khung hình, lúc ảnh 3D còn trong bộ nhớ
    if (!want) return; want = false; khung([$('#world'), $('#game')], (bl) => { luu(bl); Sound.play('pop'); openModal('photo'); }); Analytics.log('hoi', { act: 'photo' });
  }
  const luu = (bl) => { if (shot) URL.revokeObjectURL(shot.url); shot = { url: URL.createObjectURL(bl), file: new File([bl], 'cho-tet.jpg', { type: 'image/jpeg' }) }; };
  function khung(lop, xong) { // chồng các lớp hình, đóng khung vàng, ghi tên và địa chỉ chợ
    const a = lop[0], w = Math.min(1600, a.width), k = w / a.width, hh = Math.round(a.height * k), c = document.createElement('canvas'), bar = Math.round(w * .07), x = c.getContext('2d');
    c.width = w; c.height = hh + bar; for (const b of lop) x.drawImage(b, 0, 0, w, hh);
    x.fillStyle = '#7a0f14'; x.fillRect(0, hh, w, bar); x.strokeStyle = '#ffd23f'; x.lineWidth = Math.max(4, w * .006); x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, hh + bar - x.lineWidth); x.fillStyle = '#ffd23f'; x.fillRect(0, hh, w, x.lineWidth * .6);
    x.textBaseline = 'middle'; x.fillStyle = '#ffe08a'; x.font = `900 ${bar * .42}px "Segoe UI",sans-serif`; x.textAlign = 'left'; x.fillText('🧧 CHỢ TẾT ĐINH MÙI 2027', bar * .4, hh + bar * .54, w * .55); x.textAlign = 'right'; x.font = `700 ${bar * .3}px "Segoe UI",sans-serif`; x.fillText(`${myName} · ${location.host}`, w - bar * .4, hh + bar * .54, w * .4);
    c.toBlob((bl) => { if (!bl) return addFeed('📸 Máy này chưa chụp được'); xong(bl); }, 'image/jpeg', .9);
  }
  function goiChiaSe() { // kèm link mời: người nhận bấm vào được ngay, người gửi được tính là rủ
    let ru = ''; try { ru = JSON.parse(store.get('chotet_user')).username || ''; } catch { }
    navigator.share({ files: [shot.file], title: 'Chợ Tết', text: `Vào chợ Tết chơi với tui nè! ${location.origin}/${ru ? '?ru=' + encodeURIComponent(ru) : ''}` }).catch(() => { });
  }
  function khoe() { // gửi ảnh vừa lưu; máy không có nút chia sẻ thì tải về
    if (!shot) return; if (navigator.canShare && navigator.canShare({ files: [shot.file] })) return void goiChiaSe(); const l = document.createElement('a'); l.href = shot.url; l.download = 'cho-tet.jpg'; l.click(); addFeed('📸 Đã tải ảnh về máy, gửi bạn bè khoe đi!');
  }
  function photoModal() { if (!shot) return; const can = navigator.canShare && navigator.canShare({ files: [shot.file] }); paint(`<h2>📸 ẢNH CHỢ TẾT</h2><img class="hshot" src="${shot.url}" alt="Ảnh vừa chụp"><div class="vbtns"><a class="btn green" href="${shot.url}" download="cho-tet.jpg">💾 Tải về</a>${can ? B('📤 Chia sẻ', 'share') : ''}${B('📸 Chụp lại', 'chup')}</div>`); }

  /* ---- ô ăn quan ---- */
  let bd = null, shownN = -1, anim = null, pick = -1, had = false; // bd: bàn đang vẽ, chạy theo từng bước rải quân
  const flip = (o, i) => (o.s ? (i + 6) % 12 : i); // ô của mình luôn nằm hàng dưới
  function startAnim(o) { // dựng lại bàn trước nước đi vừa rồi rồi rải từng quân
    const l = o.last; if (!l || !bd || !bd.c[l.i] || document.hidden) { bd = R.clone(o.st); anim = null; return; }
    const steps = R.sow(R.clone(bd), l.s, l.i, l.dir).steps; anim = { steps, k: 0, hand: 0, s: l.s, end: o.st, tm: setInterval(stepAnim, 165) };
  }
  function stepAnim() {
    const a = anim; if (!a) return; const x = a.steps[a.k++];
    if (!x) { clearInterval(a.tm); bd = R.clone(a.end); anim = null; draw(); return; }
    const [t, i, v] = x; if (t === 'u') { a.hand = bd.c[i]; bd.c[i] = 0; } else if (t === 'd') { bd.c[i]++; a.hand--; if (modalKind === 'oaq') Sound.play('click', 60); } else { bd.c[i] = 0; if (R.isQ(i)) bd.q[i / 6] = 0; bd.cap[a.s] += v; if (modalKind === 'oaq') Sound.play('coin', 80); }
    a.at = i; a.t = t; draw();
  }
  const peb = (n) => `<i class="peb">${Array.from({ length: Math.min(n, 12) }, (_, k) => `<u style="--a:${k * 137}deg;--r:${Math.sqrt(k + .4) * 5.4}px"></u>`).join('')}</i>`;
  function draw() {
    const o = ME && ME.oaq; if (modalKind !== 'oaq') return; if (!o || o.ph === 'invite') return paint(`<h2>♟️ Ô ĂN QUAN</h2><p class="center">${o ? `Chờ ${esc(o.foe)} trả lời...` : 'Ván đã xong.'}</p><div class="vbtns">${o ? B('Thôi', 'no') : B('Chơi ván khác', 'again', 'green')}</div>`);
    if (!bd) bd = R.clone(o.st); const b = bd, mine = !anim && o.ph === 'play' && o.turn === o.s && o.go;
    if (pick >= 0 && (!mine || !b.c[pick])) pick = -1;
    const cell = (v) => { const i = flip(o, v), q = R.isQ(i), own = R.sideOf(i) === o.s, hot = anim && anim.at === i, can = mine && own && b.c[i] > 0;
      return `<button class="oq ${q ? 'quan' : ''} ${own ? 'own' : ''} ${hot ? 'hot ' + anim.t : ''} ${pick === i ? 'on' : ''}" ${can ? `data-hoi="pick" data-i="${i}"` : 'disabled'} style="grid-area:c${v}" aria-label="${q ? 'Ô quan' : 'Ô dân'} ${R.worth(b, i)} điểm">${q && b.q[i / 6] ? '<em>🪨</em>' : ''}${peb(b.c[i])}<b>${R.worth(b, i) || ''}</b></button>`; };
    const foe = 1 - o.s, end = o.ph === 'end' && !anim;
    let msg = end ? (o.quit === o.s ? '🏳️ Bạn bỏ ván này' : o.win > 0 ? '🏆 BẠN THẮNG!' : o.win < 0 ? `😵 ${esc(o.foe)} thắng` : '🤝 HOÀ!') : anim ? `${anim.s === o.s ? 'Bạn' : esc(o.foe)} đang rải quân` : mine ? (pick >= 0 ? 'Chọn hướng rải' : 'Tới lượt bạn: chọn một ô bên dưới') : o.turn === o.s ? 'Sắp tới lượt bạn...' : `${esc(o.foe)} đang nghĩ...`;
    paint(`<h2>♟️ Ô ĂN QUAN</h2><div class="oqtop"><span>${esc(o.foe)} <b>${b.cap[foe]}</b></span><span class="oqt">${mine && o.left <= 30 ? `⏳ ${o.left}s` : ''}</span></div><div class="oqb">${Array.from({ length: 12 }, (_, v) => cell(v)).join('')}</div>
      <div class="oqtop"><span>🫵 Bạn <b>${b.cap[o.s]}</b></span><span>${msg}</span></div><div class="vbtns oqact">${end ? B('Chơi ván khác', 'again', 'green') : `${B('◀ Rải trái', 'go', 'green', 'data-d="-1"', pick < 0)}${B('Rải phải ▶', 'go', 'green', 'data-d="1"', pick < 0)}${B('Bỏ ván', 'quit', 'red', 'data-sure="Chắc bỏ?"')}`}</div>`);
  }
  function onState() {
    const o = ME.oaq, on = !!o && o.ph !== 'invite';
    if (o && o.ph === 'play' && !had) { bd = null; shownN = o.n; pick = -1; if (anim) clearInterval(anim.tm); anim = null; if (!window.BANCA_ON) openModal('oaq'); }
    had = !!o && o.ph === 'play';
    if (on && o.n !== shownN) { if (o.n === shownN + 1 && !anim) startAnim(o); else { if (anim) clearInterval(anim.tm); anim = null; bd = R.clone(o.st); } shownN = o.n; pick = -1; }
    else if (on && !anim && o.ph === 'end') bd = bd || R.clone(o.st);
    if (!o) { if (anim) clearInterval(anim.tm); anim = null; bd = null; shownN = -1; }
    if (modalKind === 'oaq') draw(); else if (modalKind === 'hoi') hoiModal(); else if (modalKind === 'prof') profModal();
    const inv = o && o.ph === 'invite', chip = o && o.ph === 'play' && modalKind !== 'oaq';
    setHTML($('#oqask'), inv ? (o.out ? `<b>♟️ Chờ ${esc(o.foe)} trả lời, ${o.left}s</b> ${B('Thôi', 'no', 'sm')}` : `<b>♟️ ${esc(o.foe)} rủ đánh ô ăn quan</b> ${B('Chơi', 'yes', 'sm green')}${B('Để sau', 'no', 'sm')}`) : chip ? B(o.turn === o.s ? '♟️ Tới lượt bạn, mở bàn cờ' : '♟️ Mở bàn ô ăn quan', 'board', 'sm green') : '');
  }

  /* ---- sự kiện: kéo co, đố vui ---- */
  function eventHTML(ev) {
    if (ev.kind === 'keoco') { const k = ME.keo, K = S.KEO; return `<div class="keo"><b class="kr">ĐỎ ${ev.n[0] || '👨‍🌾'}</b><div class="rope"><i style="left:${50 + ev.pos / 2}%">🚩</i></div><b class="kb">${ev.n[1] || '👨‍🌾'} XANH</b></div><button class="btn red ktug" data-hoi="tug">💪 KÉO!${IS_MOBILE ? '' : ' (F)'}</button><small>${k ? `Bạn phe <b>${k.s ? 'XANH' : 'ĐỎ'}</b>, kéo ${k.n} nhịp${k.n < K.MIN ? `, cần ${K.MIN} nhịp mới có thưởng` : ''}` : 'Bấm KÉO để vào phe'}. Thắng ${sh(K.WIN)}, thua ${sh(K.LOSE)}.</small>`; }
    if (ev.ph === 'intro') return '<small>Bà Tám đang lật sách, chuẩn bị trả lời nhé!</small>';
    const L = ['A', 'B', 'C', 'D']; return `<div class="dvq">Câu ${ev.i + 1}/${ev.of} · ${Math.ceil(ev.next / 1000)}s<br><b>${esc(ev.q)}</b></div><div class="dva">${ev.a.map((x, i) => `<button class="btn sm ${ev.right === i ? 'green' : ME.dv === i ? (ev.right >= 0 ? 'red' : 'on') : ''}" data-hoi="ans" data-i="${i}" ${ME.dv >= 0 || ev.right >= 0 ? 'disabled' : ''}>${L[i]}. ${esc(x)}</button>`).join('')}</div><small>${ev.n} người đã trả lời. Đúng ${sh(S.DOVUI.WIN)}, nhanh nhất thêm ${sh(S.DOVUI.FIRST)}.</small>`;
  }
  const tug = () => { sendMsg({ t: 'ev_hit' }); Sound.play('click', 90); };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-hoi]'); if (!b || !joined) return; const a = b.dataset.hoi, i = +b.dataset.i; if (a === 'tug') { tug(); b.blur(); return; } Sound.play('click');
    if (a === 'tab' && b.dataset.k === 'chu') openModal('ochu');
    else if (a === 'tab' && b.dataset.k === 'ga') openModal('gachien');
    else if (a === 'tab' && b.dataset.k === 'nieu') openModal('dapnieu');
    else if (a === 'tab') { tab = b.dataset.k; if (tab === 'ca') sendMsg({ t: 'kyluc' }); hoiModal(); }
    else if (a === 'den') sendWish(); else if (a === 'phao') { sendMsg({ t: 'hoi_phao' }); closeModal(); Analytics.log('hoi', { act: 'phao' }); }
    else if (a === 'chup') { closeModal(); want = true; } else if (a === 'share') goiChiaSe();
    else if (a === 'bot') { closeModal(); sendMsg({ t: 'oq_bot', lv: i }); Analytics.log('oaq', { lv: i }); } else if (a === 'inv') { closeModal(); sendMsg({ t: 'oq_inv', to: b.dataset.id }); }
    else if (a === 'yes' || a === 'no') { sendMsg({ t: 'oq_ans', ok: a === 'yes' }); if (modalKind === 'oaq') closeModal(); } else if (a === 'board') openModal('oaq');
    else if (a === 'pick') { pick = pick === i ? -1 : i; draw(); } else if (a === 'go') { if (pick >= 0) sendMsg({ t: 'oq_go', i: pick, dir: +b.dataset.d }); pick = -1; draw(); }
    else if (a === 'quit') { sendMsg({ t: 'oq_quit' }); closeModal(); } else if (a === 'again') { if (ME.oaq) sendMsg({ t: 'oq_quit' }); tab = 'oaq'; openModal('hoi'); }
    else if (a === 'ans') sendMsg({ t: 'ev_ans', v: i }); else if (a === 'prof') openProf(b.dataset.id);
    b.blur();
  });
  $('#hoiBtn').addEventListener('click', () => openModal('hoi'));
  const show = (k) => { tab = k; openModal('hoi'); };
  function modal(k) { if (k === 'hoi') { if (tab === 'ca') sendMsg({ t: 'kyluc' }); hoiModal(); } else if (k === 'prof') profModal(); else if (k === 'oaq') draw(); else if (k === 'photo') photoModal(); else return false; return true; }
  function onMsg(m) { if (m.k === 'kyluc') kl = m.d; else if (m.k === 'prof') { prof = m.d; if (modalKind === 'prof') profModal(); } }
  return { show, friend, modal, onMsg, onState, eventHTML, snap, tug, khoe, luuAnh: (cv, xong) => khung([cv], (bl) => { luu(bl); xong(); }) };
})();
