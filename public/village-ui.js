'use strict';
/* LÀNG QUANH CHỢ: bảng điều khiển, bản đồ, túi đồ, nút hành động. Dùng chung biến với game.js (st, ME, me, sendMsg, $…). */
const Vil = (() => {
  const V = S.V, L = {}, ST = {}; let off = 0, tab = {}, ask = null, mapSel = -1, giftTo = null, actKey = '', wasBite = false;
  const now = () => Date.now() + off, my = () => (ME && ME.vil) || { bag: {}, jobs: {}, inside: null };
  const js = (o) => esc(JSON.stringify(o));
  const B = (label, msg, cls = '', dis = false, cost = 0) => `<button class="btn sm ${cls}" data-msg='${js(msg)}' ${cost >= 1e6 ? `data-sure="Chắc chưa? -${sh(cost)}"` : ''} ${dis ? 'disabled' : ''}>${label}</button>`; // nút gửi thẳng lệnh lên server
  const qn = {}; // số lượng đang chọn khi bán, nấu (nhớ theo món)
  const stepper = (key, max) => { const n = Math.max(1, Math.min(qn[key] || 1, max)); return [n, max > 1 ? U('−', { qk: key, qv: n - 1 }) + `<b class="qn">${n}</b>` + U('+', { qk: key, qv: Math.min(max, n + 1) }) + (max > 10 ? U('+10', { qk: key, qv: Math.min(max, n + 10) }) : '') : '']; };
  const U = (label, ui, cls = '') => `<button class="btn sm ${cls}" data-ui='${js(ui)}'>${label}</button>`; // nút chỉ đổi giao diện
  const left = (ts) => `<i class="vt" data-until="${ts}">${dur(ts - now())}</i>`; // đồng hồ đếm ngược, tự chạy mà không vẽ lại bảng
  function dur(ms) { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}g${String(m).padStart(2, '0')}p` : `${m}:${String(s % 60).padStart(2, '0')}`; }
  const span = (ms) => (ms >= 3600000 ? ms / 3600000 + ' giờ' : Math.round(ms / 6000) / 10 + ' phút'); // thời lượng cố định
  const it = (id) => V.item(id), nm = (id) => it(id).i + ' ' + it(id).n, bagN = (id) => my().bag[id] || 0;
  // túi đồ chia ba ngăn cho khỏi bán nhầm (góp ý của người chơi)
  const byKind = (ids, draw, box) => [['🌾 Nông sản, nguyên liệu', (id) => !V.FURN[id] && !V.CRAFT[id]], ['🍱 Món làm ra', (id) => !V.FURN[id] && V.CRAFT[id]], ['🛋️ Đồ bày nhà', (id) => V.FURN[id]]]
    .map(([title, is]) => { const list = ids.filter(is); return list.length ? `<h4>${title}</h4>` + (box ? `<div class="vgrid big">${list.map(draw).join('')}</div>` : list.map(draw).join('')) : ''; }).join('');
  const mine = (i) => L[i] && L[i].o === myId, rented = (l) => !!(l.rent && l.rent.tenant && l.rent.until > now()), farmer = (l) => (rented(l) ? l.rent.tenant : l.o);
  const myLots = () => V.LOTS.map((_, i) => i).filter(mine);
  const myFields = () => V.LOTS.map((_, i) => i).filter((i) => V.LOTS[i].field && L[i] && rented(L[i]) && farmer(L[i]) === myId);
  const ripe = (l) => l.pl.filter((p) => p && p.by === myId && V.readyAt(p) <= now()).length, dry = (l) => l.pl.filter((p) => p && !p.w && V.readyAt(p) > now()).length;
  const eggs = (l) => (l.h ? Math.min(V.EGG_CAP, Math.max(0, Math.floor((now() - l.ea) / V.EGG_MS))) * l.h : 0);
  const value = (i) => V.landValue(i, L[i].lv, L[i].up), minBid = (l) => (l.auc ? Math.ceil(Math.round(l.auc.amt * (1 + V.BID_STEP)) / 1000) * 1000 : V.FRONT_MIN);
  const tabs = (k, list) => { const cur = list.some(([a]) => a === tab[k]) ? tab[k] : (tab[k] = list[0][0]); return [cur, `<div class="tabs vtabs">${list.map(([a, t]) => `<button class="tab ${a === cur ? 'on' : ''}" data-ui='${js({ tab: k, to: a })}'>${t}</button>`).join('')}</div>`]; };
  const row = (a, b, sub = '') => `<div class="item"><div>${a}${sub ? `<div class="perk note">${sub}</div>` : ''}</div><div class="acts">${b}</div></div>`;

  function onMsg(m) {
    off = m.now - Date.now(); if (m.full) for (const k in ST) delete ST[k];
    if (pv && m.l[pv.i]) pv = null; for (const k in m.l) { L[k] = m.l[k]; V.levels[k] = m.l[k].lv; V.ups[k] = m.l[k].up; } for (const k in m.s) if (m.s[k]) ST[k] = m.s[k]; else delete ST[k];
    if (fresh && m.l[fresh.i]) { const d = m.l[fresh.i].d; if (d.length === fresh.n + 1 && d[fresh.n].id === fresh.id && Date.now() - fresh.at < 4000) sel = { i: fresh.i, k: fresh.n, id: fresh.id }; fresh = null; }
    pend.push(m); flush(); mapDirty = true;
  }
  const pend = []; let mapDirty = true, pv = null; // pv: kiểu đang xem thử, chỉ mình thấy
  function draw3d(i, d) { pend.push({ l: { [i]: d }, s: {} }); flush(); }
  function endPreview() { if (!pv) return; const i = pv.i; clearTimeout(pv.tm); pv = null; draw3d(i, L[i]); sideKey = ''; renderSide(); }
  function preview(i, k, v) { if (pv) clearTimeout(pv.tm); pv = { i, k, v, tm: setTimeout(endPreview, 10000) }; draw3d(i, { ...L[i], [V.STYLE_KEY[k]]: v }); sideKey = ''; renderSide(); }
  function flush() { if (window.World3D && W3) while (pend.length) W3.village(pend.shift(), now); }

  /* ---- khu nào đang đứng ---- */
  function place() {
    const r = V.roomAt(me.x, me.y); if (r >= 0) return 'room'; const i = V.lotAt(me.x, me.y); return i >= 0 && L[i] ? 'lot' : null;
  }
  const lotHere = () => { const r = V.roomAt(me.x, me.y); return r >= 0 ? r : V.lotAt(me.x, me.y); };
  function label(z) {
    if (z === 'lot') { const i = lotHere(), l = L[i]; if (V.LOTS[i].field) return `🌾 ${V.LOTS[i].name} · ${!rented(l) ? 'cho thuê' : farmer(l) === myId ? 'bạn đang thuê' : l.rent.tn}`; return !l.o ? `🏡 ${V.LOTS[i].name} · ${l.auc ? 'đấu giá' : 'đất trống'}` : mine(i) ? '🏡 Đất của bạn' : `🏡 ${l.nm || 'Nhà ' + l.on}`; }
    return { room: '🛋️ Bày trí nhà', choque: '🧺 Chợ quê · mua bán', nhalang: '🏛️ Nhà làng · nhà đất', xuong: '🔨 Xưởng nghề', chonoi: '🛶 Chợ nổi · bán cho ghe' }[z];
  }
  function side(el, z) {
    const h = z === 'lot' ? sideLot(lotHere()) : z === 'room' ? sideRoom(lotHere()) : z === 'choque' ? sideChoQue() : z === 'nhalang' ? sideNhaLang() : z === 'chonoi' ? sideGhe() : sideXuong();
    if (h !== sideKey) { const y = el.scrollTop; el.innerHTML = h; sideKey = h; el.scrollTop = y; }
  }
  setInterval(() => { for (const e of document.querySelectorAll('.vt')) e.textContent = dur(+e.dataset.until - now()); }, 500);

  /* ---- lô đất ---- */
  function sideField(i) { // ruộng làng cho thuê
    const l = L[i], F = V.FIELD, me1 = rented(l) && farmer(l) === myId, other = myFields().filter((k) => k !== i), price = other.length ? F.more : F.price; let h = `<h3>🌾 ${V.LOTS[i].name.toUpperCase()}</h3>`;
    if (me1) return h + (l.rent.grace ? `<p class="note12">⏳ Hết hạn thuê rồi. Ruộng giữ cây non cho bạn tới khi chín, còn ${left(l.rent.until)}. Muốn trồng thêm thì gia hạn.</p>` : `<p class="note12">🔑 Bạn đang thuê, còn ${left(l.rent.until)}.</p>`) + garden(i, false) + (l.rent.until - now() <= F.ms ? `<div class="vbtns">${B(`🔑 Gia hạn thêm 24 giờ ${sh(l.rent.price)}`, { t: 'v_field', lot: i }, '', ME.money < l.rent.price)}</div>` : '');
    if (rented(l)) return h + `<p>🔑 <b>${esc(l.rent.tn)}</b> đang thuê, còn ${left(l.rent.until)}.</p>` + (dry(l) ? `<div class="vbtns">${B(`💧 Tưới hộ (+${sh(V.HELP)})`, { t: 'v_water', lot: i })}</div>` : '');
    return h + `<p>Ruộng của làng, có ${V.plots(i)} luống trồng rau, nếp, gừng, dưa, và tối đa ${F.tree} luống đào, mai. Không cần có đất cũng thuê được.</p>` + (other.length >= F.max ? `<p class="note12">Bạn đang thuê ${other.map((k) => V.LOTS[k].name).join(' và ')} rồi. Mỗi người tối đa ${F.max} thửa.</p>` : (other.length ? `<p class="note12">Bạn đang thuê ${V.LOTS[other[0]].name}. Thửa thứ hai giá ${sh(F.more)} một ngày.</p>` : '') + `<div class="vbtns">${B(`🌾 Thuê 24 giờ ${sh(price)}`, { t: 'v_field', lot: i }, 'green', ME.money < price)}</div>`) + '<p class="note12">Hết hạn thì cây chín về túi bạn, cây non được giữ tới khi chín.</p>';
  }
  function sideLot(i) {
    if (V.LOTS[i].field) return sideField(i);
    const l = L[i], P = V.LOTS[i]; let h = `<h3>🏡 ${P.name.toUpperCase()}${P.front ? ' ⭐' : ''}</h3>`;
    if (!l.o) return h + (P.front ? aucBox(i) : `<p>Đất trống, đang chờ chủ. Có ${V.PLOTS} luống để trồng trọt, xây được nhà 3 cấp.</p>` + (myLots().some((k) => !V.LOTS[k].front && !V.LOTS[k].bien === !P.bien) ? `<p class="note12">Bạn đã có một lô ${P.bien ? 'nhà biển' : 'thường'} rồi. Mỗi người giữ một lô thường, một lô nhà biển và một lô mặt tiền.</p>` : B(`🏡 Mua đất ${sh(V.landValue(i, 0))}`, { t: 'v_land', lot: i }, 'green')));
    if (mine(i)) {
      const [c, t] = tabs('lot', [['vuon', '🌱 Vườn'], ['nha', '🏠 Nhà'], ['kieu', '🎨 Sửa nhà'], ['nghe', '💼 Nghề'], ['dat', '📜 Đất']]); h += t;
      return h + (c === 'vuon' ? (farmer(l) === myId ? garden(i, true) : `<p>🔑 ${esc(l.rent.tn)} đang thuê vườn, còn ${left(l.rent.until)}.</p>`) : c === 'nha' ? houseTab(i) : c === 'kieu' ? styleTab(i) : c === 'nghe' ? ngheTab(i) : guestBox(i) + landTab(i));
    }
    h += guestBox(i) + `${l.nm ? `<p class="center">🪧 <b>${esc(l.nm)}</b></p>` : ''}<p>Chủ nhà: <b>${esc(l.on)}</b> · ${l.lv ? V.HOUSES[l.lv].name : 'chưa xây nhà'}</p>`;
    if (farmer(l) === myId) h += `<p class="note12">🔑 Bạn đang thuê vườn này, còn ${left(l.rent.until)}</p>` + garden(i, false);
    else h += `<div class="vbtns">${l.lv ? B('🚪 Vào chơi', { t: 'v_enter', lot: i }, 'green') : ''}${dry(l) ? B(`💧 Tưới hộ (+${sh(V.HELP)})`, { t: 'v_water', lot: i }) : ''}</div>`;
    if (l.sale) h += row(`<b>Đang rao bán</b> <span class="price">${sh(l.sale)}</span>`, B('Mua', { t: 'v_buy', lot: i, price: l.sale }, 'green', false, l.sale), l.lv ? 'Bán kèm nhà và gà' : 'Đất chưa có nhà');
    if (l.rent && !rented(l)) h += row(`<b>Cho thuê vườn 24 giờ</b> <span class="price">${sh(l.rent.price)}</span>`, B('Thuê', { t: 'v_rentin', lot: i, price: l.rent.price }, 'green'), `${V.plots(i)} luống, hết hạn thì cây về túi bạn`);
    return h + '<p class="note12">Ghé nhà đầu tiên trong ngày là xông đất, cả hai cùng được lì xì. Hàng xóm chỉ giúp nhau, không ai hái trộm được.</p>';
  }
  function aucBox(i) {
    const l = L[i], m = minBid(l); if (l.auc && l.auc.until <= now()) return '<p>🔨 Đang chốt giá...</p>';
    return `<p>Đất mặt tiền sát chợ: ${V.FRONT_PLOTS} luống, bán theo đấu giá.</p>` + (l.auc ? `<p>Giá cao nhất: <b>${sh(l.auc.amt)}</b> của <b>${esc(l.auc.n)}</b>, còn ${left(l.auc.until)}</p>` : `<p>Chưa ai trả giá. Người đầu tiên trả thì bắt đầu đếm ${V.BID_MS / 60000} phút.</p>`) +
      (l.auc && l.auc.by === myId ? '<p class="okmsg">Bạn đang dẫn đầu!</p>' : `<div class="vbtns">${B(`🔨 Trả ${sh(m)}`, { t: 'v_bid', lot: i, amt: m }, 'green', ME.money < m)}${U('Giá khác...', { ask: 'bid', lot: i })}</div>`) + '<p class="note12">Tiền trả giá được giữ lại, ai vượt thì bạn được hoàn ngay.</p>';
  }
  function khoRow(i) { // phần của chủ, người làm cất sẵn
    const kho = Object.entries((my().tho || {}).kho || {}).map(([c, n]) => [c, Math.floor(n + 1e-6)]).filter(([, n]) => n > 0);
    return kho.length ? row(`🧑‍🌾 <b>Trong kho:</b> ${kho.map(([c, n]) => `${it(c).i} ${n}`).join(' · ')}`, B('🧺 Lấy hết', { t: 'v_tholay', lot: i }, 'green')) : '';
  }
  function handBox(i) { // người làm: tự chăm vườn khi chủ vắng
    const q = my().tho, on = q && q.c && q.lot >= 0, here = on && q.lot === i;
    let h = `<h4>🧑‍🌾 Người làm</h4><p>${here ? `Đang trồng <b>${nm(q.c)}</b> mỗi khi bạn vắng.` : on ? `Đang làm ở ${V.LOTS[q.lot].name}. Chọn cây dưới đây để chuyển qua vườn này.` : 'Bạn thoát ra hay đứng yên 5 phút thì người làm tự hái và gieo lại. Chọn cây để thuê:'}</p>`;
    h += `<div class="vbtns">${V.FIELD.crops.map((c) => B(nm(c), { t: 'v_tho', lot: i, c }, here && q.c === c ? 'green' : '', here && q.c === c)).join('')}${on ? B('Cho nghỉ', { t: 'v_thonghi' }) : ''}</div>`;
    return h + `<p class="note12">Không tốn xu trong ví: người làm tự mua giống và giữ nửa phần lời làm công, còn lại vào kho của bạn. Mỗi ngày làm tối đa ${span(V.HAND.ms)}, bạn vắng quá ${V.HAND.gone / 864e5} ngày thì nghỉ.</p>`;
  }
  function garden(i, own) {
    const l = L[i], r = ripe(l), d = dry(l), empty = l.pl.filter((p) => !p).length;
    let h = `<div class="vplots">${l.pl.map((p) => (!p ? '<div class="vp"><b>·</b><small>trống</small></div>' : `<div class="vp ${V.readyAt(p) <= now() ? 'ripe' : ''}"><b>${it(p.c).i}</b><small>${V.readyAt(p) <= now() ? 'chín!' : left(V.readyAt(p))}${p.w ? ' 💧' : ''}${p.h ? ' 🧑‍🌾' : ''}</small></div>`)).join('')}</div>`;
    h += `<div class="vbtns">${B(`🧺 Thu hoạch${r ? ` (${r})` : ''}`, { t: 'v_harvest', lot: i }, r ? 'green' : '', !r)}${B('💧 Tưới', { t: 'v_water', lot: i }, '', !d)}</div>`;
    if (own) h += khoRow(i);
    const F = V.FIELD, big = (c) => V.LOTS[i].field && !F.crops.includes(c), room = F.tree - l.pl.filter((p) => p && big(p.c)).length;
    if (empty) h += `<h4>Gieo ${empty} luống trống</h4>` + Object.entries(V.CROPS).map(([c, x]) => { const no = big(c) && room <= 0; return row(`<b>${nm(c)}</b> <span class="price">${sh(x.seed)}</span>`, B('1 luống', { t: 'v_plant', lot: i, c, one: 1 }, '', no) + B(big(c) ? `Gieo ${Math.max(0, Math.min(room, empty))}` : 'Gieo hết', { t: 'v_plant', lot: i, c }, 'green', no), `${span(x.ms)}, thu ${x.y} × ${sh(it(c).v)}`); }).join('') + (V.LOTS[i].field ? `<p class="note12">Ruộng thuê trồng được tối đa ${F.tree} luống đào, mai.</p>` : '');
    if (own) h += handBox(i);
    if (own && l.lv) { const e = eggs(l), max = V.HOUSES[l.lv].hens; h += `<h4>🐔 Chuồng gà ${l.h}/${max}</h4><div class="vbtns">${B(`🥚 Nhặt trứng (${e})`, { t: 'v_egg', lot: i }, e ? 'green' : '', !e)}${l.h < max ? B(`Mua gà ${sh(V.HEN)}`, { t: 'v_hen', lot: i }) : ''}</div>`; }
    else if (!own && l.h) { const e = eggs(l); h += B(`🥚 Nhặt trứng (${e})`, { t: 'v_egg', lot: i }, 'green', !e); }
    return h + `<p class="note12">Cây lớn cả khi bạn vắng nhà và không bao giờ héo. Tưới thì mau lớn hơn ${V.WATER_CUT * 100}%.</p>`;
  }
  function houseTab(i) {
    const l = L[i], nx = V.HOUSES[l.lv + 1]; let h = l.lv ? `<p>Đang ở: <b>${V.HOUSES[l.lv].name}${l.up ? ' có lầu' : ''}</b>${l.lv >= 3 ? ` · 🏯 lộc phủ ${sh(V.LOC_PHU)} mỗi ngày điểm danh` : ''}</p><div class="vbtns">${B('🚪 Vào nhà', { t: 'v_enter', lot: i }, 'green')}</div>` : '<p>Chưa có nhà. Xây nhà để nuôi gà, bày đồ và mời bạn tới chơi.</p>';
    if (nx) h += row(`<b>${l.lv ? 'Nâng lên' : 'Xây'} ${nx.name}</b> <span class="price">${sh(nx.price)}</span>`, B('Xây', { t: 'v_build', lot: i }, 'green', ME.money < nx.price, nx.price), `Phòng ${nx.w}×${nx.h}, bày ${nx.decor} món, nuôi ${nx.hens} gà${l.lv === 2 ? `. 🏯 Lộc phủ: điểm danh mỗi ngày được thêm ${sh(V.LOC_PHU)}` : ''}`);
    if (l.lv && !l.up) h += row(`<b>🪜 Xây thêm lầu</b> <span class="price">${sh(V.LAU.price)}</span>`, B('Xây', { t: 'v_lau', lot: i }, 'green', l.lv < V.LAU.min || ME.money < V.LAU.price, V.LAU.price), l.lv < V.LAU.min ? `Cần ${V.HOUSES[V.LAU.min].name} trở lên` : `Thêm một tầng, một phòng riêng bày ${V.LAU.decor} món`);
    return h + (l.lv ? decorBox(1) : '');
  }
  const PAY1 = '<p class="note12">👀 Xem thử miễn phí, 10 giây rồi về như cũ, chỉ mình bạn thấy. Kiểu đã mua thì đổi lại không tốn tiền. Kiểu đang dùng đi theo căn nhà khi bán.</p>';
  function styleRows(i, k, title) { // danh sách kiểu của một mục: xem thử rồi mới trả tiền
    const l = L[i], cur = l[V.STYLE_KEY[k]] || 0, on = pv && pv.i === i && pv.k === k ? pv.v : -1;
    return `<h4>${title}</h4>` + V.STYLE[k].map((s, v) => { const c = Array.isArray(s.c) ? `linear-gradient(135deg,${s.c[0]} 50%,${s.d || s.c[1]} 50%)` : s.c && s.c2 ? `linear-gradient(135deg,${s.c} 50%,${s.c2} 50%)` : s.c;
      const got = (l.hd || []).includes(`${k}:${v}`);
      return `<div class="${on === v ? 'vtry' : ''}">` + row(`${c ? `<i class="vchip" style="background:${c}"></i>` : ''}<b>${s.n}</b> <span class="price">${got ? 'đã mua' : s.p ? sh(s.p) : 'miễn phí'}</span>`, v === cur ? '<small>Đang dùng</small>' : (on === v ? U('Thôi', { pvend: 1 }) : U('👀 Xem', { pv: [i, k, v] })) + B('Đổi', { t: 'v_style', lot: i, k, v }, 'green', !got && ME.money < s.p)) + '</div>'; }).join('');
  }
  function styleTab(i) {
    const l = L[i], list = l.lv ? [['wall', 'Tường'], ['door', 'Cửa'], ['front', 'Hiên'], ['gate', 'Cổng'], ['fence', 'Rào']] : [['gate', 'Cổng'], ['fence', 'Rào']]; if (l.lv) list.splice(1, 0, ['mai', 'Mái']);
    const [c, t] = tabs('kieu', list); let h = row(`🪧 <b>${l.nm ? esc(l.nm) : 'Chưa đặt tên nhà'}</b>`, U('Đặt tên', { ask: 'name', lot: i }, 'green')) + t;
    if (c === 'mai' && l.lv < 2) return h + '<p class="note12">🌾 Nhà lá lợp tranh nên không sơn mái được. Nâng lên nhà ngói là chọn được 6 màu.</p>';
    if (c === 'mai') return h + `<h4>Màu mái <small>miễn phí</small></h4><div class="vbtns">${V.ROOFS.map((x, k) => `<button class="vsw ${l.rf === k ? 'on' : ''}" style="background:${x}" data-msg='${js({ t: 'v_roof', lot: i, c: k })}' aria-label="Màu mái ${k + 1}"></button>`).join('')}</div>`;
    h += styleRows(i, c, { wall: '🏠 Sơn tường ngoài', door: '🚪 Màu cửa', front: '🏮 Trang trí hiên nhà', gate: '⛩️ Cổng', fence: '🪵 Hàng rào' }[c]) + PAY1;
    return h + (l.lv ? '<p class="note12">🛋️ Vào trong nhà để đổi tường, sàn và đèn bên trong.</p>' : '<p class="note12">Xây nhà rồi thì sơn được tường, cửa, mái và sửa bên trong.</p>');
  }
  /* ---- sắp đồ: chọn một món rồi chạm vào sàn để dời, hoặc bấm mũi tên ---- */
  let sel = null, fresh = null; // sel: món đang chọn {i, k, id}; fresh: vừa bấm đặt, chờ server báo xong thì chọn luôn món đó
  const spotOf = (d) => (d.y < V.ROOM_Y ? 1 : V.isUp(d.y * T) ? 2 : 0), here = () => (place() !== 'room' ? 1 : V.isUp(me.y) ? 2 : 0); // 0: tầng dưới, 1: ngoài sân, 2: trên lầu
  function picked() { if (!sel) return null; const l = L[sel.i], d = l && l.d[sel.k]; if (!d || d.id !== sel.id || !mine(sel.i) || lotHere() !== sel.i || spotOf(d) !== here()) { sel = null; return null; } return d; }
  const dauDau = (d, i) => (V.laThu(d.id) && !picked() ? V.thuDi(d, L[i], i, now()) : d); // chó mèo đang đi dạo ở đâu
  V.thuYen = (i) => !!picked() && sel.i === i; // đang sắp đồ thì chó mèo về đứng đúng chỗ
  function moveTo(x, y) { const d = picked(); if (d) sendMsg({ t: 'v_move', k: sel.k, id: sel.id, x, y }); }
  function nudge(vx, vy) { // mũi tên theo hướng đang nhìn; vướng món khác thì nhảy qua
    const d = picked(); if (!d) return; const a = W3 ? W3.yaw : 0, c = Math.cos(a), s = Math.sin(a), x = vx * c + vy * s, y = vy * c - vx * s, ux = Math.abs(x) >= Math.abs(y) ? Math.sign(x) : 0, uy = ux ? 0 : Math.sign(y);
    for (let n = .5; n <= 3; n += .5) { const X = d.x + ux * n, Y = d.y + uy * n; if (!L[sel.i].d.some((q) => q !== d && V.vuong(q, d.id, X, Y))) return moveTo(X, Y); }
  }
  function tapAt(x, y) { // chạm vào cảnh: trúng món nào thì chọn món đó, chạm sàn thì dời món đang chọn tới
    const i = lotHere(), p = joined && W3 && place() && mine(i) && W3.ground(x, y); if (!p) return; const d0 = picked();
    const r = place() === 'room' ? V.room(i, L[i].lv, V.isUp(me.y)) : null, w = r && p.y < r.y ? W3.vach(x, y, r.y) : null, tren = w && w.h > .5 && w.h < 2.4; if (tren) { p.x = w.x; p.y = r.y + .1; } // chạm lên vách: chọn hoặc dời đồ treo
    let b = -1, bd = .6; L[i].d.forEach((d, k) => { const o = dauDau(d, i), q = Math.hypot(o.x - p.x, o.y - p.y); if (spotOf(d) === here() && !!V.FURN[d.id].treo === !!tren && q < bd) { bd = q; b = k; } });
    if (b >= 0 && !(d0 && L[i].d[b] === d0) && (tab.phong === 'do' || tab.lot === 'nha' || d0)) sel = { i, k: b, id: L[i].d[b].id }; else if (d0) return moveTo(p.x, p.y); else return;
    Sound.play('click'); sideKey = ''; renderSide();
  }
  function arrange(i, out) { // các món đã bày ở chỗ đang đứng
    const d = picked(), list = L[i].d.map((q, k) => [q, k]).filter(([q]) => spotOf(q) === (out ? 1 : here())); if (!list.length) return '';
    let h = '';
    if (d) { const tr = V.FURN[d.id].treo, o = { k: sel.k, id: sel.id }, ar = (t, n) => U(t, { nd: n }); h += `<div class="vbox vsel"><b>${nm(d.id)}</b> <small>chạm vào ${tr ? 'vách' : 'sàn'} để dời tới đó</small><div class="vbtns">${ar('◀', [-1, 0])}${tr ? '' : ar('▲', [0, -1]) + ar('▼', [0, 1])}${ar('▶', [1, 0])}${tr ? '' : B('🔄 Xoay', { t: 'v_turn', ...o })}${B('📦 Cất', { t: 'v_pick', ...o })}${U('✅ Xong', { sel: -1 }, 'green')}</div></div>`; }
    return h + `<h4>${out ? '🌿 Đang bày ngoài sân' : here() === 2 ? '🛋️ Đang bày trên lầu' : '🛋️ Đang bày trong nhà'}</h4><div class="vgrid">${list.map(([q, k]) => `<button class="vi ${d === q ? 'on' : ''}" data-ui='${js({ sel: k })}'><b>${it(q.id).i}</b><small>${it(q.id).n}</small></button>`).join('')}</div>` + (d ? '' : '<p class="note12">Bấm vào một món để dời, xoay hoặc cất.</p>');
  }
  function mauBox() { // mẫu bày trí của chỗ đang đứng
    const f = [1, 0, 2][here()], co = L[lotHere()].d.some((d) => spotOf(d) === here()), ds = my().mau || [];
    return '<h4>📐 Mẫu bày trí</h4>' + Array.from({ length: V.MAU }, (_, k) => { const q = ds[k], b = (t, a, c) => B(t, { t: 'v_mau', a, k }, c); return row(`<b>Mẫu ${k + 1}</b>`, (q ? (q[0] === f ? b('Bày lại', 'bay', 'green') : '') + b('✕', 'xoa') : co ? b('Lưu chỗ này', 'luu') : ''), q ? `${['🌿 Ngoài sân', '🛋️ Tầng dưới', '🪜 Trên lầu'][q[0]]}, ${q[1]} món` : 'Còn trống'); }).join('') + '<p class="note12">Bày lại thì đồ ở chỗ này về túi trước, rồi bày theo mẫu bằng đồ trong túi.</p>';
  }
  function decorBox(out) { // đồ trong túi bày được ở chỗ đang đứng
    const have = Object.keys(V.FURN).filter((id) => bagN(id) && !!V.FURN[id].out === !!out);
    return arrange(lotHere(), out) + `<h4>${out ? '🎒 Đồ ngoài sân trong túi' : '🎒 Đồ trong túi'}</h4>` + (have.length ? `<div class="vgrid">${have.map((id) => `<button class="vi" data-msg='${js({ t: 'v_place', id })}'><b>${it(id).i}</b><small>${it(id).n} ×${bagN(id)}</small></button>`).join('')}</div>` : `<p class="note12">Chưa có đồ ${out ? 'ngoài sân' : 'trong nhà'}. Đóng hoặc mua ở Xưởng nghề.</p>`) + (have.length ? '<p class="note12">Bấm vào món để bày ra, rồi chạm vào sàn để dời tới chỗ ưng ý.</p>' : '') + mauBox();
  }
  function landTab(i) {
    const l = L[i], v = value(i); if (rented(l)) return `<p>🔑 Đang cho ${esc(l.rent.tn)} thuê vườn, còn ${left(l.rent.until)}. Hết hạn mới bán hay đổi giá được.</p>`;
    const to = l.lv ? myLots().filter((k) => k !== i && !V.LOTS[k].field) : [], kk = to[0];
    const dn = !l.lv ? '' : row(`<b>🚚 Dời nhà sang lô khác</b> <span class="price">${sh(V.MOVE_HOUSE)}</span>`, kk !== undefined && !L[kk].lv && !rented(L[kk]) ? U('Dời nhà', { ask: 'dnha', lot: i, to: kk }, 'green') : '', kk === undefined ? `Mua thêm ${V.LOTS[i].front ? 'một lô thường' : 'một lô mặt tiền'} rồi dời nhà sang đó` : L[kk].lv ? `${V.LOTS[kk].name} đã có nhà nên chưa dời được` : `Sang ${V.LOTS[kk].name}. Nhà, lầu, đồ đạc, gà, bếp, chuồng đi theo; đất và cây ở lại`);
    return dn + row(`<b>Bán cho người khác</b>${l.sale ? ` <span class="price">${sh(l.sale)}</span>` : ''}`, l.sale ? B('Thôi bán', { t: 'v_list', lot: i, price: 0 }, 'red') : U('Rao bán', { ask: 'sale', lot: i }), `Đất và nhà trị giá ${sh(v)}. Đồ đạc về túi bạn.`) +
      row(`<b>Cho thuê vườn 24 giờ</b>${l.rent ? ` <span class="price">${sh(l.rent.price)}</span>` : ''}`, l.rent ? B('Thôi cho thuê', { t: 'v_rent', lot: i, price: 0 }, 'red') : U('Cho thuê', { ask: 'rent', lot: i }), 'Người thuê trồng trọt, nhà vẫn của bạn') +
      row('<b>Trả đất cho làng</b>', U('Trả đất', { ask: 'giveup', lot: i }, 'red'), `Nhận lại nửa giá: ${sh(Math.floor(v / 2))}`);
  }
  function boTab(l) { // bộ sưu tập: bày đủ món của một bộ thì nhà thêm điểm đẹp
    const co = new Set(l.d.map((d) => d.id)), xong = V.duBo(l.d).length;
    return `<p class="note12">Bày đủ 4 món của một bộ (trong nhà, trên lầu hay ngoài sân đều tính) thì nhà thêm ${V.SCORE.bo} điểm đẹp. Đã đủ <b>${xong}/${V.BONHA.length}</b> bộ.</p>` +
      V.BONHA.map((b) => { const n = b.d.filter((id) => co.has(id)).length, du = n === b.d.length; return row(`<b>${b.i} ${b.n}</b>`, du ? '<small class="okmsg">✅ Đủ bộ</small>' : `<small>${n}/${b.d.length}</small>`, b.d.map((id) => `${co.has(id) ? '✅' : bagN(id) ? '🎒' : '▫️'} ${it(id).n}`).join(' · ')); }).join('') + '<p class="note12">🎒 là món đang có trong túi, chưa bày.</p>';
  }
  function tiecBox(i) { // tiệc tại nhà
    const l = L[i], c = l.tc ? Math.ceil((l.tc - now()) / 60000) : 0; if (c > 0) return `<div class="vbox">🎉 <b>Đang có tiệc</b>, còn ${c} phút ${mine(i) ? B('👋 Tàn tiệc', { t: 'v_tiec_dong' }) : ''}</div>`;
    return mine(i) ? `<div class="vbtns">${B(`🎉 Mở tiệc ${V.TIEC.MS / 60000} phút, mời cả chợ`, { t: 'v_tiec' }, 'green')}</div>` : '';
  }
  function sideRoom(i) {
    const l = L[i]; if (!l || !l.lv) return ''; const up = V.isUp(me.y), n = l.d.filter((d) => spotOf(d) === here()).length, tr = l.d.filter((d) => spotOf(d) === here() && V.FURN[d.id].treo).length; let h = `<h3>🛋️ ${mine(i) ? 'NHÀ CỦA BẠN' : 'NHÀ ' + esc(l.on).toUpperCase()}${up ? ' · TRÊN LẦU' : ''}</h3>`;
    if (mine(i)) { const [c, t] = tabs('phong', [['do', '🛋️ Đồ đạc'], ['bo', '🏅 Bộ'], ['sua', '🎨 Sửa phòng'], ['nghe', '💼 Nghề']]); if (c === 'bo') return h + t + boTab(l) + `<div class="vbtns">${B('🚪 Ra ngoài', { t: 'v_exit' }, 'red')}</div>`; if (c === 'nghe') return h + t + ngheTab(i) + `<div class="vbtns">${B('🚪 Ra ngoài', { t: 'v_exit' }, 'red')}</div>`; if (c === 'sua') return h + t + styleRows(i, 'light', '💡 Ánh sáng trong nhà') + styleRows(i, 'vai', '🧵 Bộ vải: sofa, thảm, chăn, rèm, đệm') + styleRows(i, 'paper', '🖼️ Tường trong nhà') + styleRows(i, 'floor', '🟫 Sàn nhà') + PAY1 + `<div class="vbtns">${B('🚪 Ra ngoài', { t: 'v_exit' }, 'red')}</div>`; h += t; }
    return h + tiecBox(i) + (mine(i) ? `<p class="note12">Dưới sàn ${n - tr}/${up ? V.LAU.decor : V.HOUSES[l.lv].decor} món · trên vách ${tr}/${V.TREO} món</p>` + decorBox(0) : `<p>${up ? 'Trên lầu' : 'Trong nhà'} bày ${n} món.</p>` + guestBox(i)) + `<div class="vbtns">${B('🚪 Ra ngoài', { t: 'v_exit' }, 'red')}</div>`;
  }

  /* ---- chợ quê ---- */
  function sideGhe() { // ghe thu mua ở chợ nổi
    const v = my(), g = v.ghe || {}; let h = `<h3>🛶 CHỢ NỔI</h3><p class="note12">Mỗi ngày ghe cần ${V.GHE.n} món, trả cao hơn thương lái ${Math.round((V.GHE.k - 1) * 100)}%. Mỗi món mua của một người tối đa ${V.GHE.cap} cái, mai đổi món khác.</p>`;
    for (const id of V.gheHang(v.day)) { const left = V.GHE.cap - (g[id] || 0), n = Math.min(left, bagN(id)); h += row(`<b>${nm(id)}</b> ×${bagN(id)} <span class="price">${sh(V.ghePrice(id))}</span>`, left <= 0 ? '<small>Đủ rồi</small>' : B('Bán 1', { t: 'v_ghe', id, n: 1 }, '', n < 1) + (n > 1 ? B('Bán ' + n, { t: 'v_ghe', id, n }, 'green') : ''), `Hôm nay ghe còn mua ${left} cái`); }
    return h;
  }
  function sideChoQue() {
    const [c, t] = tabs('cho', [['ban', '💰 Bán'], ['hx', '🛒 Cô Năm'], ['mua', '🧺 Dạo sạp'], ['sap', '⛱️ Sạp tôi'], ['don', '📋 Đơn']]); let h = '<h3>🧺 CHỢ QUÊ</h3>' + t; const bag = Object.keys(my().bag), sp = ST[myId];
    if (c === 'ban') h += `<p class="note12">Giá đổi mỗi ngày (📈 cao, 📉 thấp). Một món bán quá ${V.SELL_FULL} cái trong ngày thì rẻ dần, thấp nhất còn ${V.SELL_FLOOR * 100}%.</p>` + (bag.length ? byKind(bag, (id) => { const d = my().day, sold = (my().sold || {})[id] || 0, k = V.dayK(id, d) * V.soldK(sold); return row(`<b>${nm(id)}</b> ×${bagN(id)} <span class="price">${sh(V.sellPrice(id, d, sold))}</span> ${k > 1.02 ? '📈' : k < 0.98 ? '📉' : ''}`, ((([n, s]) => s + B(`Bán ${n}`, { t: 'v_trade', id, n }))(stepper('s_' + id, bagN(id)))) + B('Bán hết ' + sh(V.sellTotal(id, d, sold, bagN(id))), { t: 'v_trade', id, n: bagN(id) }, 'green'), sold ? `Đã bán ${sold}` + (V.soldK(sold) < 1 ? `, giá còn ${Math.round(V.soldK(sold) * 100)}%, mai về lại` : '') : ''); }) : '<p>Túi trống. Trồng cây, câu cá hoặc đốn củi để có hàng bán.</p>');
    else if (c === 'don') h += orderTab();
    else if (c === 'hx') {
      const d = V.hxDeal(now()), f = V.FURN[d], pr = f.v * V.HX_DEAL, got = my().deal, buy = (id, n) => B('Mua ' + n, { t: 'v_hx', id, n }, n > 1 ? 'green' : '', ME.money < V.hxPrice(id) * n);
      h += `<p class="note12">Cô Năm lúc nào cũng có hàng, thiếu gì mua nấy. Tự trồng, tự làm thì rẻ hơn nhiều.</p><h4>🏷️ Hàng hời hôm nay</h4>` + row(`<b>${nm(d)}</b> <span class="price"><s>${sh(f.v * V.FURN_MARKUP)}</s> ${sh(pr)}</span>`, got ? '<small>Đã mua</small>' : B('Mua', { t: 'v_hx', id: d }, 'green', ME.money < pr), `${f.out ? 'Bày ngoài sân' : 'Bày trong nhà'} · mỗi người một cái, mai đổi món`) +
        '<h4>Nguyên liệu, quà biếu</h4>' + Object.keys(V.HX).map((id) => row(`<b>${nm(id)}</b> <span class="price">${sh(V.hxPrice(id))}</span>`, buy(id, 1) + buy(id, 5), `Trong túi: ${bagN(id)} · hôm nay còn mua được ${V.HX_DAY - ((my().hx || {})[id] || 0)}`)).join('');
    }
    else if (c === 'mua') { const o = Object.entries(ST).filter(([k]) => k !== myId); h += o.length ? o.map(([k, s]) => `<h4>⛱️ Sạp của ${esc(s.n)}</h4>` + s.g.map((g) => row(`<b>${nm(g.id)}</b> ×${g.n} <span class="price">${sh(g.price)}</span>`, B('Mua 1', { t: 'v_shop', who: k, id: g.id, n: 1, price: g.price }, '', ME.money < g.price) + (g.n > 1 ? B(`Mua ${Math.min(5, g.n)}`, { t: 'v_shop', who: k, id: g.id, n: Math.min(5, g.n), price: g.price }, '', ME.money < g.price * Math.min(5, g.n)) : ''))).join('')).join('') : '<p>Chưa ai mở sạp. Bạn mở hàng đi, hoặc ghé 🛒 Cô Năm.</p>'; }
    else {
      h += `<p class="note12">Bày hàng rồi đi chơi, sạp vẫn bán khi bạn vắng nhà. Chợ thu phí ${V.STALL_FEE * 100}%. Khách quen hay mua món giá dưới ${Math.round(V.NPC_BAND * 100)}% giá thương lái.</p>`;
      const of = my().offer;
      if (of) h += `<div class="vbox">🗣️ <b>${esc(of.who)}</b> trả <span class="price">${sh(of.each)}</span> một ${nm(of.id)}, mua ${of.n} (bạn để ${sh(of.price)}). Còn ${left(of.until)}<div class="vbtns">${B(`Bán, được ${sh(of.each * of.n)}`, { t: 'v_haggle', ok: 1 }, 'green')}${B('Giữ giá', { t: 'v_haggle', ok: 0 })}</div></div>`;
      else if (sp) h += '<p class="note12">🗣️ Đứng ở Chợ quê trông sạp thì thỉnh thoảng có khách tới mặc cả.</p>';
      if (sp) h += `<h4>Đang bày ${sp.g.length}/${V.STALL_SLOTS}</h4>` + sp.g.map((g) => row(`<b>${nm(g.id)}</b> ×${g.n} <span class="price">${sh(g.price)}</span>`, B('Cất', { t: 'v_unstock', id: g.id }, 'red'))).join('');
      h += '<h4>Hàng trong túi</h4>' + (bag.length ? bag.map((id) => row(`<b>${nm(id)}</b> ×${bagN(id)}`, U('Bày bán', { ask: 'stock', id }, 'green'))).join('') : '<p>Túi trống.</p>');
    }
    return h;
  }
  /* ---- nhà làng ---- */
  function sideNhaLang() {
    const [c, t] = tabs('lang', [['noi', '🍲 Nồi bánh'], ['dau', '🔨 Đấu giá'], ['ban', '🏷️ Rao bán'], ['dep', '🏅 Nhà đẹp'], ['do', '📦 Đấu giá đồ']]); let h = '<h3>🏛️ NHÀ LÀNG</h3>' + t; const fr = V.LOTS.map((l, i) => i).filter((i) => V.LOTS[i].front);
    if (c === 'noi') return h + noiTab();
    if (c === 'do') return h + auctionTab();
    if (c === 'dep') return h + beautyTab();
    if (c === 'dau') h += fr.map((i) => { const l = L[i]; return row(`<b>${V.LOTS[i].name}</b> ${l.o ? `<small>chủ: ${esc(l.on)}</small>` : `<span class="price">${sh(l.auc ? l.auc.amt : V.FRONT_MIN)}</span>`}`, l.o ? '' : U('Xem', { bidbox: i }), l.auc ? `${esc(l.auc.n)} dẫn đầu, còn ${left(l.auc.until)}` : l.o ? '' : 'Chưa ai trả giá') + (tab.bid === i && !l.o ? `<div class="vbox">${aucBox(i)}</div>` : ''); }).join('');
    else { const s = V.LOTS.map((_, i) => i).filter((i) => L[i].o && !mine(i) && (L[i].sale || (L[i].rent && !rented(L[i])))); h += s.length ? s.map((i) => { const l = L[i]; return row(`<b>${V.LOTS[i].name}</b> <span class="price">${sh(l.sale || l.rent.price)}</span>`, l.sale ? B('Mua', { t: 'v_buy', lot: i, price: l.sale }, 'green', ME.money < l.sale, l.sale) : B('Thuê', { t: 'v_rentin', lot: i, price: l.rent.price }, 'green', ME.money < l.rent.price), `${l.sale ? (l.lv ? V.HOUSES[l.lv].name : 'Đất trống') : 'Thuê vườn 24 giờ'} của ${esc(l.on)}`); }).join('') : '<p>Chưa ai rao bán hay cho thuê.</p>'; }
    return h + `<div class="vbtns">${U('🗺️ Tìm lô thường trên bản đồ', { open: 'map' }, 'green')}</div><p class="note12">Lô thường giá ${sh(V.LAND)}, mỗi người một lô. Mặt tiền ở sát chợ, có thêm luống.</p>`;
  }
  /* ---- xưởng nghề ---- */
  function sideXuong() {
    const [c, t] = tabs('xuong', [['bep', '🔥 Bếp'], ['lo', '🍯 Mứt'], ['moc', '🪚 Mộc'], ['mua', '🛋️ Mua đồ']]); let h = '<h3>🔨 XƯỞNG NGHỀ</h3>' + t;
    if (c === 'mua') return h + '<p class="note12">Đồ có gỗ thì tự đóng rẻ hơn. Bán lại chỉ được nửa giá.</p>' + [0, 2, 1].map((ng) => `<h4>${['🛋️ Bày trong nhà', '🌿 Bày ngoài sân', '🖼️ Treo tường'][ng]}</h4>` + Object.entries(V.FURN).filter(([, f]) => (f.out ? 1 : f.treo ? 2 : 0) === ng).map(([id, f]) => row(`<b>${nm(id)}</b> <span class="price">${sh(f.v * V.FURN_MARKUP)}</span>`, B('Mua', { t: 'v_furn', id }, '', ME.money < f.v * V.FURN_MARKUP, f.v * V.FURN_MARKUP), (f.go ? `Tự đóng ${f.go} gỗ` : '') + (V.DUNG[id] ? (f.go ? ' · ' : '') + V.DUNG[id].n.replace(/^\S+ /, '') : ''))).join('')).join('');
    const j = my().jobs[c]; if (j && j.g) h += gameBtn(c, j); if (j) h += `<div class="vbox"><b>${nm(j.id)} ×${j.n}</b> ${j.at <= now() ? B('✅ Lấy về', { t: 'v_collect', st: c }, 'green') : `đang làm, còn ${left(j.at)}`}</div>`;
    return h + Object.entries(V.CRAFT).filter(([, x]) => x.st === c).map(([id, x]) => { const max = Math.min(V.CRAFT_MAX, ...Object.entries(x.need).map(([k, q]) => Math.floor(bagN(k) / q))); return row(`<b>${nm(id)}</b> <span class="price">${sh(it(id).v)}</span>`, j ? '' : (([n, s]) => s + B(`Làm ×${n}`, { t: 'v_craft', id, n }, '', max < 1))(stepper('c_' + id, max)) + (max > 1 ? B('×' + max, { t: 'v_craft', id, n: max }, 'green') : ''), Object.entries(x.need).map(([k, q]) => `<span class="${bagN(k) >= q ? '' : 'neg'}">${it(k).i} ${it(k).n} ${bagN(k)}/${q}</span>`).join(' · ') + ` · ${span(x.ms)}`); }).join('') + '<p class="note12">Mỗi nơi làm một mẻ, chín rồi quay lại lấy lúc nào cũng được.</p>';
  }

  /* ---- nghề ở nhà, quán, đơn hàng, nhà đẹp (v7.2) ---- */
  const atHomeOf = (i) => mine(i) && L[i].lv > 0;
  const gameBtn = (st, j) => (j && j.g ? U('🎮 Làm khéo (+' + V.SKILL_BONUS * 100 + '%)', { mini: st }, 'green') : j && j.q ? '<small>👏 sẽ có thưởng</small>' : '');
  function craftList(st, j, speed) {
    return Object.entries(V.CRAFT).filter(([, x]) => x.st === st).map(([id, x]) => { const max = Math.min(V.CRAFT_MAX, ...Object.entries(x.need).map(([k, q]) => Math.floor(bagN(k) / q))); return row(`<b>${nm(id)}</b> <span class="price">${sh(it(id).v)}</span>`, j ? '' : (([n, s]) => s + B(`Làm ×${n}`, { t: 'v_craft', id, n }, '', max < 1))(stepper('c_' + id, max)) + (max > 1 ? B('×' + max, { t: 'v_craft', id, n: max }, 'green') : ''), Object.entries(x.need).map(([k, q]) => `<span class="${bagN(k) >= q ? '' : 'neg'}">${it(k).i} ${it(k).n} ${bagN(k)}/${q}</span>`).join(' · ') + ` · ${span(x.ms * speed)}`); }).join('');
  }
  const jobBox = (st, j) => (j ? `<div class="vbox"><b>${nm(j.id)} ×${j.n}</b> ${j.at <= now() ? B('✅ Lấy về', { t: 'v_collect', st }, 'green') : `đang làm, còn ${left(j.at)}`} ${gameBtn(st, j)}</div>` : '');
  function ngheTab(i) {
    const lv = L[i].lv; if (!lv) return '<p>Xây nhà rồi mới mở được bếp, chuồng và quán.</p>';
    const home = my().home || {}, pens = my().pens || {}, q = my().quan;
    const at = my().cho || {}, far = (k) => at[k] !== undefined && at[k] !== i && L[at[k]], house = (k) => esc(L[at[k]].nm || V.LOTS[at[k]].name);
    const away = (k, name) => row(`<b>${name}</b>`, B('🚚 Dời về đây', { t: 'v_nha', k }), `Đang đặt ở ${house(k)}`), nFar = Object.keys(at).filter(far).length;
    const [c, t] = tabs('nghe', [['bep', '🍳 Bếp'], ['chuong', '🐖 Chuồng'], ['quan', '🍜 Quán']]); let h = t + (nFar > 1 ? `<div class="vbtns">${B(`🚚 Dời hết về đây (${nFar})`, { t: 'v_nha' })}</div>` : '');
    if (c === 'bep') {
      for (const [st, price] of Object.entries(V.HOME_ST)) {
        const j = my().jobs[st];
        if (!home[st]) h += row(`<b>${V.STATIONS[st]}</b> <span class="price">${sh(price)}</span>`, B('Sắm', { t: 'v_station', id: st }, 'green', ME.money < price, price), st === 'nghe' ? 'Làm lồng đèn, câu đối, nón lá, hộp quà' : 'Nấu ngay tại nhà, làm khéo được thưởng');
        else if (far(st)) h += away(st, V.STATIONS[st]);
        else h += `<h4>${V.STATIONS[st]}</h4>` + jobBox(st, j) + craftList(st, j, V.HOME_SPEED[lv]);
      }
      h += `<p class="note12">Nhà càng to nấu càng nhanh. Giấy màu mua ở cô Năm ngoài Chợ quê.</p>`;
    } else if (c === 'chuong') {
      if (Object.keys(pens).filter((k) => !far(k)).length > 1) h += `<div class="vbtns">${B('🧺 Thu và chăm hết', { t: 'v_penall' }, 'green')}</div>`;
      h += Object.entries(V.PENS).map(([id, d]) => {
        if (far(id)) return away(id, `${d.i} ${d.n}`);
        const x = pens[id], out = Object.entries(d.out).map(([k, n]) => `${n} ${it(k).n.toLowerCase()} (${sh(it(k).v)}/cái)`).join(', '), feed = Object.entries(d.feed);
        const need = feed.length ? 'Ăn: ' + feed.map(([k, n]) => `<span class="${bagN(k) >= n ? '' : 'neg'}">${it(k).n} ${bagN(k)}/${n}</span>`).join(', ') : 'Không cần cho ăn';
        const act = !x ? B('Dựng', { t: 'v_penbuy', id }, 'green', ME.money < d.price, d.price) : !x.at ? B(feed.length ? 'Cho ăn' : 'Chăm', { t: 'v_penfeed', id }, 'green', feed.some(([k, n]) => bagN(k) < n)) : x.at <= now() ? B('🧺 Thu', { t: 'v_pentake', id }, 'green') : `<small>còn ${left(x.at)}</small>`;
        return row(`<b>${d.i} ${d.n}</b>${x ? '' : ` <span class="price">${sh(d.price)}</span>`}`, act, `${need} · ${span(d.ms)} được ${out}`);
      }).join('');
    } else if (!q) h += `<p>Bán món mình làm cho khách ghé ngang, giá cao hơn thương lái ${Math.round((V.QUAN.markup - 1) * 100)}%.</p><div class="vbtns">${B(`🍜 Mở quán ${sh(V.QUAN.price)}`, { t: 'v_quan' }, 'green', ME.money < V.QUAN.price, V.QUAN.price)}</div>`;
    else if (far('quan')) h += away('quan', '🍜 Quán');
    else {
      const total = Object.values(q.goods).reduce((a, b) => a + b, 0), staffed = q.staff > now();
      h += `<p class="note12">Bạn ở nhà thì khách đông hơn và có tiền boa ${V.QUAN.tip * 100}%. Vắng nhà phải có phụ quán mới bán.</p>` +
        row('<b>🧑‍🍳 Phụ quán</b>', staffed ? `<small>còn ${left(q.staff)}</small>` : B(`Thuê 1 giờ ${sh(V.QUAN.wage)}`, { t: 'v_staff' }, 'green', ME.money < V.QUAN.wage)) +
        `<h4>Đang bày ${total}/${V.QUAN.cap}</h4>` + (total ? Object.entries(q.goods).map(([id, n]) => row(`<b>${nm(id)}</b> ×${n} <span class="price">${sh(Math.round(it(id).v * V.QUAN.markup))}</span>`, B('Cất', { t: 'v_quantake', id }, 'red'))).join('') : '<p class="note12">Quán đang trống.</p>') +
        '<h4>Món trong túi</h4>' + (V.QUAN.sells.some(bagN) ? V.QUAN.sells.filter(bagN).map((id) => row(`<b>${nm(id)}</b> ×${bagN(id)}`, B('Bày hết', { t: 'v_quanput', id, n: bagN(id) }, 'green'))).join('') : '<p class="note12">Chưa có món. Nấu ở bếp rồi bày ra đây.</p>') +
        extraNote();
    }
    return h;
  }
  const extraNote = () => `<p class="note12">💰 Hôm nay từ quán, đơn hàng, khéo tay: ${sh(my().extra || 0)} / ${sh(V.EXTRA_CAP)}. Quá mức chỉ còn nhận ${V.EXTRA_OVER * 100}%.</p>`;
  function guestBox(i) { // khách ghé nhà: điểm, thả tim, mua ở quán
    const l = L[i]; if (!l.o || !l.lv) return ''; const hearted = (l.hb || []).includes(myId);
    let h = `<div class="vbox">🏅 Điểm nhà đẹp: <b>${l.sc || 0}</b> · ❤️ ${(l.hb || []).length}${mine(i) ? '' : ' ' + (hearted ? '<small>đã thả tim tuần này</small>' : B('❤️ Thả tim', { t: 'v_heart', lot: i }, 'green'))}</div>`;
    if (l.bk) h += `<h4>📖 Sổ lưu bút</h4>` + (l.bk.length ? l.bk.map((x) => `<div class="vnote"><span><b>${esc(x.n)}</b> <small>${new Date(x.at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}</small><br>${esc(x.s)}</span>${mine(i) || x.i === myId ? B('✕', { t: 'v_unbook', lot: i, who: x.i }) : ''}</div>`).join('') : '<p class="note12">Chưa ai viết gì.</p>') + `<div class="vbtns">${U('✍️ Viết vài lời', { ask: 'book', lot: i })}</div>`;
    if (!mine(i) && l.qg && Object.keys(l.qg).length) h += '<h4>🍜 Quán nhà này</h4>' + Object.entries(l.qg).map(([id, n]) => { const p = Math.round(it(id).v * V.QUAN.markup); return row(`<b>${nm(id)}</b> ×${n} <span class="price">${sh(p)}</span>`, B('Mua 1', { t: 'v_quanbuy', who: l.o, id }, 'green', ME.money < p)); }).join('');
    return h;
  }
  function feastBox() {
    const f = my().feast, F = V.FEAST; if (!f) return '';
    const n = Math.min(bagN(f.item), F.mine - f.mine, f.goal - f.got), pay = Math.round(it(f.item).v * F.markup);
    return `<div class="vbox">🎋 <b>Mâm cỗ làng hôm nay: ${nm(f.item)}</b> — đã có ${f.got}/${f.goal}<br><small>Mỗi món được ${sh(pay)}. Đủ mâm thì ai góp từ ${F.need} món được lì xì ${sh(F.bonus)}. Bạn đã góp ${f.mine}/${F.mine}.</small>${f.done ? '<p class="okmsg">Hôm nay đủ mâm rồi!</p>' : n > 0 ? `<div class="vbtns">${B(`Góp ${n} món`, { t: 'v_feast', n }, 'green')}</div>` : ''}</div>`;
  }
  function orderTab() {
    const o = my().orders || [];
    return feastBox() + `<p class="note12">Ai giao trước được trước, mỗi người tối đa ${V.ORDER.perHour} đơn một giờ.</p>` + o.map((x) => row(`<b>${nm(x.item)}</b> ×${x.n} <span class="price">${sh(x.pay)}</span>`, B('Giao', { t: 'v_order', oid: x.id }, 'green', bagN(x.item) < x.n), `${esc(x.who)} đặt · có ${bagN(x.item)}/${x.n} · còn ${left(x.until)}`)).join('') + extraNote();
  }
  function beautyTab() {
    const top = V.LOTS.map((_, i) => i).filter((i) => L[i] && L[i].o && L[i].sc).sort((a, b) => L[b].sc - L[a].sc).slice(0, 10);
    return `<p class="note12">Thứ Hai hằng tuần, 3 nhà điểm cao nhất (từ ${V.SCORE.min} điểm) được ${V.SCORE.prize.map(sh).join(', ')}. Điểm tính theo cấp nhà, số loại đồ, bộ sưu tập, kiểu trang trí; tim cộng ít.</p>` +
      (top.length ? top.map((i, k) => row(`<b>${k + 1}. ${esc(L[i].nm || L[i].on)}</b> <span class="price">${L[i].sc} điểm</span>`, B('Ghé', { t: 'v_go', lot: i }), `❤️ ${(L[i].hb || []).length}`)).join('') : '<p>Chưa có nhà nào.</p>');
  }
  function noiTab() { // nồi bánh chưng làng
    const o = my().noi, C = V.NOI; if (!o) return ''; const pt = (id) => Math.round(it(id).v / 1000), full = !o.gop && !o.cui && o.nay >= C.NGAY;
    let h = `<p class="note12">Góp nếp, lá dong rồi cùng canh lửa. Bánh chín chia theo công góp, lửa đều thì phần chia tới gấp ${C.HE[1]} lần đồ đã góp.</p>`;
    const st = o.n ? `<small>${o.n} người đang góp, cả nồi ${sh(o.tong * 1000)}. Phần bạn: ${sh((o.gop + o.cui * pt('go')) * 1000)}</small>` : '';
    if (o.ph === 'gop') {
      h += `<div class="vbox"><b>${o.until ? `🍲 Còn ${left(o.until)} nữa bắc lên bếp` : '🍲 Nồi đang trống, ai góp trước thì nhóm nồi'}</b><br>${st}</div>`;
      if (full) return h + `<p>Hôm nay bạn góp đủ ${C.NGAY} nồi rồi, mai ghé nữa nghen.</p>`;
      const can = C.TOI_DA - o.gop; h += C.GOP.map((id) => { const n = Math.min(bagN(id), Math.floor(can / pt(id))); return row(`<b>${nm(id)}</b> <small>có ${bagN(id)}</small>`, (n >= 1 ? B('Góp 1', { t: 'v_noi', id, n: 1 }, 'green') : '') + (n > 1 ? B(`Góp ${n}`, { t: 'v_noi', id, n }, 'green') : '') || '<small>' + (bagN(id) ? 'đủ phần' : 'chưa có') + '</small>'); }).join('');
      return h + '<p class="note12">Nếp tự trồng hoặc mua ở Chợ quê, lá dong và củi kiếm trong Rừng tre.</p>';
    }
    if (o.ph === 'nau') {
      const [a, b] = C.XANH, ok = o.lua >= a && o.lua <= b;
      h += `<div class="vbox"><b>🔥 Đang sôi, còn ${left(o.until)}</b><div class="noiLua"><u style="left:${a}%;width:${b - a}%"></u><i style="left:${o.lua}%"></i></div><b class="${ok ? 'okmsg' : ''}">${ok ? 'Lửa đều, cứ vậy mà giữ' : o.lua < a ? 'Lửa yếu, thêm củi đi!' : 'Lửa lớn quá, chờ bớt đã'}</b><br>${st}<br><small>Phần chia lúc này: ×${String(o.he).replace('.', ',')}</small></div>`;
      if (!full) h += `<div class="vbtns">${B(`🪵 Thêm củi (còn ${bagN('go')})`, { t: 'v_cui' }, 'green', !bagN('go') || o.cui >= C.CUI_MAX)}</div>`;
      return h + `<div class="noiKe">📖 ${C.KE[Math.floor(now() / 15000) % C.KE.length]}</div>`;
    }
    return h + `<div class="vbox"><b>🟩 Vớt bánh rồi!</b><br>${o.last ? `<small>${o.last.n} người cùng canh, phần chia ×${String(o.last.hs).replace('.', ',')}.</small><br>` : ''}Còn ${left(o.until)} nữa rửa nồi xong, nấu mẻ mới.</div>`;
  }
  function auctionTab() {
    const a = my().auctions || [], A = V.AUCTION, bag = Object.keys(my().bag);
    let h = `<p class="note12">Trả giá cao nhất khi hết giờ thì được đồ. Người gửi trả phí chợ ${A.fee * 100}%. Bị vượt giá thì được hoàn tiền ngay.</p>`;
    h += a.length ? a.map((x) => row(`<b>${nm(x.item)}</b> ×${x.n} <span class="price">${sh(x.by ? x.amt : x.min)}</span>`, x.seller === myId ? (x.by ? '<small>của bạn</small>' : B('Rút về', { t: 'v_acancel', aid: x.id }, 'red')) : x.by === myId ? '<small>đang dẫn đầu</small>' : B('Trả ' + sh(x.min), { t: 'v_abid', aid: x.id, amt: x.min }, 'green', ME.money < x.min) + U('Giá khác', { ask: 'abid', aid: x.id, id: x.item, min: x.min, n: x.n }), `${esc(x.sn)} gửi · ${x.by ? esc(x.bn) + ' dẫn đầu' : 'chưa ai trả'} · còn ${left(x.until)}`)).join('') : '<p>Chưa có món nào đang đấu giá.</p>';
    if (a.some((x) => x.seller === myId)) return h + '<p class="note12">Mỗi người gửi một món một lần.</p>';
    return h + '<h4>Gửi đồ của bạn</h4>' + (bag.length ? bag.map((id) => row(`<b>${nm(id)}</b> ×${bagN(id)}`, U('Gửi đấu giá', { ask: 'consign', id }, 'green'))).join('') : '<p>Túi trống.</p>');
  }
  // ---- ba trò khéo tay ----
  const MINI_ICON = { nho: ['🫚', '🍬', '🥥', '🔥'], to: ['🔴', '🟡', '🟢', '🔵'] };
  let mini = null;
  function miniModal() {
    const j = my().jobs[mini.st]; if (!j || !j.g) return closeModal(); const g = j.g; mini.ans = []; clearInterval(mini.tm);
    const done = (ans) => { clearInterval(mini.tm); sendMsg({ t: 'v_cook', st: mini.st, ans }); closeModal(); };
    if (g.k === 'lua') {
      $('#modalBody').innerHTML = `<h2>🔥 CANH LỬA</h2><p class="center">Bấm “Nhấc nồi” khi vạch chạy vào vùng xanh.</p><div class="vfire"><i style="left:${g.a}%;width:${V.FIRE_WIN}%"></i><b id="vneedle"></b></div><div class="vbtns center"><button class="btn green" id="vstop">Nhấc nồi</button></div>`;
      const t0 = Date.now(), pos = () => { const x = ((Date.now() - t0) / 14) % 200; return x > 100 ? 200 - x : x; };
      mini.tm = setInterval(() => { const n = $('#vneedle'); if (n) n.style.left = pos() + '%'; else clearInterval(mini.tm); }, 30);
      $('#vstop').addEventListener('click', () => done(Math.round(pos())));
      return;
    }
    const ic = MINI_ICON[g.k], seq = g.seq.map((x) => ic[x]).join(' '), memo = g.k === 'nho';
    $('#modalBody').innerHTML = `<h2>${memo ? '🧠 NHỚ CÔNG THỨC' : '🎨 TÔ ĐÚNG MẪU'}</h2><p class="center">${memo ? 'Nhớ thứ tự, lát nữa công thức sẽ ẩn đi.' : 'Bấm màu theo đúng mẫu khách đặt.'}</p><p class="center vseq" id="vseq">${seq}</p><p class="center vseq" id="vdone">&nbsp;</p><div class="vbtns center">${ic.map((x, k) => `<button class="btn vpick" data-k="${k}" ${memo ? 'disabled' : ''}>${x}</button>`).join('')}</div>`;
    const picks = [...$('#modalBody').querySelectorAll('.vpick')];
    if (memo) mini.tm = setTimeout(() => { if ($('#vseq')) { $('#vseq').textContent = '❔ '.repeat(g.seq.length); picks.forEach((b) => (b.disabled = false)); } }, 3000);
    picks.forEach((b) => b.addEventListener('click', () => { mini.ans.push(+b.dataset.k); $('#vdone').textContent = mini.ans.map((k) => ic[k]).join(' '); if (mini.ans.length === g.seq.length) done(mini.ans); }));
  }

  /* ---- nút hành động to giữa màn hình (phím Space) ---- */
  const rowing = () => { const r = st && st.thuyen; return r && r.ph === 'dua' && r.boats.some((b) => b.i === myId); };
  const herding = () => { const r = st && st.trau; return r && r.ph === 'dau' && r.fans.some((x) => x.i === myId); };
  const atField = () => Math.hypot(me.x / T - V.SPOT_GO.dong.x, me.y / T - V.SPOT_GO.dong.y) < 10;
  function trauHtml() { // chọi trâu: hai trâu húc nhau trên một vạch, hiện cho người ở Đồng lúa và người đang cổ vũ
    const r = st && st.trau, mine = r && r.fans.find((x) => x.i === myId);
    if (!(mine || atField())) return '';
    const pick = (t) => `<div class="vbtns">${[0, 1].map((s) => `<button class="btn sm ${s ? 'blue' : 'red'}" data-msg='${js({ t, side: s })}'>${s ? '🔵 Trâu Xanh' : '🔴 Trâu Đỏ'}</button>`).join('')}</div>`;
    if (!r) return `<b>🐃 Mở hội chọi trâu, bạn cổ vũ trâu nào?</b>${pick('ct_mo')}`;
    if (r.ph === 'nghi') return '';
    const fans = (s) => r.fans.filter((x) => x.s === s).map((x) => esc(x.n)).join(', ') || 'dân làng';
    const head = r.ph === 'cho' ? `🥁 Vào trận sau ${r.left}s` : r.ph === 'dau' ? (mine ? '📣 Hò lên! (nút HÒ hoặc Space)' : '🐃 Đang húc nhau') : `🏆 ${r.win ? 'Trâu Xanh' : 'Trâu Đỏ'} thắng!`;
    return `<b>${head}</b><div class="ring"><i style="left:${50 + r.pos * .42}%"><span class="do">🐃</span><span class="xanh">🐃</span></i></div><small>🔴 ${fans(0)}</small><small>🔵 ${fans(1)}</small>${r.ph === 'cho' ? pick('ct_phe') : ''}`;
  }
  function boat() { // đua thuyền: bảng làn đua hiện cho người đứng ở bến và người đang chèo
    const r = st && st.thuyen, mine = r && r.boats.some((b) => b.i === myId), el = $('#boat');
    let h = '';
    if ((mine || currentZone() === 'ben') && !(IS_MOBILE && mobOpen)) {
      if (!r) h = `<button class="btn sm green" data-msg='${js({ t: 'th_mo' })}'>🚣 Mở đua thuyền</button>`;
      else if (r.ph === 'nghi') h = '';
      else {
        const lanes = r.boats.map((b) => `<div class="lane${b.i === myId ? ' me' : ''}"><small>${esc(b.n)}</small><div><i style="left:${Math.round((b.x / r.goal) * 100)}%">🚣</i></div></div>`).join('');
        h = `<b>${r.ph === 'cho' ? `🥁 Xuất phát sau ${r.left}s` : r.ph === 'dua' ? (mine ? '🚣 Chèo lẹ! (nút CHÈO hoặc Space)' : '🚣 Đang đua') : r.win ? `🏆 ${esc(r.win)} về nhất!` : 'Không ai chèo cả'}</b>${lanes}${r.ph === 'cho' && !mine ? `<button class="btn sm green" data-msg='${js({ t: 'th_vao' })}'>Lên thuyền</button>` : ''}`;
      }
    }
    if (!h && !(IS_MOBILE && mobOpen)) h = trauHtml();
    if (el._h !== h) { el._h = h; el.innerHTML = h; } el.classList.toggle('hidden', !h);
  }
  function dungGan(r) { // món ngồi, nằm, nghe nhạc, vuốt ve được gần nhất: [món, số thứ tự]
    const i = lotHere(), l = L[i]; if (!l) return null; let b = null, m = r;
    l.d.forEach((d, k) => { if (!V.DUNG[d.id] || spotOf(d) !== here()) return; const o = dauDau(d, i), q = Math.hypot(o.x - me.x / T, o.y - me.y / T); if (q < m) { m = q; b = [d, k]; } }); return b;
  }
  function dungNut() { if (picked() || mySelf().xe || me.ride) return null; const d = dungGan(1.5); return d ? [V.DUNG[d[0].id].n, { t: 'v_dung', k: d[1] }] : null; }
  function action() {
    if (herding()) return ['📣 HÒ DÔ!', { t: 'ct_ho' }, 'bite'];
    if (rowing()) return ['🚣 CHÈO!', { t: 'th_cheo' }, 'bite'];
    const v = my(), z = currentZone(), near = (p, d) => Math.hypot(me.x / T - p.x, me.y / T - p.y) < d;
    const ng = mySelf().ng; if (ng) { const d = dungGan(1), dan = d && d[0].id === 'dan'; return dan ? ['🎹 Đàn một khúc', { t: 'v_dung', k: -2 }] : ['🧍 Đứng dậy', { t: 'v_dung', k: -1 }]; }
    if (v.inside !== null && v.inside !== undefined) { const l = L[v.inside], up = V.isUp(me.y); if (l && l.up && near(V.stairs(v.inside, l.lv, up), 1.6)) return [up ? '🪜 Xuống lầu' : '🪜 Lên lầu', { t: 'v_stairs' }]; return l && l.lv && near(V.roomDoor(v.inside, l.lv), 1.3) ? ['🚪 Ra ngoài', { t: 'v_exit' }] : dungNut(); }
    const dl = V.danhAt(me.x, me.y); if (dl && (v.trip || {})[dl.id] !== v.day) return [`📮 Đóng dấu ${dl.n}`, { t: 'v_dau' }];
    if (KeoCo.gan()) return st.kc && !st.kc.dang ? [`🪢 Vào đội kéo co (${st.kc.n} người đang chờ)`, { ui: 'keoco' }] : ['🪢 Kéo co', { ui: 'keoco' }];
    if (near({ x: S.GAP.X, y: S.GAP.Y }, 1.4)) return ['🧸 Gắp thú bông', { ui: 'gapthu' }];
    if (ChoDo.gan()) return ['🛶 Chèo đò Tràng An', { ui: 'chodo' }];
    if (NhaySap.gan()) return ['🎋 Nhảy sạp', { ui: 'nhaysap' }];
    if (NemCon.gan()) return ['🎯 Ném còn', { ui: 'nemcon' }];
    if (Cong.gan()) return ['🔔 Đánh cồng chiêng', { ui: 'cong' }];
    if (z === 'duquay') return v.quay ? ['🎡 Xuống sớm', { t: 'v_quay' }, 'wait'] : [`🎡 Đi vòng quay ${sh(V.QUAY.price)}`, { t: 'v_quay' }];
    if (V.HAI[z]) return v.chop ? [`${V.HAI[z].i} ${V.HAI[z].ing}... ${Math.ceil(v.chop / 1000)}s`, null, 'wait'] : [`${V.HAI[z].i} ${V.HAI[z].n}`, { t: 'v_chop' }];
    if (z === 'ben' || z === 'bien') return v.fish === 2 ? ['❗ GIẬT CẦN!', { t: 'v_pull' }, 'bite'] : v.fish ? ['🎣 Chờ cá cắn câu...', null, 'wait'] : [`🎣 Thả câu (mồi ${sh(z === 'bien' ? V.BAIT_BIEN : V.BAIT)})`, { t: 'v_cast' }];
    if (z === 'rung') return v.chop ? [`🪓 Đang đốn... ${Math.ceil(v.chop / 1000)}s`, null, 'wait'] : ['🪓 Kiếm củi, hái lá', { t: 'v_chop' }];
    if (z === 'hosen') return v.chop ? [`🪷 Đang hái... ${Math.ceil(v.chop / 1000)}s`, null, 'wait'] : ['🪷 Hái sen', { t: 'v_chop' }];
    if (z === 'chua') return v.chua ? null : [`🙏 Thắp hương ${sh(V.HUONG)}`, { t: 'v_huong' }];
    if (!z && v.kho >= 0 && v.kho !== null && me.y / T >= V.NAM_Y) return [`⛏️ Đào kho báu (${['🥶', '❄️', '🌤️', '🔥', '🔥🔥', '💥'][v.kho]} ${V.KHO.word[v.kho]})`, { t: 'v_dao' }];
    if (z !== 'lot') return null; const i = lotHere(), l = L[i];
    if (l.lv && near(V.door(i), 1.5)) return ['🚪 Vào nhà', { t: 'v_enter', lot: i }];
    if (ripe(l)) return ['🧺 Thu hoạch', { t: 'v_harvest', lot: i }]; if ((l.o || rented(l)) && dry(l)) return [farmer(l) === myId ? '💧 Tưới vườn' : '💧 Tưới hộ', { t: 'v_water', lot: i }]; return dungNut();
  }
  function doAct() { const a = joined && ME && action(); if (!a || !a[1]) return false; if (a[1].ui) { openModal(a[1].ui); Sound.play('click'); return true; }  if (a[1].t === 'v_cast') { me.dir = 'down'; me.face = 0; } sendMsg(a[1]); Sound.play('click'); return true; }
  $('#vact').addEventListener('click', () => { doAct(); $('#vact').blur(); });
  addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && joined && !modalKind && document.activeElement !== chatEl) { e.preventDefault(); if (!doAct()) jump(); } });
  let quizKey = '';
  function quiz() { // câu đố nhỏ của Bà Tám khi làm việc lặp lại quá lâu
    const q = my().quiz, k = q ? q.q + q.o.join('') : ''; if (k === quizKey) return; quizKey = k; const el = $('#quiz');
    el.classList.toggle('hidden', !q); if (!q) return; Sound.play('notify');
    el.innerHTML = `<b>🍵 Bà Tám hỏi thăm</b><p>Làm hăng quá! Chỉ giúp bà <b>${esc(q.q)}</b> nào:</p><div class="vbtns">${q.o.map((x, i) => `<button class="btn" data-msg='${js({ t: 'v_quiz', i })}'>${x}</button>`).join('')}</div>`;
  }
  function onState() { window.NOI = my() && my().noi; // gọi mỗi lần có trạng thái mới
    quiz(); boat();
    me.quay = !!my().quay; flush(); if (W3 && W3.mark) W3.mark(picked()); const el = $('#vact'), a = !(IS_MOBILE && mobOpen) && !modalKind && action(), k = a ? a[0] + (a[2] || '') : '';
    if (k !== actKey) { actKey = k; el.className = a ? a[2] || '' : 'hidden'; el.innerHTML = a ? a[0] + (IS_MOBILE || !a[1] ? '' : ' <kbd>Space</kbd>') : ''; }
    const bite = my().fish === 2; if (bite && !wasBite) { Sound.play('notify'); if (navigator.vibrate) navigator.vibrate(120); } wasBite = bite;
    const ready = myLots().concat(myFields()).some((i) => ripe(L[i])) || Object.values(my().jobs).some((j) => j.at <= now()); $('#mapBtn').classList.toggle('alert', ready);
    if (modalKind === 'bag') bagModal(); if (modalKind === 'map') mapModal();
  }

  /* ---- cửa sổ: túi đồ, bản đồ, nhập giá ---- */
  // vẽ lại bảng mà giữ nguyên chỗ đang cuộn: bảng có đồng hồ đếm nên cứ mỗi giây lại vẽ một lần
  const scrollAt = () => { const s = $('#modalBody .mscroll'); return s ? s.scrollTop : 0; }, scrollTo = (y) => { const s = $('#modalBody .mscroll'); if (s) s.scrollTop = y; };
  function bagModal() {
    const bag = Object.keys(my().bag), g = giftTo && st.players.find((p) => p.id === giftTo), jobs = Object.entries(my().jobs);
    const h = `<h2>${g ? `🎁 TẶNG ${esc(g.name).toUpperCase()}` : '🎒 TÚI ĐỒ'}</h2><div class="mscroll">${g ? `<p class="center">Bấm vào món muốn tặng. Lần đầu trong ngày với mỗi người, cả hai được ${sh(V.GIFT)}.</p>` : ''}` +
      (bag.length ? byKind(bag, (id) => `<${g ? 'button' : 'div'} class="vi" ${g ? `data-msg='${js({ t: 'v_gift', to: g.id, id })}'` : ''}><b>${it(id).i}</b><small>${it(id).n}</small><small class="price">×${bagN(id)} · ${sh(it(id).v)}</small></${g ? 'button' : 'div'}>`, true) : '<p class="center">Túi trống trơn. Ra làng trồng cây, câu cá, đốn củi nhé!</p>') +
      (!g && bag.length ? `<p class="center note12">Muốn đổi ra tiền thì đem ra 🧺 Chợ quê: bán cho thương lái, góp mâm cỗ, giao đơn hoặc bày sạp.</p><div class="vbtns"><button class="btn sm green" data-msg='${js({ t: 'v_go', to: 'choque' })}'>🧺 Đi bán</button></div>` : '') +
      (!g && jobs.length ? '<h4>Đang làm ở Xưởng nghề</h4>' + jobs.map(([, j]) => `<div class="row"><span>${nm(j.id)} ×${j.n}</span><span>${j.at <= now() ? '✅ xong rồi' : left(j.at)}</span></div>`).join('') : '') + '</div>';
    if (h !== modalKey) { const y = modalKey ? scrollAt() : 0; modalKey = h; $('#modalBody').innerHTML = h; scrollTo(y); }
  }
  let mapAt = 0;
  function mapModal() {
    const own = myLots(), i = mapSel, l = L[i];
    const info = l && V.LOTS[i].field ? `<b>${V.LOTS[i].name}</b> · ${rented(l) ? (farmer(l) === myId ? 'bạn đang thuê' : esc(l.rent.tn) + ' đang thuê') : `cho thuê ${sh(V.FIELD.price)} một ngày`} ${B('Tới đây', { t: 'v_go', lot: i }, 'green')}` : l ? `<b>${V.LOTS[i].name}</b> · ${l.o ? (mine(i) ? 'của bạn' : 'chủ: ' + esc(l.on)) + (l.lv ? ', ' + V.HOUSES[l.lv].name.toLowerCase() : '') + (l.sale ? `, đang bán ${sh(l.sale)}` : '') : V.LOTS[i].front ? (l.auc ? `đang đấu giá ${sh(l.auc.amt)}` : `chờ đấu giá từ ${sh(V.FRONT_MIN)}`) : `đất trống ${sh(V.landValue(i, 0))}`} ${B('Tới đây', { t: 'v_go', lot: i }, 'green')}` : 'Bấm vào một lô đất để xem và tới đó.';
    const h = `<h2>🗺️ BẢN ĐỒ LÀNG</h2><div class="mscroll vmapwrap"><div class="vgo">${own.length ? B('🏡 Về nhà', { t: 'v_go', to: 'home' }, 'green') : ''}${Object.entries(V.SPOT_GO).map(([k, p]) => B(p.n, { t: 'v_go', to: k })).join('')}</div><div class="vmapx"><canvas id="vmap" width="${(V.X1 - V.X0) * 8}" height="${(V.Y1 - V.Y0) * 8}"></canvas></div>${own.concat(myFields()).map((k) => { const q = L[k], r = ripe(q), n = q.pl.filter(Boolean).length; return `<div class="row"><span>${V.LOTS[k].field ? '🌾' : '🏡'} ${V.LOTS[k].name}</span><span>${r ? `🧺 ${r} luống chín` : n ? `🌱 ${n} luống đang lớn` : 'vườn trống'}${eggs(q) ? ` · 🥚 ${eggs(q)}` : ''}</span></div>`; }).join('')}<p class="note12 center">⬜ đất trống · 🟨 mặt tiền · 🌾 ruộng cho thuê · 🟥 có chủ · 🟩 của bạn</p></div><p class="center" id="vinfo">${info}</p>`;
    if (h !== modalKey) { const y = modalKey ? scrollAt() : 0; modalKey = h; $('#modalBody').innerHTML = h; scrollTo(y); mapDirty = true; $('#vmap').addEventListener('click', (e) => { const r = e.target.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * (V.X1 - V.X0) + V.X0, y = (e.clientY - r.top) / r.height * (V.Y1 - V.Y0); mapSel = V.lotAt(x * T, y * T); mapModal(); }); }
    if (mapDirty || Date.now() - mapAt > 400) { mapDirty = false; mapAt = Date.now(); drawMap($('#vmap')); }
  }
  let mapBase = null;
  const CHO_TEN = [['CHỢ TẾT', 22, 26], ['CHỢ QUÊ', 14.5, 59.5], ['NHÀ LÀNG', 35, 59.5], ['XƯỞNG NGHỀ', 54.5, 59.5], ['RỪNG TRE', -16, 59.5], ['BẾN SÔNG', 22, 70], ['ĐỒNG LÚA', -46, 33], ['HỒ SEN', 90, 13], ['CHÙA LÀNG', 90, 40], ['DANH LAM', 132, 31], ['PHAN XI PĂNG', -46, 90], ['BẢN GIỐC', -26.5, 84], ['ĐỒI CHÈ', -11, 92], ['PHỐ ĐI BỘ', 22, 87], ['CHỢ NỔI', 74, 90], ['CẦU VÀNG', 119, 94], ['THÁP CHĂM', 147, 91], ['PHONG NHA', -46, 111], ['MŨI NÉ', -19, 118], ['XÓM BIỂN', 46, 119], ['ĐÀ LẠT', 124, 111], ['BÃI BIỂN', 46, 127], ['RUỘNG BẬC THANG', -106.5, 15], ['LŨNG CÚ', -76, 13], ['NHÀ RÔNG', -106.5, 39.5], ['BẢN NHÀ SÀN', -75, 39], ['RỪNG THÔNG', -92, 95], ['PHÚ QUỐC', 21, 150], ['CÔN ĐẢO', 73, 153], ['LÝ SƠN', 103, 165], ['CÔ TÔ', 132, 153]];
  function nenMap() { const Q = 8; if (!mapBase) { mapBase = document.createElement('canvas'); mapBase.width = (V.X1 - V.X0) * 8; mapBase.height = (V.Y1 - V.Y0) * 8; const b = mapBase.getContext('2d'); for (let j = 0; j < V.Y1; j++) for (let i = V.X0; i < V.X1; i++) { const ch = S.tile(i, j); b.fillStyle = ({ '#': '#3f7d3a', ',': '#e2c295', w: '#4aa8d0', u: '#c6c650', b: '#b07a40', S: '#a5432a', '=': '#d49c5e', g: '#4c9443', t: '#4c9443', x: '#a8743a', s: '#ecd59a', q: '#c9c2b8', n: '#5f9e4a', h: '#e59ac2', m: '#ffd23f', d: '#ff8fb1' })[ch] || ('cXCK'.includes(ch) ? '#8e1420' : '#8cc46a'); b.fillRect((i - V.X0) * Q, j * Q, Q, Q); } } return mapBase; }
  /* bản đồ nhỏ ở góc: nền của bản đồ làng, mình ở giữa, hướng bắc luôn ở trên */
  let bdnAt = 0;
  function banDoNho() {
    const c = $('#miniMap'); if (!c) return; const an = settings.mini === false || !joined || (my().inside !== null && my().inside !== undefined) || window.PHONG_ON || window.BANCA_ON || !W3; if (c.classList.contains('hidden') !== an) c.classList.toggle('hidden', an); if (an || Date.now() - bdnAt < 200 || !c.offsetWidth) return; bdnAt = Date.now();
    const Q = 8, R = 23, k = c.width / (R * 2), x = c.getContext('2d'), cx = me.x / T, cy = me.y / T, X = (a) => (a - cx + R) * k, Y = (b) => (b - cy + R) * k; x.fillStyle = '#3f7d3a'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingEnabled = false; const n = nenMap(); x.drawImage(n, X(V.X0), Y(V.Y0), n.width / Q * k, n.height / Q * k);
    V.LOTS.forEach((o, i) => { const l = L[i]; if (!l || Math.abs(o.x + 4 - cx) > R + 6 || Math.abs(o.y + 4 - cy) > R + 6) return; x.fillStyle = mine(i) ? '#3fbf5f' : l.o ? '#c9404a' : o.field ? 'rgba(255,255,255,.3)' : o.front ? '#ffd86a' : '#f4f0e6'; x.fillRect(X(o.x + .3), Y(o.y + .3), 8.4 * k, 8.4 * k); });
    const dot = (a, b, m, r) => { x.beginPath(); x.arc(X(a / T), Y(b / T), r, 0, 7); x.fillStyle = m; x.fill(); x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke(); }; for (const p of st.players) if (p.id !== myId) dot(p.x, p.y, '#3a63c4', 5);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 17px "Segoe UI",sans-serif'; x.lineWidth = 4; x.strokeStyle = '#3a0508'; x.fillStyle = '#ffe08a'; for (const [t, a, b] of CHO_TEN) if (Math.abs(a - cx) < R + 4 && Math.abs(b - cy) < R - 1) { x.strokeText(t, X(a), Y(b)); x.fillText(t, X(a), Y(b)); } dot(me.x, me.y, '#e01e2a', 7);
  }
  function drawMap(c) {
    const Q = 8, x = c.getContext('2d'), P = (a) => (a - V.X0) * Q;
    nenMap();
    x.drawImage(mapBase, 0, 0); x.textAlign = 'center'; x.textBaseline = 'middle';
    V.LOTS.forEach((o, i) => { const l = L[i]; if (!l) return; if (o.field) { const r = rented(l); x.fillStyle = r ? (farmer(l) === myId ? '#3fbf5f' : '#c9404a') : 'rgba(255,255,255,.35)'; x.fillRect(P(o.x) + 5, o.y * Q + 5, 70, 54); if (i === mapSel) { x.strokeStyle = '#7a0f14'; x.lineWidth = 6; x.strokeRect(P(o.x) + 5, o.y * Q + 5, 70, 54); } x.fillStyle = r ? '#fff' : '#5a3420'; x.font = '800 15px "Segoe UI",sans-serif'; x.fillText(r ? l.rent.tn.slice(0, 8) : '🌾 ' + (i - 29), P(o.x) + 40, o.y * Q + 32, 64); return; } x.fillStyle = mine(i) ? '#3fbf5f' : l.o ? '#c9404a' : o.front ? '#ffd86a' : '#f4f0e6'; x.fillRect(P(o.x) + 2, o.y * Q + 2, 68, 68); if (i === mapSel) { x.strokeStyle = '#7a0f14'; x.lineWidth = 6; x.strokeRect(P(o.x) + 3, o.y * Q + 3, 66, 66); } x.fillStyle = l.o ? '#fff' : '#5a3420'; if (l.lv) { x.font = `${24 + l.lv * 5}px sans-serif`; x.fillText(['', '🛖', '🏠', '🏯'][l.lv], P(o.x) + 36, o.y * Q + 28); } x.font = '800 15px "Segoe UI",sans-serif'; x.fillText(l.o ? l.on.slice(0, 8) : l.auc ? '🔨 ' + sh(l.auc.amt) : l.lv ? '' : o.front ? '⭐ ' + (i + 1) : o.bien ? '🌊 ' + (i - 39) : i - 7, P(o.x) + 36, o.y * Q + (l.lv ? 58 : 36), 64); if (l.sale) { x.fillStyle = '#fff'; x.fillText('BÁN', P(o.x) + 36, o.y * Q + 12); } });
    x.font = '900 22px "Segoe UI",sans-serif'; x.lineWidth = 5; x.strokeStyle = '#3a0508'; for (const [t, a, b] of CHO_TEN) { x.strokeText(t, P(a), b * Q); x.fillStyle = '#ffe08a'; x.fillText(t, P(a), b * Q); }
    const dot = (px, py, col, r) => { x.beginPath(); x.arc(P(px / T), py / T * Q, r, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke(); }; for (const p of st.players) if (p.id !== myId && p.y < V.Y1 * T) dot(p.x, p.y, '#3a63c4', 6);
    const v = my().inside, m = v !== null && v !== undefined ? { x: V.door(v).x * T, y: V.door(v).y * T } : me; dot(m.x, m.y, '#e01e2a', 9);
  }
  const ASK = { // hộp nhập giá
    name: (a) => ({ h: '🪧 ĐẶT TÊN NHÀ', p: `Tối đa ${V.NAME_MAX} chữ, ai đi ngang cũng thấy. Để trống là bỏ tên.`, text: L[a.lot].nm || '', msg: (v) => ({ t: 'v_name', lot: a.lot, name: v }) }),
    book: (a) => ({ h: '📖 VIẾT SỔ LƯU BÚT', p: `Tối đa ${V.BOOK.len} chữ, ai ghé nhà cũng đọc được. Mỗi người một dòng, viết lại thì thay dòng cũ.`, text: ((L[a.lot].bk || []).find((x) => x.i === myId) || {}).s || '', max: V.BOOK.len, tip: 'VD: Nhà đẹp quá, chúc năm mới!', label: 'Lời nhắn', msg: (v) => ({ t: 'v_book', lot: a.lot, s: v }) }),
    bid: (a) => { const m = minBid(L[a.lot]); return { h: `🔨 TRẢ GIÁ ${V.LOTS[a.lot].name.toUpperCase()}`, p: `Thấp nhất ${fmt(m)}`, price: Math.min(ME.money, Math.ceil(m * 1.2 / 100000) * 100000), msg: (v) => ({ t: 'v_bid', lot: a.lot, amt: v }) }; },
    sale: (a) => { const v = value(a.lot); return { h: '🏷️ RAO BÁN', p: `Từ ${fmt(v * V.PRICE_BAND[0])} tới ${fmt(v * V.PRICE_BAND[1])}`, price: v, msg: (x) => ({ t: 'v_list', lot: a.lot, price: x }) }; },
    rent: (a) => ({ h: '🔑 CHO THUÊ VƯỜN', p: `Giá một ngày, từ ${fmt(V.RENT[0])} tới ${fmt(V.RENT[1])}`, price: 100000, msg: (x) => ({ t: 'v_rent', lot: a.lot, price: x }) }),
    dnha: (a) => ({ h: '🚚 DỜI NHÀ?', p: `Dời cả căn nhà từ ${V.LOTS[a.lot].name} sang ${V.LOTS[a.to].name}, phí ${fmt(V.MOVE_HOUSE)}. Đồ đạc, lầu, gà, bếp, chuồng, quán đi theo. Lô cũ thành đất trống và vẫn là của bạn, cây đang trồng ở nguyên chỗ.`, danger: 1, yes: '🚚 Dời nhà', msg: () => ({ t: 'v_movehouse', lot: a.lot, to: a.to }) }),
    giveup: (a) => ({ h: '⚠️ TRẢ ĐẤT CHO LÀNG?', p: `Mất cả đất lẫn nhà, nhận lại ${fmt(Math.floor(value(a.lot) / 2))}. Không lấy lại được!`, danger: 1, msg: () => ({ t: 'v_sell', lot: a.lot }) }),
    abid: (a) => ({ h: `📦 TRẢ GIÁ ${nm(a.id)} ×${a.n}`, p: `Thấp nhất ${fmt(a.min)}, cao nhất ${fmt(it(a.id).v * a.n * V.AUCTION.top)}.`, price: a.min, msg: (x) => ({ t: 'v_abid', aid: a.aid, amt: x }) }),
    consign: (a) => ({ h: `📦 ĐẤU GIÁ ${nm(a.id)}`, p: `Giá khởi điểm mỗi món từ ${fmt(it(a.id).v * V.AUCTION.start[0])} tới ${fmt(it(a.id).v * V.AUCTION.start[1])}.`, price: it(a.id).v, qty: Math.min(V.AUCTION.qty, bagN(a.id)), msg: (x, n) => ({ t: 'v_consign', id: a.id, n, price: x }) }),
    stock: (a) => ({ h: `⛱️ BÀY ${nm(a.id)}`, p: `Mỗi món từ ${fmt(it(a.id).v * V.STALL_BAND[0])} tới ${fmt(it(a.id).v * V.STALL_BAND[1])}. Thương lái mua ${fmt(it(a.id).v)}.`, price: Math.round(it(a.id).v * 1.2), qty: Math.min(V.STALL_MAX, bagN(a.id)), msg: (x, n) => ({ t: 'v_stock', id: a.id, n, price: x }) }),
  };
  function askModal() {
    const q = ask; $('#modalBody').innerHTML = `<h2>${q.h}</h2><p class="center">${q.p}</p>${q.text !== undefined ? `<input id="vText" type="text" maxlength="${q.max || V.NAME_MAX}" value="${esc(q.text)}" aria-label="${q.label || 'Tên nhà'}" placeholder="${q.tip || 'VD: Quán nhậu Bảo'}">` : q.danger ? '' : `<label for="vPrice">Giá (xu) <span id="vPv"></span></label><input id="vPrice" type="text" inputmode="numeric" maxlength="11" value="${q.price}">`}${q.qty ? `<label for="vQty">Số lượng (có ${q.qty})</label><input id="vQty" type="number" min="1" max="${q.qty}" value="${q.qty}">` : ''}<div class="vbtns center"><button class="btn ${q.danger && !q.yes ? 'red' : 'green'}" data-ui='{"askok":1}'>${q.yes || (q.danger ? 'Trả đất' : 'Đồng ý')}</button><button class="btn" data-act="mclose">Thôi</button></div>`;
    const p = $('#vPrice'); if (p) { const show = () => { $('#vPv').textContent = '= ' + fmt(+p.value.replace(/\D/g, '') || 0); }; p.addEventListener('input', show); show(); }
  }
  function modal(kind) { if (kind === 'bag') bagModal(); else if (kind === 'map') mapModal(); else if (kind === 'ask') askModal(); else if (kind === 'mini') miniModal(); }

  document.addEventListener('click', (e) => {
    const m = e.target.closest('[data-msg]'), u = e.target.closest('[data-ui]'); if (!joined || (!m && !u)) return; Sound.play('click');
    if (m) { const o = JSON.parse(m.dataset.msg); if (o.t === 'v_place') fresh = { i: lotHere(), n: L[lotHere()].d.length, id: o.id, at: Date.now() }; sendMsg(o); Analytics.log('village', { act: o.t }); if (o.t === 'v_go') closeModal(); m.blur(); return; }
    const o = JSON.parse(u.dataset.ui); u.blur();
    if (o.nd) return nudge(...o.nd); if ('sel' in o) { sel = o.sel < 0 || (sel && sel.k === o.sel) ? null : { i: lotHere(), k: o.sel, id: L[lotHere()].d[o.sel].id }; sideKey = ''; return renderSide(); }
    if ('qk' in o) { qn[o.qk] = Math.max(1, o.qv); sideKey = ''; return renderSide(); }
    if (o.pv) return preview(...o.pv); if (o.pvend) return endPreview();
    if (o.tab) { if (pv) endPreview(); tab[o.tab] = o.to; sideKey = ''; renderSide(); } else if ('bidbox' in o) { tab.bid = tab.bid === o.bidbox ? -1 : o.bidbox; sideKey = ''; renderSide(); }
    else if (o.open) openModal(o.open); else if (o.mini) { if (mini) clearInterval(mini.tm); mini = { st: o.mini }; openModal('mini'); } else if (o.gift) { openModal('bag'); giftTo = o.gift; modalKey = ''; bagModal(); }
    else if (o.ask) { ask = ASK[o.ask](o); openModal('ask'); } else if (o.askok) { const p = $('#vPrice'), n = $('#vQty'), x = $('#vText'); sendMsg(x ? ask.msg(x.value) : ask.msg(p ? +p.value.replace(/\D/g, '') : 0, n ? Math.floor(+n.value) : 1)); closeModal(); }
  });
  $('#bagBtn').addEventListener('click', () => { giftTo = null; openModal('bag'); }); $('#mapBtn').addEventListener('click', () => { mapSel = -1; openModal('map'); }); $('#miniMap').addEventListener('click', () => { Sound.play('click'); mapSel = -1; openModal('map'); }); $('#miniMap').addEventListener('keydown', (e) => { if (e.key === 'Enter') { mapSel = -1; openModal('map'); } });

  /* ---- chữ trên cảnh ---- */
  const SG = [['🧺 CHỢ QUÊ', 14.5, 59.4, 3.2], ['🏛️ NHÀ LÀNG', 35, 58, 4.7], ['🔨 XƯỞNG NGHỀ', 54.5, 58, 4], ['🎋 RỪNG TRE', -16, 60, 4], ['🎣 BẾN SÔNG', 22, 66, 2.6], ['🏡 RA LÀNG', 16.5, 52.5, 4], ['🏡 RA LÀNG', .5, 28, 3.6], ['🏡 RA LÀNG', 43.5, 28, 3.6]];
  SG.push(['🪷 CHÙA MỘT CỘT', 114.5, 16, 5.6], ['🐢 THÁP RÙA', 134, 12.5, 5.6], ['⛰️ VỊNH HẠ LONG', 150, 13, 6.6], ['🏮 CHÙA CẦU', 114.5, 48, 4.2], ['🏯 NGỌ MÔN', 133.5, 45, 6.6], ['🕰️ CHỢ BẾN THÀNH', 150, 45, 7.4]);
  const NPC = [['Bác trưởng làng', 35, 60], ['Chú Tư thợ mộc', 56.4, 59.4], ['Cô thương lái', 24.4, 59.4], ['Cô Năm hàng xén', 3.9, 59.4], ['Sư thầy', 92.4, 42.8]];
  function overlay(P, base) {
    if (me.y > V.ROOM_Y * T - 40) return;
    for (const [i, o] of V.LOTS.entries()) { const l = L[i]; if (!l) continue; const p = P((o.x + 3.5) * T, (o.y + (l.lv ? 4 : 5)) * T, l.lv ? [0, 2.5, 3.1, 4.4][l.lv] + (l.up ? 1.65 : 0) : 1.5); if (!p.vis || p.d > 17) continue; ctx.globalAlpha = clamp((17 - p.d) / 4, 0, 1);
      const fr = o.field && rented(l), own = mine(i) || (fr && farmer(l) === myId), t = o.field ? (own ? '🌾 Ruộng bạn thuê' : fr ? '🌾 ' + l.rent.tn : `🌾 Cho thuê ${sh(V.FIELD.price)}`) : !l.o ? (o.front ? (l.auc ? `🔨 ${sh(l.auc.amt)}` : `⭐ Đấu giá từ ${sh(V.FRONT_MIN)}`) : `🪧 Đất trống ${sh(V.landValue(i, 0))}`) : `${own ? '🏡 ' + (l.nm || 'Nhà bạn') : (l.lv ? '🏠 ' : '🪧 ') + (l.nm ? `${l.nm} · ${l.on}` : l.on)}${l.tc > now() ? ' · 🎉 Có tiệc' : ''}${l.sale ? ' · bán ' + sh(l.sale) : ''}`; pill(t, p.x, p.y, base - 2, own ? '#eaffea' : '#fff3d6', own ? 'rgba(28,110,50,.9)' : l.o ? 'rgba(90,30,20,.85)' : 'rgba(60,60,40,.8)');
      if (ripe(l)) { const q = P((o.x + (o.field ? 2.5 : 7)) * T, (o.y + (o.field ? 6 : 3)) * T, 1.5); if (q.vis) pill('🧺 Chín rồi!', q.x, q.y, base - 2, '#5a080c', '#ffd23f'); }
      if (l.pn && l.pn.length && p.d < 13) { const ks = Object.keys(V.PENS).filter((k) => l.pn.includes(k)), q = P((o.x + .62) * T, (o.y + 1.25 + Object.keys(V.PENS).indexOf(ks[0]) * 1.05) * T, 1.1); if (q.vis) pill(ks.length > 1 ? ks.map((k) => V.PENS[k].i).join(' ') + ' Chuồng' : `${V.PENS[ks[0]].i} ${V.PENS[ks[0]].n}`, q.x, q.y, base - 3, '#fff3d6', 'rgba(110,70,20,.88)'); } ctx.globalAlpha = 1; }
    for (const s of Object.values(ST)) { const q = V.SPOTS[s.spot], p = P(q.x * T, q.y * T, 2.5); if (p.vis && p.d < 14) pill('⛱️ ' + s.n, p.x, p.y, base - 2, '#fff3d6', 'rgba(20,90,90,.88)'); }
  }
  // nhắc việc nhà: chỉ báo việc mới, việc đã báo thì thôi cho tới khi làm xong
  let seen = new Set();
  setInterval(() => {
    if (!ME || !ME.vil) return;
    const cur = V.chores(ME.vil, now()), fresh = cur.filter((c) => !seen.has(c.key)); seen = new Set(cur.map((c) => c.key));
    if (fresh.length) addFeed(`🔔 ${fresh.map((c) => c.text).join(' · ')}`, 'secret');
  }, 3000);
  return { onMsg, banDoNho, tapAt, picking: () => !!picked(), place, label, side, onState, overlay, modal, SG, NPC, zones: ['lot', 'room', 'choque', 'nhalang', 'xuong'] };
})();
SIGNS.push(...Vil.SG); NPC_TAGS.push(...Vil.NPC);
