'use strict';
// LÀNG QUANH CHỢ: đất, nhà, vườn, gà, câu cá, làm nghề, sạp hàng, hàng xóm. Số liệu nằm ở public/village-data.js.
// Mỗi lô đất là một bản ghi "lot:<số>" trong collection meta. Túi đồ, mẻ đang làm, sạp hàng nằm trong bản ghi người chơi.
// Thời gian cây lớn, mẻ chín, thuê nhà, đấu giá đều tính bằng mốc giờ, nên server ngủ hay tắt thì mọi thứ vẫn chạy tiếp.
const S = require('../public/village-data.js');
const xe = require('./xe');
const core = require('../lib/core');
const P = require('../lib/progress');
const guard = require('../lib/guard');
const { players, toast, toastAll, inZone, pay, fmt, online, near, playing, clamp, rnd } = core;
const V = S.V, T = S.TILE;
for (const t of [V.GOODS, V.FURN, V.CROPS, V.CRAFT, V.DUNG]) Object.setPrototypeOf(t, null); // xem ghi chú ở lib/core.js
const time = () => core.time();
const day = () => S.vnDay(time());

/* ---------- túi đồ ---------- */
const BAG_MAX = 9999;
const has = (p, id, n = 1) => (p.bag[id] || 0) >= n;
const give = (p, id, n = 1) => { p.bag[id] = Math.min(BAG_MAX, (p.bag[id] || 0) + n); };
const take = (p, id, n = 1) => { if (!has(p, id, n)) return false; p.bag[id] -= n; if (!p.bag[id]) delete p.bag[id]; return true; };
const itemName = (id, n = 0) => { const it = V.item(id); return `${it.i} ${n ? n + ' ' : ''}${it.n}`; };
const count = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0);
// Báo tin: đang chơi thì hiện ngay, không thì để dành tới lúc vào chợ
function tell(p, text, kind) {
  if (!p) return;
  if (p.ws) return toast(p, text, kind);
  p.mail.push(text); if (p.mail.length > 20) p.mail.splice(0, p.mail.length - 20);
}
const today = (p) => { const d = day(); if (p.vday.day !== d) p.vday = { day: d }; return p.vday; };
// Việc có thưởng giới hạn mỗi ngày (tưới hộ, tặng quà, xông đất)
function daily(p, key, max) {
  today(p);
  if ((p.vday[key] || 0) >= max) return false;
  p.vday[key] = (p.vday[key] || 0) + 1; return true;
}

/* ---------- các lô đất ---------- */
const STYLES = Object.keys(V.STYLE), YARD = ['gate', 'fence']; // cổng, rào: có đất là làm được; còn lại phải có nhà
const blank = (roof = 0) => ({ owner: null, lv: 0, up: 0, roof, name: '', ...Object.fromEntries(STYLES.map((k) => [k, 0])), plots: [], hens: 0, eggAt: 0, decor: [], sale: 0, rent: null, auc: null, xong: '', loc: '', hearts: [], book: [], had: [] });
let L = V.LOTS.map(() => blank());
const dirty = new Set(), unsent = new Set(); // cần ghi DB / cần gửi cho người chơi
let ver = 0; // tăng mỗi lần đất đổi
const mark = (i) => { ver++; dirty.add(i); unsent.add('l' + i); V.levels[i] = L[i].lv; V.ups[i] = L[i].up; };
const markStall = (p) => unsent.add('s' + p.token);
const lotsOf = (p) => L.map((l, i) => i).filter((i) => L[i].owner === p.token);
const lotNo = (m) => (Number.isInteger(m.lot) && L[m.lot] ? m.lot : -1);
const atLot = (p, i) => V.lotAt(p.x, p.y) === i;
const rented = (l) => !!(l.rent && l.rent.tenant && l.rent.until > time());
const farmer = (l) => (rented(l) ? l.rent.tenant : l.owner); // ai đang được trồng trọt ở lô này
const value = (i) => V.landValue(i, L[i].lv, L[i].up);
const N = require('./nghe')({ time, today, has, give, take, itemName, tell, lots: () => L, lotsOf, mark, atLot });
const H = require('./tho')({ time, lots: () => L, mark, atLot, give, itemName, rented });
const TC = require('./tiec')({ lots: () => L, mark, goTo: (p, to) => goTo(p, to), vao: (p, i) => enter(p, { lot: i }) });
const NAM = require('./bonam')({ today, has, give, take, itemName, earn: (p, a) => N.earn(p, a), pay });
const D = require('./daugia')({ time, has, give, take, itemName, tell });
const NB = require('./noibanh')({ time, give, take, itemName, tell, earn: (p, a) => N.earn(p, a) });

// Trả hết cây trên đất về túi người trồng: chín thì được nông sản, chưa chín thì trả tiền giống
function clearPlots(i) {
  const l = L[i];
  for (const pl of l.plots) {
    const p = pl && players.get(pl.by); if (!p) continue;
    if (pl.h) { if (time() >= V.readyAt(pl)) H.settle(pl); continue; } // người làm gieo thì giống là của người làm
    if (time() >= V.readyAt(pl)) give(p, pl.c, V.CROPS[pl.c].y); else p.money += V.CROPS[pl.c].seed;
  }
  l.plots = [];
}
function eggs(l) { return l.hens ? Math.min(V.EGG_CAP, Math.max(0, Math.floor((time() - l.eggAt) / V.EGG_MS))) * l.hens : 0; }
function takeEggs(l, p) {
  const n = eggs(l), each = l.hens ? n / l.hens : 0;
  l.eggAt = each >= V.EGG_CAP ? time() : l.eggAt + each * V.EGG_MS;
  if (n && p) give(p, 'trung', n);
  return n;
}
// Chuyển chủ: đồ bày trong nhà và cây về túi chủ cũ, nhà và gà đi theo đất
function handOver(i, to) {
  const l = L[i], old = players.get(l.owner);
  clearPlots(i);
  H.lose(old, i);
  if (old) { takeEggs(l, old); for (const d of l.decor) give(old, d.id); }
  l.decor = []; l.hearts = []; l.book = []; l.name = ''; l.sale = 0; l.rent = null; l.owner = to ? to.token : null; l.eggAt = time();
  if (!to) { l.lv = 0; l.up = 0; l.hens = 0; }
  for (const p of players.values()) if (p.inside === i) leave(p); // ai đang ở trong nhà thì ra sân, kể cả người đã thoát game
  mark(i);
}
// Xoá tài khoản: đất về làng, chỗ đang thuê thì trả. Đang dính đấu giá thì chưa xoá được
const vuong = (p) => L.some((l) => l.auc && (l.auc.by === p.token || l.owner === p.token)) || D.list.some((a) => a.seller === p.token || a.by === p.token);
function traDat(p) {
  L.forEach((l, i) => {
    if (l.owner === p.token) handOver(i, null);
    else if (l.rent && l.rent.tenant === p.token) { clearPlots(i); takeEggs(l, p); if (V.LOTS[i].field) l.rent = null; else { l.rent.tenant = null; l.rent.until = 0; } mark(i); }
  });
}
const loai = (i) => (V.LOTS[i].front ? 'mặt tiền' : V.LOTS[i].bien ? 'nhà biển' : 'thường'); // mỗi người một lô mỗi loại
const canOwn = (p, i) => !lotsOf(p).some((k) => loai(k) === loai(i));
const ownLimit = (i) => `Mỗi người chỉ giữ được một lô ${loai(i)}`;

function buyLand(p, m) {
  const i = lotNo(m); if (i < 0 || !playing() || V.LOTS[i].field) return; const l = L[i];
  if (l.owner) return toast(p, 'Lô này có chủ rồi!');
  if (V.LOTS[i].front) return toast(p, 'Đất mặt tiền phải đấu giá');
  if (!atLot(p, i) && !inZone(p, 'nhalang')) return toast(p, 'Ra tận lô đất hoặc tới Nhà làng để mua');
  if (!canOwn(p, i)) return toast(p, ownLimit(i));
  const gia = V.landValue(i, 0); if (!pay(p, gia)) return toast(p, `💸 Cần ${fmt(gia)} để mua đất`);
  handOver(i, p); toastAll(`🏡 ${p.name} vừa mua ${V.LOTS[i].name} trong làng!`); P.checkAch(p);
}
function bid(p, m) { // đấu giá mặt tiền: giữ tiền người trả cao nhất, bị vượt thì hoàn ngay
  const i = lotNo(m); if (i < 0 || !playing() || !V.LOTS[i].front) return; const l = L[i], t = time();
  if (l.owner) return toast(p, 'Lô này có chủ rồi!');
  if (!canOwn(p, i)) return toast(p, ownLimit(i));
  if (L.some((x, k) => k !== i && x.auc && x.auc.by === p.token)) return toast(p, 'Bạn đang dẫn đầu ở một lô mặt tiền khác');
  if (l.auc && l.auc.until <= t) return; // vừa hết giờ, chờ chốt
  if (l.auc && l.auc.by === p.token) return toast(p, 'Bạn đang trả giá cao nhất rồi');
  const min = minBid(i), amt = m.amt;
  if (!Number.isInteger(amt) || amt < min) return toast(p, `Giá thấp nhất bây giờ là ${fmt(min)}`);
  if (!pay(p, amt)) return toast(p, '💸 Không đủ tiền trả giá');
  if (l.auc) { const q = players.get(l.auc.by); if (q) { q.money += l.auc.amt; tell(q, `🔨 ${p.name} trả cao hơn bạn ở ${V.LOTS[i].name} (${fmt(amt)}). Đã hoàn ${fmt(l.auc.amt)}.`, 'secret'); } }
  else toastAll(`🔨 Mở đấu giá đất ${V.LOTS[i].name}! Khởi điểm ${fmt(amt)}, ra Nhà làng trả giá.`, 'big');
  l.auc = { by: p.token, amt, until: l.auc ? Math.max(l.auc.until, t + V.BID_EXTRA) : t + V.BID_MS }; mark(i);
}
const minBid = (i) => (L[i].auc ? Math.ceil(Math.round(L[i].auc.amt * (1 + V.BID_STEP)) / 1000) * 1000 : V.FRONT_MIN);
function sellLand(p, m) { // trả đất cho làng: được nửa giá đất + nhà
  const i = lotNo(m); if (i < 0) return; const l = L[i]; if (l.owner !== p.token) return;
  if (rented(l)) return toast(p, 'Đang có người thuê, chờ hết hạn đã');
  const amt = Math.floor(value(i) / 2) + Math.floor(l.hens * V.HEN / 2); p.money += amt; handOver(i, null); toast(p, `Đã trả ${V.LOTS[i].name} cho làng, nhận ${fmt(amt)}`);
}
function listLand(p, m) { // rao bán cho người khác, giá 0 là thôi bán
  const i = lotNo(m); if (i < 0) return; const l = L[i]; if (l.owner !== p.token) return;
  if (!m.price) { l.sale = 0; return mark(i); }
  if (rented(l)) return toast(p, 'Đang có người thuê, chờ hết hạn đã');
  const [a, b] = V.PRICE_BAND.map((k) => Math.round(value(i) * k));
  if (!Number.isInteger(m.price) || m.price < a || m.price > b) return toast(p, `Giá bán phải từ ${fmt(a)} tới ${fmt(b)}`);
  l.sale = m.price; l.rent = null; mark(i);
  if (core.now() - (p.lastAd || 0) < 30000) return; p.lastAd = core.now(); // đổi giá liên tục thì không rao ầm cả chợ
  toastAll(`📢 ${p.name} rao bán ${V.LOTS[i].name}${l.lv ? ' kèm ' + V.HOUSES[l.lv].name.toLowerCase() : ''}: ${fmt(m.price)}`);
}
function buyListed(p, m) {
  const i = lotNo(m); if (i < 0 || !playing()) return; const l = L[i], old = players.get(l.owner);
  if (!l.sale || !old || old === p) return;
  if (m.price !== l.sale) return toast(p, 'Chủ nhà vừa đổi giá, xem lại nhé');
  if (!canOwn(p, i)) return toast(p, ownLimit(i));
  const over = l.sale - value(i); if (!guard.canGive(p, over, old)) return; if (!guard.canGive(old, -over, p)) return toast(p, 'Chủ đất là tài khoản mới, chưa bán rẻ hơn giá trị được'); // giá cao hơn giá trị là người mua cho người bán, thấp hơn thì ngược lại
  if (!pay(p, l.sale)) return toast(p, '💸 Không đủ tiền');
  const amt = l.sale; if (over > 0) guard.gave(p, old, over, 'mua đất giá cao'); else guard.gave(old, p, -over, 'bán đất giá rẻ'); old.money += amt; tell(old, `🏡 ${p.name} mua ${V.LOTS[i].name} của bạn: +${fmt(amt)}`, 'win');
  handOver(i, p); toastAll(`🏡 ${p.name} mua lại ${V.LOTS[i].name} giá ${fmt(amt)}!`); P.checkAch(p);
}
function setRent(p, m) { // cho thuê vườn: người thuê trồng trọt 24 giờ, nhà vẫn của chủ
  const i = lotNo(m); if (i < 0) return; const l = L[i]; if (l.owner !== p.token) return;
  if (rented(l)) return toast(p, 'Đang có người thuê, chờ hết hạn đã');
  if (!m.price) { l.rent = null; return mark(i); }
  if (!Number.isInteger(m.price) || m.price < V.RENT[0] || m.price > V.RENT[1]) return toast(p, `Giá thuê từ ${fmt(V.RENT[0])} tới ${fmt(V.RENT[1])} một ngày`);
  l.rent = { price: m.price, tenant: null, until: 0 }; l.sale = 0; mark(i);
}
function rentIn(p, m) {
  const i = lotNo(m); if (i < 0 || !playing()) return; const l = L[i], own = players.get(l.owner);
  if (!l.rent || !own || own === p || rented(l)) return;
  if (m.price !== l.rent.price) return toast(p, 'Chủ đất vừa đổi giá, xem lại nhé');
  if (L.some((x, k) => !V.LOTS[k].field && rented(x) && x.rent.tenant === p.token)) return toast(p, 'Mỗi lúc chỉ thuê được một mảnh vườn');
  if (!guard.canGive(p, l.rent.price, own)) return;
  if (!pay(p, l.rent.price)) return toast(p, '💸 Không đủ tiền');
  clearPlots(i); takeEggs(l, own);
  own.money += l.rent.price; guard.gave(p, own, l.rent.price, 'thuê vườn'); l.rent.tenant = p.token; l.rent.until = time() + V.RENT_MS; mark(i);
  tell(own, `🔑 ${p.name} thuê vườn ${V.LOTS[i].name} một ngày: +${fmt(l.rent.price)}`, 'win'); toast(p, `🔑 Đã thuê vườn ${V.LOTS[i].name} trong 24 giờ`, 'win');
}
function rentField(p, m) { // thuê ruộng của làng một ngày; đang thuê mà còn dưới một ngày thì gia hạn được
  const i = lotNo(m); if (i < 0 || !playing() || !V.LOTS[i].field) return; const l = L[i], t = time(), F = V.FIELD;
  if (!atLot(p, i)) return toast(p, 'Ra tận ruộng mới thuê được');
  if (rented(l) && l.rent.tenant !== p.token) return toast(p, 'Thửa này có người thuê rồi');
  if (rented(l) && l.rent.until - t > F.ms) return toast(p, 'Bạn đã trả trước rồi, mai gia hạn tiếp nhé');
  const more = rented(l), has2 = L.filter((x, k) => k !== i && V.LOTS[k].field && rented(x) && x.rent.tenant === p.token).length;
  if (!more && has2 >= F.max) return toast(p, `Mỗi người thuê tối đa ${F.max} thửa ruộng`);
  const price = more ? l.rent.price : has2 ? F.more : F.price; if (!pay(p, price)) return toast(p, `💸 Thuê ruộng ${fmt(price)} một ngày`);
  if (!more) clearPlots(i); // người thuê trước vừa hết hạn mà chưa kịp dọn
  l.rent = { price, tenant: p.token, until: (more && !l.rent.grace ? l.rent.until : t) + F.ms }; mark(i);
  toast(p, more ? `🌾 Đã gia hạn ${V.LOTS[i].name} thêm một ngày` : `🌾 Đã thuê ${V.LOTS[i].name} trong 24 giờ`, 'win');
}
function build(p, m) {
  const i = lotNo(m); if (i < 0 || !playing()) return; const l = L[i], h = V.HOUSES[l.lv + 1];
  if (l.owner !== p.token || !h) return;
  if (!atLot(p, i)) return toast(p, 'Về tận đất của mình mới xây được');
  if (!pay(p, h.price)) return toast(p, `💸 Xây ${h.name.toLowerCase()} cần ${fmt(h.price)}`);
  for (const q of players.values()) if (q.inside === i) leave(q);
  l.lv++; l.sale = 0; clearStairs(i, p); mark(i); toastAll(`🏠 ${p.name} vừa xây xong ${h.name}!`, l.lv > 1 ? 'big' : undefined); core.khoe(p, 'nha', `Xây xong ${h.name}`);
  for (const q of online()) if (atLot(q, i)) put(q, V.gate(i)); // không để ai kẹt trong tường
  P.checkAch(p);
}
// Dời nhà sang lô trống khác của mình: nhà, lầu, đồ bày, kiểu dáng, gà, tim, sổ lưu bút, bếp, chuồng và quán đi theo; đất, cây và người làm ở lại lô cũ
const HOUSE = ['lv', 'up', 'roof', 'name', 'hens', 'eggAt', 'decor', 'xong', 'loc', 'hearts', 'book', 'had', ...STYLES];
function moveHouse(p, m) {
  const i = lotNo(m), j = lotNo({ lot: m.to }); if (i < 0 || j < 0 || i === j || !playing()) return; const a = L[i], b = L[j];
  if (a.owner !== p.token || b.owner !== p.token || !a.lv) return;
  if (b.lv) return toast(p, 'Lô kia đã có nhà rồi, chỉ dời sang đất trống được');
  if (rented(a) || rented(b)) return toast(p, 'Đang có người thuê, chờ hết hạn đã');
  if (!atLot(p, i) && !atLot(p, j)) return toast(p, 'Về tận đất của mình mới dời nhà được');
  if (!pay(p, V.MOVE_HOUSE)) return toast(p, `💸 Dời nhà cần ${fmt(V.MOVE_HOUSE)}`);
  for (const q of players.values()) if (q.inside === i) leave(q);
  for (const k of HOUSE) [a[k], b[k]] = [b[k], a[k]]; // đổi chỗ cho nhau: cổng, rào đã làm ở lô trống không mất
  const o = V.LOTS[i], n = V.LOTS[j], room = V.roomX(j) - V.roomX(i);
  for (const d of b.decor) if (floorOf(d)) d.x += room; else { d.x += n.x - o.x; d.y += n.y - o.y; }
  a.sale = b.sale = 0; if (p.nha === i) p.nha = j; for (const k in p.cho) if (p.cho[k] === i) p.cho[k] = j;
  mark(i); mark(j); toastAll(`🚚 ${p.name} vừa dời nhà sang ${n.name}!`, 'big'); core.khoe(p, 'nha', `Dời nhà sang ${n.name}`);
  for (const q of online()) for (const k of [i, j]) if (atLot(q, k)) put(q, V.gate(k));
}
function clearStairs(i, p) { // đồ nằm chỗ cầu thang thì trả về túi chủ nhà
  const l = L[i]; if (!l.up) return;
  l.decor = l.decor.filter((d) => { const f = floorOf(d); if (!f || !V.byStairs(i, l.lv, f === 2, d.x, d.y)) return true; give(p, d.id); toast(p, `📦 ${itemName(d.id)} vướng cầu thang nên đã cất vào túi`); return false; });
}
function addFloor(p, m) { // xây thêm lầu
  const i = lotNo(m); if (i < 0 || !playing()) return; const l = L[i], u = V.LAU;
  if (l.owner !== p.token || l.up) return;
  if (l.lv < u.min) return toast(p, `Nâng lên ${V.HOUSES[u.min].name.toLowerCase()} rồi mới xây lầu được`);
  if (!atLot(p, i)) return toast(p, 'Về tận đất của mình mới xây được');
  if (!pay(p, u.price)) return toast(p, `💸 Xây lầu cần ${fmt(u.price)}`);
  for (const q of players.values()) if (q.inside === i) leave(q);
  l.up = 1; l.sale = 0; clearStairs(i, p); mark(i); toastAll(`🏠 ${p.name} vừa xây thêm lầu cho nhà mình!`, 'big'); core.khoe(p, 'nha', 'Xây thêm lầu cho nhà mình');
}
function climb(p) { // lên xuống lầu
  const i = p.inside; if (i === null || i === undefined) return; const l = L[i], up = V.isUp(p.y), s = V.stairs(i, l.lv, up);
  if (!l.up || !near(p, { x: s.x * T, y: s.y * T }, 1.8 * T)) return;
  const to = V.stairs(i, l.lv, !up); put(p, { x: to.x, y: to.y + 0.2 });
}
function style(p, m) { // sơn tường, đổi cổng, đổi hàng rào
  const i = lotNo(m), k = STYLES.includes(m.k) ? m.k : null; if (i < 0 || !k || L[i].owner !== p.token || !playing() || !Number.isInteger(m.v)) return;
  const s = V.STYLE[k][m.v]; if (!s || L[i][k] === m.v) return; if (!YARD.includes(k) && !L[i].lv) return toast(p, 'Xây nhà rồi mới sửa sang được');
  // kiểu đã trả tiền thì giữ lại theo nhà (L[i].had): đổi qua đổi lại không tính tiền nữa. Kiểu đang dùng cũng kể là đã trả
  const had = L[i].had, keep = (v) => { if (V.STYLE[k][v].p && !had.includes(`${k}:${v}`)) had.push(`${k}:${v}`); };
  if (s.p && !had.includes(`${k}:${m.v}`) && !pay(p, s.p)) return toast(p, `💸 ${s.n} giá ${fmt(s.p)}`);
  keep(L[i][k]); keep(m.v); L[i][k] = m.v; mark(i); toast(p, `🎨 Đã đổi: ${s.n}`, 'win');
}
function rename(p, m) { // đặt tên nhà, để trống là bỏ tên
  const i = lotNo(m); if (i < 0 || L[i].owner !== p.token || !playing() || typeof m.name !== 'string') return; const s = core.cleanText(m.name, V.NAME_MAX);
  if (s === L[i].name || core.now() - (p.lastName || 0) < 1500) return; p.lastName = core.now(); L[i].name = s; mark(i); toast(p, s ? `🪧 Nhà bạn giờ tên là "${s}"` : 'Đã bỏ tên nhà', 'win');
}
// Sổ lưu bút: khách để lại lời nhắn trước nhà, chủ nhà vắng vẫn đọc được. Mỗi người một dòng, viết lại thì thay dòng cũ.
function bookWrite(p, m) {
  const i = lotNo(m), l = L[i]; if (i < 0 || !l.owner || !l.lv || !playing()) return; if (!atLot(p, i) && p.inside !== i) return toast(p, 'Tới trước nhà mới viết được');
  if (p.mute > core.now()) return toast(p, '🔇 Bạn đang bị khoá chat nên chưa viết được', 'lose');
  const s = core.cleanText(m.s, V.BOOK.len); if (s.length < 2) return toast(p, 'Viết vài chữ đã nhé'); if (core.now() - (p.lastBook || 0) < V.BOOK.cd) return toast(p, 'Từ từ, chờ chút rồi viết tiếp nhé');
  p.lastBook = core.now(); l.book = [{ i: p.token, n: p.name, s, at: time() }, ...l.book.filter((x) => x.i !== p.token)].slice(0, V.BOOK.max); mark(i);
  toast(p, '📖 Đã viết vào sổ lưu bút', 'win'); if (l.owner !== p.token) tell(players.get(l.owner), `📖 ${p.name} viết ở nhà bạn: "${s}"`, 'secret');
}
function bookErase(p, m) { // chủ nhà, người viết hoặc quản lý xoá được
  const i = lotNo(m); if (i < 0) return; const l = L[i], x = l.book.find((q) => q.i === m.who); if (!x || (l.owner !== p.token && x.i !== p.token && !require('../lib/admin').isAdmin(p))) return;
  l.book.splice(l.book.indexOf(x), 1); mark(i);
}
function roof(p, m) { const i = lotNo(m); if (i < 0 || L[i].owner !== p.token || !Number.isInteger(m.c) || !V.ROOFS[m.c]) return; L[i].roof = m.c; mark(i); }

/* ---------- vườn và gà ---------- */
function plant(p, m) { // trồng kín các ô trống bằng một loại cây
  const i = lotNo(m), c = V.CROPS[m.c]; if (i < 0 || !playing() || !Object.prototype.hasOwnProperty.call(V.CROPS, m.c)) return; const l = L[i];
  if (farmer(l) !== p.token) return toast(p, 'Đây không phải vườn của bạn');
  if (!atLot(p, i)) return; if (l.rent && l.rent.grace) return toast(p, 'Ruộng hết hạn thuê rồi, chỉ chờ cây cũ chín thôi. Gia hạn để trồng tiếp nhé');
  const tree = V.LOTS[i].field && !V.FIELD.crops.includes(m.c), room = tree ? V.FIELD.tree - l.plots.filter((x) => x && !V.FIELD.crops.includes(x.c)).length : 99;
  if (room <= 0) return toast(p, `Ruộng thuê chỉ trồng tối đa ${V.FIELD.tree} luống đào, mai`);
  let n = 0; const want = m.one ? 1 : room;
  for (let k = 0; k < V.plots(i) && n < want; k++) if (!l.plots[k]) { if (!pay(p, c.seed)) break; l.plots[k] = { c: m.c, at: time(), w: 0, by: p.token }; n++; }
  if (!n) return toast(p, l.plots.filter(Boolean).length >= V.plots(i) ? 'Vườn kín chỗ rồi' : '💸 Không đủ tiền mua giống');
  for (let k = 0; k < V.plots(i); k++) if (!l.plots[k]) l.plots[k] = null;
  mark(i); toast(p, `🌱 Trồng ${n} ô ${V.GOODS[m.c].n.toLowerCase()} (-${fmt(n * c.seed)})`);
}
function water(p, m) { // tưới cả vườn; tưới hộ hàng xóm có thưởng
  const i = lotNo(m); if (i < 0 || !atLot(p, i)) return; const l = L[i], t = time();
  const dry = l.plots.filter((x) => x && !x.w && V.readyAt(x) > t);
  if (!dry.length) return toast(p, 'Không có cây nào cần tưới');
  for (const x of dry) x.w = 1;
  mark(i);
  const f = farmer(l), q = players.get(f);
  if (f === p.token) return toast(p, `💧 Đã tưới ${dry.length} ô, mau lớn hơn ${V.WATER_CUT * 100}%`);
  p.stats.helps++;
  const paid = daily(p, 'help', V.HELP_DAY); if (paid) p.money += V.HELP;
  toast(p, `💧 Tưới hộ ${q ? q.name : 'hàng xóm'}${paid ? ': +' + fmt(V.HELP) : ' (hôm nay nhận đủ thưởng rồi)'}`, 'win');
  tell(q, `💧 ${p.name} tưới cây hộ bạn, vườn mau lớn hơn!`, 'win'); P.checkAch(p);
}
function harvest(p, m) {
  const i = lotNo(m); if (i < 0 || !atLot(p, i)) return; const l = L[i], t = time(), got = {}; let hand = 0;
  l.plots.forEach((x, k) => { if (x && x.h && x.by === p.token && V.readyAt(x) <= t) { H.settle(x); l.plots[k] = null; hand++; } });
  if (hand) { mark(i); toast(p, `🧑‍🌾 Hái ${hand} luống người làm trồng, phần của bạn đã vào kho`, 'win'); }
  l.plots.forEach((x, k) => { if (x && x.by === p.token && V.readyAt(x) <= t) { got[x.c] = (got[x.c] || 0) + V.CROPS[x.c].y; l.plots[k] = null; } });
  const ks = Object.keys(got); if (!ks.length) return hand ? undefined : toast(p, 'Chưa có cây nào chín');
  let n = 0; for (const c of ks) { give(p, c, got[c]); n += got[c]; }
  p.stats.crops += n; mark(i); toast(p, `🧺 Thu hoạch: ${ks.map((c) => itemName(c, got[c])).join(', ')}`, 'win'); P.checkAch(p);
}
function hen(p, m) {
  const i = lotNo(m); if (i < 0) return; const l = L[i]; if (l.owner !== p.token || !atLot(p, i)) return;
  const max = l.lv ? V.HOUSES[l.lv].hens : 0;
  if (l.hens >= max) return toast(p, l.lv ? `${V.HOUSES[l.lv].name} nuôi tối đa ${max} con gà` : 'Xây nhà rồi mới nuôi gà được');
  if (!pay(p, V.HEN)) return toast(p, `💸 Gà mái ${fmt(V.HEN)} một con`);
  takeEggs(l, players.get(farmer(l))); if (!l.hens) l.eggAt = time(); l.hens++; mark(i); toast(p, `🐔 Có thêm một cô gà mái (${l.hens}/${max})`, 'win');
}
function egg(p, m) {
  const i = lotNo(m); if (i < 0 || !atLot(p, i) || farmer(L[i]) !== p.token) return;
  const n = takeEggs(L[i], p); if (!n) return toast(p, 'Gà chưa đẻ, lát quay lại nhé');
  mark(i); toast(p, `🥚 Nhặt được ${n} trứng`, 'win');
}

/* ---------- vào nhà, bày đồ ---------- */
function put(p, spot) { xe.park(p); p.ride = null; p.x = spot.x * T; p.y = spot.y * T; p.walk = undefined; p.moving = false; core.send(p, { t: 'tp', x: p.x, y: p.y }); }
function leave(p) { const i = p.inside; p.inside = null; if (i !== null && i !== undefined) put(p, V.door(i)); }
function enter(p, m) {
  const i = lotNo(m); if (i < 0 || !L[i].lv) return; const l = L[i], d = V.door(i), own = players.get(l.owner);
  if (p.inside !== null) return; if (!atLot(p, i) && !near(p, { x: d.x * T, y: d.y * T }, 3.2 * T)) return toast(p, 'Lại gần cửa hơn');
  p.inside = i; const r = V.roomDoor(i, l.lv); put(p, { x: r.x, y: r.y - 0.5 });
  if (own && own !== p && l.xong !== day() && p.username) { // xông đất
    if (!daily(p, 'xong', V.XONG_DAY)) return;
    l.xong = day(); mark(i); p.money += V.XONG; own.money += V.XONG;
    toast(p, `🎊 Bạn xông đất nhà ${own.name}: cả hai được ${fmt(V.XONG)}!`, 'win'); tell(own, `🎊 ${p.name} xông đất nhà bạn: cả hai được ${fmt(V.XONG)}!`, 'win');
  }
}
const floorOf = (d) => (d.y < V.ROOM_Y ? 0 : V.isUp(d.y * T) ? 2 : 1); // 0: ngoài sân, 1: tầng dưới, 2: trên lầu
const standOn = (p, i) => (p.inside === i ? (V.isUp(p.y) ? 2 : 1) : 0);
const stairsAt = (p, i, a) => p.inside === i && !!L[i].up && V.byStairs(i, L[i].lv, V.isUp(p.y), a.x, a.y);
function placeSpot(p, i, id) { // món đồ đặt ngay trước mặt, quay mặt về phía người đặt, canh theo nửa ô
  const dx = { left: -1, right: 1 }[p.dir] || 0, dy = { up: -1, down: 1 }[p.dir] || 0;
  return fit(p, i, p.x / T + dx, p.y / T + dy, id);
}
function fit(p, i, x, y, id) { // canh theo nửa ô và giữ trong phòng (hay trong phần sân bày đồ)
  const l = L[i]; x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
  if (p.inside === i) { const r = V.room(i, l.lv, V.isUp(p.y)); if (V.FURN[id].treo) { const c = id === 'rem' ? V.cuaSo(r).find((q) => Math.abs(q - x) < .8) : undefined; return { x: c === undefined ? clamp(x, r.x + .7, r.x + r.w - .7) : c, y: r.y + .1 }; } return { x: clamp(x, r.x + 0.7, r.x + r.w - 0.7), y: clamp(y, r.y + 0.6, r.y + r.h - 1.2) }; }
  const o = V.LOTS[i]; return { x: clamp(x, o.x + 0.8, o.x + 5.5), y: clamp(y, o.y + 5, o.y + 8.2) };
}
// Chỗ trước mặt vướng món khác thì nhích dần sang chỗ trống gần nhất (vẫn trong phòng / trong sân)
function freeNear(p, i, id) {
  const want = placeSpot(p, i, id), l = L[i], inn = p.inside === i, r = inn ? V.room(i, l.lv, V.isUp(p.y)) : null, o = V.LOTS[i];
  const [x0, x1, y0, y1] = inn ? [r.x + 0.7, r.x + r.w - 0.7, r.y + 0.6, r.y + r.h - 1.2] : [o.x + 0.8, o.x + 5.5, o.y + 5, o.y + 8.2];
  const free = (a) => !stairsAt(p, i, a) && !l.decor.some((d) => V.vuong(d, id, a.x, a.y));
  if (inn && V.FURN[id].treo) { // dọc theo vách, gần người đặt trước; rèm tìm cửa sổ, món khác tránh cửa sổ và khung chính giữa
    const cs = V.cuaSo(r), pts = id === 'rem' ? cs.map((x) => ({ x, y: want.y })) : []; for (let x = r.x + 1; x <= r.x + r.w - .7; x += .5) pts.push({ x, y: want.y });
    const xa = (a) => Math.abs(a.x - want.x) + (id === 'rem' ? (cs.includes(a.x) ? 0 : 20) : cs.some((c) => Math.abs(c - a.x) < .9) || Math.abs(r.x + r.w / 2 - a.x) < .8 ? 20 : 0);
    return pts.sort((a, b) => xa(a) - xa(b)).find(free) || null;
  }
  const around = [];
  for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) around.push({ x: clamp(want.x + dx / 2, x0, x1), y: clamp(want.y + dy / 2, y0, y1) });
  around.sort((a, b) => Math.hypot(a.x - want.x, a.y - want.y) - Math.hypot(b.x - want.x, b.y - want.y));
  return around.find(free) || null;
}
const blocked = (l, id, at, self) => l.decor.some((d) => d !== self && V.vuong(d, id, at.x, at.y));
const homeOf = (p) => (p.inside !== null && p.inside !== undefined ? p.inside : V.lotAt(p.x, p.y));
function place(p, m) {
  const i = homeOf(p), f = typeof m.id === 'string' && Object.prototype.hasOwnProperty.call(V.FURN, m.id) ? V.FURN[m.id] : null; if (i < 0 || !f || L[i].owner !== p.token || !L[i].lv) return; const l = L[i], inn = p.inside === i;
  if (!!f.out === inn) return toast(p, f.out ? 'Món này bày ngoài sân' : 'Món này bày trong nhà');
  const f0 = standOn(p, i), tr = !!f.treo, max = tr ? V.TREO : [V.YARD_DECOR, V.HOUSES[l.lv].decor, V.LAU.decor][f0], now = l.decor.filter((d) => floorOf(d) === f0 && !!V.FURN[d.id].treo === tr).length;
  if (now >= max) return toast(p, tr ? `Vách này treo tối đa ${max} món` : `Chỗ này bày tối đa ${max} món`);
  const at = freeNear(p, i, m.id);
  if (!at) return toast(p, tr ? 'Vách này kín rồi, cất bớt một món nhé' : 'Quanh đây kín đồ rồi, qua góc khác nhé');
  if (!take(p, m.id)) return toast(p, 'Trong túi không có món này');
  const bo0 = V.duBo(l.decor).length; l.decor.push({ id: m.id, x: at.x, y: at.y, r: tr ? 0 : { up: 0, left: 1, down: 2, right: 3 }[p.dir] || 0 }); mark(i);
  const bo = V.duBo(l.decor); if (bo.length > bo0) { const b = bo.find((x) => x.d.includes(m.id)); toast(p, `🏅 Đủ bộ ${b.i} ${b.n}! Nhà thêm ${V.SCORE.bo} điểm đẹp`, 'win'); }
  const da = p.khoeDo = p.khoeDo || new Set(); if (!da.has(m.id)) { da.add(m.id); core.khoe(p, 'nha', `Bày ${f.n.toLowerCase()} ở nhà mình`); } // mỗi món chỉ mời khoe một lần
}
function nearestDecor(p, i) { let b = null, bd = 2.2; for (const d of L[i].decor) { const q = Math.hypot(d.x - p.x / T, d.y - p.y / T); if (q < bd) { bd = q; b = d; } } return b; }
function chosen(p, i, m) { // món người chơi đã chọn trên bảng; không chọn thì lấy món gần nhất
  if (!m || m.k === undefined) return nearestDecor(p, i);
  const d = Number.isInteger(m.k) ? L[i].decor[m.k] : null; return d && d.id === m.id && floorOf(d) === standOn(p, i) ? d : null;
}
function move(p, m) { // dời món đồ tới chỗ vừa chạm
  const i = homeOf(p); if (i < 0 || L[i].owner !== p.token || !isN(m.x) || !isN(m.y) || m.k === undefined) return; const d = chosen(p, i, m); if (!d) return;
  const at = fit(p, i, m.x, m.y, d.id); if (at.x === d.x && at.y === d.y) return; if (stairsAt(p, i, at)) return toast(p, 'Chừa lối cho cầu thang nhé'); if (blocked(L[i], d.id, at, d)) return toast(p, 'Chỗ này vướng món khác rồi'); d.x = at.x; d.y = at.y; mark(i);
}
function pickUp(p, m) { const i = homeOf(p); if (i < 0 || L[i].owner !== p.token) return; const d = chosen(p, i, m); if (!d) return toast(p, 'Đứng sát món đồ muốn cất'); L[i].decor.splice(L[i].decor.indexOf(d), 1); give(p, d.id); mark(i); }
function turn(p, m) { const i = homeOf(p); if (i < 0 || L[i].owner !== p.token) return; const d = chosen(p, i, m); if (!d) return toast(p, 'Đứng sát món đồ muốn xoay'); if (V.FURN[d.id].treo) return toast(p, 'Đồ treo tường thì chỉ dời qua lại thôi'); d.r = (d.r + 1) % 4; mark(i); }

/* ---------- mẫu bày trí: nhớ cách bày của sân, tầng dưới hay lầu, sau này bấm một cái là bày lại ---------- */
const gocNha = (i, f) => (f ? V.room(i, L[i].lv, f === 2) : V.LOTS[i]);
function mauBay(p, m) {
  const i = homeOf(p), k = Number.isInteger(m.k) && m.k >= 0 && m.k < V.MAU ? m.k : -1; if (i < 0 || k < 0 || L[i].owner !== p.token || !L[i].lv) return; const l = L[i], f = standOn(p, i), o = gocNha(i, f), ds = l.decor.filter((d) => floorOf(d) === f);
  while (p.mau.length < V.MAU) p.mau.push(null);
  if (m.a === 'xoa') { p.mau[k] = null; return; }
  if (m.a === 'luu') { if (!ds.length) return toast(p, 'Chỗ này chưa bày món nào'); p.mau[k] = { f, d: ds.map((d) => ({ id: d.id, x: Math.round((d.x - o.x) * 100) / 100, y: Math.round((d.y - o.y) * 100) / 100, r: d.r })) }; return toast(p, `📐 Đã lưu mẫu ${k + 1}: ${ds.length} món`, 'win'); }
  const q = p.mau[k]; if (m.a !== 'bay' || !q) return; if (q.f !== f) return toast(p, `Mẫu này của ${['ngoài sân', 'tầng dưới', 'trên lầu'][q.f]}`);
  l.decor = l.decor.filter((d) => floorOf(d) !== f); for (const d of ds) p.bag[d.id] = (p.bag[d.id] || 0) + 1; // cất hết chỗ này vào túi rồi mới lấy ra bày, nên không món nào sinh thêm hay mất đi
  let thieu = 0, vuong = 0; const max = [V.YARD_DECOR, V.HOUSES[l.lv].decor, V.LAU.decor][f], dem = [0, 0];
  for (const d of q.d) { const tr = V.FURN[d.id].treo ? 1 : 0, at = fit(p, i, o.x + d.x, o.y + d.y, d.id); if (dem[tr] >= (tr ? V.TREO : max) || stairsAt(p, i, at) || blocked(l, d.id, at)) { vuong++; continue; } if (!take(p, d.id)) { thieu++; continue; } dem[tr]++; l.decor.push({ id: d.id, x: at.x, y: at.y, r: d.r }); }
  mark(i); toast(p, `📐 Đã bày ${dem[0] + dem[1]} món${thieu ? `, thiếu ${thieu} món không có trong túi` : ''}${vuong ? `, ${vuong} món không vừa chỗ` : ''}`, 'win');
}
const sachMau = (v) => (Array.isArray(v) ? v.slice(0, V.MAU) : []).map((q) => { // đọc lại từ bản ghi
  if (!q || ![0, 1, 2].includes(q.f) || !Array.isArray(q.d)) return null; const d = q.d.filter((x) => x && typeof x.id === 'string' && V.FURN[x.id] && !!V.FURN[x.id].out === !q.f && isN(x.x) && isN(x.y) && [0, 1, 2, 3].includes(x.r)).slice(0, 60).map((x) => ({ id: x.id, x: x.x, y: x.y, r: x.r })); return d.length ? { f: q.f, d } : null;
});

/* ---------- dùng đồ bày: ngồi, nằm, đàn, vuốt ve ---------- */
function seat(p) { // đang ngồi ở đâu; đi chỗ khác, món đồ bị dời hay cất thì tự đứng dậy
  const s = p.ngoi; if (!s) return 0; const f = V.DUNG[s.d.id], c = V.choNgoi(s.d, s.n);
  if (!p.ws || p.drive || p.ride || !L[s.i].decor.includes(s.d) || Math.hypot(p.x / T - c.x, p.y / T - c.y) > 0.25) { p.ngoi = null; return 0; }
  return [f.nam ? 2 : 1, Math.round(f.h * 100), c.r];
}
const justSat = (p) => !!p.ngoi && core.now() - p.ngoi.at < 400; // máy người chơi còn báo chỗ cũ thêm một nhịp
function amNha(p, i, k) { // tiếng đàn, máy hát, chó mèo: ai ở cùng chỗ thì nghe
  const t = core.now(); if (t - (p.amAt || 0) < 2500) return false; p.amAt = t; const s = Math.floor(Math.random() * 3);
  for (const q of players.values()) if (q.ws && q.inside === p.inside && Math.hypot(q.x - p.x, q.y - p.y) < 14 * T) core.send(q, { t: 'fx', k: 'nha', a: k, s });
  return true;
}
function useDecor(p, m) {
  if (!playing() || p.drive || p.ride) return; const i = homeOf(p); if (i < 0) return;
  if (m.k === -1) { p.ngoi = null; return; }
  if (seat(p) && p.ngoi.d.id === 'dan' && m.k === -2) return void amNha(p, i, 'dan');
  const d = Number.isInteger(m.k) ? L[i].decor[m.k] : null, f = d && V.DUNG[d.id]; if (!f || floorOf(d) !== standOn(p, i) || Math.hypot(d.x - p.x / T, d.y - p.y / T) > 2.2 + (V.laThu(d.id) ? V.THU_XA : 0)) return; // chó mèo đi dạo nên với xa hơn
  if (!f.g) { if (amNha(p, i, f.am) && f.am !== 'hat') { p.emote = 5; p.emoteUntil = core.now() + 2500; } return; }
  const ban = new Set(); for (const q of players.values()) if (q !== p && seat(q) && q.ngoi.d === d) ban.add(q.ngoi.n);
  const dist = (n) => { const c = V.choNgoi(d, n); return Math.hypot(c.x - p.x / T, c.y - p.y / T); }, n = f.g.map((_, k) => k).filter((k) => !ban.has(k)).sort((a, b) => dist(a) - dist(b))[0];
  if (n === undefined) return toast(p, 'Hết chỗ rồi, chờ bạn kia đứng dậy nhé');
  const c = V.choNgoi(d, n); p.ngoi = { i, d, n, at: core.now() }; put(p, c); p.dir = ['down', 'right', 'up', 'left'][c.r];
}

/* ---------- câu cá, vào rừng ---------- */
function cast(p) {
  if (!playing()) return;
  const bien = inZone(p, 'bien'), moi = bien ? V.BAIT_BIEN : V.BAIT; if (!bien && !inZone(p, 'ben')) return toast(p, 'Ra bến sông hay bờ biển mới câu được');
  if (p.fish || guard.blocked(p)) return;
  if (!pay(p, moi)) return toast(p, '💸 Hết tiền mua mồi');
  const at = core.now() + rnd(...V.BITE); p.fish = { at, end: at + V.BITE_WIN, o: bien ? 'bien' : 'ben' };
}
function pull(p) {
  const f = p.fish, t = core.now(); if (!f) return; p.fish = null;
  if (t < f.at) return toast(p, 'Giật sớm quá, cá sợ chạy mất!', 'lose');
  if (t > f.end + 250) return toast(p, 'Chậm tay rồi, cá ăn hết mồi!', 'lose');
  guard.busyWork(p, t - f.at);
  const bang = f.o === 'bien' ? V.FISH_BIEN : V.FISH; let r = Math.random(), id = bang[0][0]; for (const [k, w] of bang) { if (r < w) { id = k; break; } r -= w; }
  give(p, id); p.stats.fish++; if (id === 'ca_vang') { p.stats.goldfish++; toastAll(`✨ ${p.name} câu được cá chép vàng!`, 'big'); } if (id === 'ca_ngu') toastAll(`🐋 ${p.name} câu được cá ngừ đại dương!`, 'big');
  const [lo, hi] = V.FISH_G[id], g = Math.round(lo * Math.pow(hi / lo, Math.pow(Math.random(), 1.7))), k = 'w_' + id, best = g > (p.stats[k] || 0); // con to hiếm dần
  if (best) p.stats[k] = g;
  toast(p, `🎣 Câu được ${itemName(id)} ${V.kg(g)}${best ? ', kỷ lục mới của bạn!' : ''}`, 'win'); P.track(p, 'fish'); P.checkAch(p);
}
function chop(p) {
  if (!playing()) return;
  const hai = Object.keys(V.HAI).find((z) => inZone(p, z)); if (hai) { if (!p.chop && !guard.blocked(p)) { p.chopAt = hai; p.chop = core.now() + V.HAI[hai].ms; } return; }
  const sen = inZone(p, 'hosen'); if (!sen && !inZone(p, 'rung')) return toast(p, 'Vào rừng tre mới kiếm củi được');
  if (p.chop || guard.blocked(p)) return; p.chopAt = sen ? 'hosen' : 'rung'; p.chop = core.now() + (sen ? V.SEN.ms : V.CHOP_MS);
}
function stamp(p) { // đóng dấu danh thắng: mỗi nơi mỗi ngày một lần
  if (!playing()) return; const d = V.danhAt(p.x, p.y); if (!d) return toast(p, 'Lại gần bục đóng dấu của danh thắng nhé');
  if (p.trip[d.id] === day()) return toast(p, `Hôm nay bạn đóng dấu ${d.n} rồi, mai ghé lại nhé`);
  const had = p.trip[d.id], paid = N.earn(p, had ? V.TRIP.again : V.TRIP.first); p.trip[d.id] = day();
  toast(p, `${d.i} ${d.n}: ${d.s}`, 'secret'); toast(p, `📮 Đã đóng dấu ${d.n}: +${fmt(paid)}`, 'win'); P.track(p, 'tour');
  const bo = V.DANH.filter((x) => (x.b || 1) === (d.b || 1)), n = bo.filter((x) => p.trip[x.id]).length;
  if (!had && n === bo.length) { toast(p, `🏅 Đủ ${n} dấu ${V.BO[d.b || 1][0]}: thưởng ${fmt(N.earn(p, V.TRIP[V.BO[d.b || 1][1]]))}`, 'win'); P.checkAch(p); }
}
const WISH = ['Tâm an thì vạn sự an.', 'Gieo nhân lành, gặt quả ngọt.', 'Năm mới bình an, nhà nhà sum họp.', 'Buông bớt lo toan, lòng nhẹ như mây.', 'Có lòng ắt có lộc.', 'Chậm một chút, vui nhiều hơn.'];
function incense(p) { // thắp hương ở chùa làng: mỗi ngày một lần, sư thầy cho một phần lộc
  if (!playing() || !inZone(p, 'chua')) return;
  if (today(p).chua) return toast(p, '🙏 Hôm nay bạn thắp hương rồi, mai ghé lại nhé');
  if (!pay(p, V.HUONG)) return toast(p, `💸 Nén hương ${fmt(V.HUONG)}`);
  daily(p, 'chua', 1); const [id, n] = core.pick(V.LOC); give(p, id, n); p.stats.huong++;
  toast(p, `🛕 Sư thầy: "${core.pick(WISH)}"`, 'secret'); toast(p, `🙏 Lộc chùa: ${itemName(id, n)}`, 'win'); P.checkAch(p);
}

/* ---------- làm nghề ---------- */
function craft(p, m) {
  const c = Object.prototype.hasOwnProperty.call(V.CRAFT, m.id) ? V.CRAFT[m.id] : null, n = count(m.n, V.CRAFT_MAX); if (!c || !n || !playing()) return;
  const home = p.home[c.st] ? N.homeLv(p, c.st) : 0;
  if (!home && (c.st === 'nghe' || !inZone(p, 'xuong'))) return toast(p, c.st === 'nghe' ? 'Đồ thủ công làm ở bàn thủ công tại nhà' : 'Tới Xưởng nghề hoặc về bếp nhà mình mới làm được');
  if (p.jobs[c.st]) return toast(p, `${V.STATIONS[c.st]} đang có mẻ của bạn rồi`);
  for (const [k, q] of Object.entries(c.need)) if (!has(p, k, q * n)) return toast(p, `Thiếu ${itemName(k)} (cần ${q * n})`);
  for (const [k, q] of Object.entries(c.need)) take(p, k, q * n);
  p.jobs[c.st] = { id: m.id, n, at: time() + Math.round(c.ms * n * V.HOME_SPEED[home]), ...(home ? { g: N.newGame(c.st) } : {}) }; toast(p, `🔨 Bắt đầu làm ${itemName(m.id, n)}`);
}
function collect(p, m) {
  const j = Object.prototype.hasOwnProperty.call(p.jobs, m.st) ? p.jobs[m.st] : null; if (!j || !(inZone(p, 'xuong') || (p.home[m.st] && N.homeLv(p, m.st)))) return;
  if (time() < j.at) return toast(p, 'Chưa xong, chờ thêm chút');
  delete p.jobs[m.st]; give(p, j.id, j.n); p.stats.crafts += j.n; toast(p, `✅ Nhận ${itemName(j.id, j.n)}`, 'win'); P.track(p, 'craft', j.n);
  if (j.q) { const paid = N.earn(p, Math.round(V.item(j.id).v * j.n * V.SKILL_BONUS)); toast(p, `👏 Thưởng khéo tay: +${fmt(paid)}`, 'win'); }
}
function buyFurn(p, m) {
  const f = Object.prototype.hasOwnProperty.call(V.FURN, m.id) ? V.FURN[m.id] : null; if (!f || !playing()) return;
  if (!inZone(p, 'xuong')) return toast(p, 'Tới Xưởng nghề mới mua được');
  const cost = f.v * V.FURN_MARKUP; if (!pay(p, cost)) return toast(p, `💸 ${f.n} giá ${fmt(cost)}`);
  give(p, m.id); toast(p, `🛋️ Đã mua ${itemName(m.id)}, về nhà bày thôi!`, 'win');
}

/* ---------- buôn bán ---------- */
function trade(p, m) { // bán cho thương lái ở Chợ quê
  const it = V.item(m.id), n = count(m.n, BAG_MAX); if (!it || !n || !playing()) return;
  if (!inZone(p, 'choque')) return toast(p, 'Ra Chợ quê mới bán được');
  if (!take(p, m.id, n)) return toast(p, 'Không đủ hàng');
  const d = today(p), sold = (d.sold = d.sold || {})[m.id] || 0, total = V.sellTotal(m.id, day(), sold, n);
  d.sold[m.id] = sold + n; p.money += total; toast(p, `💰 Bán ${itemName(m.id, n)}: +${fmt(total)}`, 'win');
}
function hangXen(p, m) { // mua của cô Năm hàng xén
  const deal = m.id === V.hxDeal(time()), n = deal ? 1 : count(m.n, V.HX_MAX); if (!playing() || !n) return;
  if (!deal && !Object.prototype.hasOwnProperty.call(V.HX, m.id)) return V.FURN[m.id] ? toast(p, 'Qua ngày mới, cô Năm đổi hàng hời rồi') : undefined;
  if (!inZone(p, 'choque')) return toast(p, 'Ra Chợ quê gặp cô Năm mới mua được');
  if (deal && p.vday.day === day() && p.vday.deal) return toast(p, 'Hàng hời mỗi người một cái một ngày, mai ghé lại nhé');
  if (!deal && (p.bag[m.id] || 0) + n > BAG_MAX) return toast(p, 'Túi đầy món này rồi');
  const got = !deal && ((today(p).hx = today(p).hx || {})[m.id] || 0);
  if (!deal && got + n > V.HX_DAY) return toast(p, `Hôm nay cô Năm chỉ còn bán cho bạn ${V.HX_DAY - got} ${itemName(m.id)}`);
  const cost = deal ? V.FURN[m.id].v * V.HX_DEAL : V.hxPrice(m.id) * n; if (!pay(p, cost)) return toast(p, `💸 Cần ${fmt(cost)}`);
  if (deal) daily(p, 'deal', 1); else today(p).hx[m.id] = got + n; give(p, m.id, n); toast(p, `🛒 Mua ${itemName(m.id, n)}: -${fmt(cost)}`, 'win');
}
const stallOf = (id) => { const p = players.get(id); return p && p.stall ? p : null; };
function freeSpot() { const used = new Set([...players.values()].filter((p) => p.stall).map((p) => p.stall.spot)); return V.SPOTS.findIndex((_, i) => !used.has(i)); }
function stock(p, m) { // bày hàng lên sạp, tự đặt giá
  const it = V.item(m.id), n = count(m.n, V.STALL_MAX); if (!it || !n || !playing()) return;
  if (!inZone(p, 'choque')) return toast(p, 'Ra Chợ quê mới bày hàng được');
  const [a, b] = V.STALL_BAND.map((k) => Math.round(it.v * k));
  if (!Number.isInteger(m.price) || m.price < a || m.price > b) return toast(p, `Giá mỗi món từ ${fmt(a)} tới ${fmt(b)}`);
  if (!has(p, m.id, n)) return toast(p, 'Không đủ hàng');
  if (!p.stall) { const s = freeSpot(); if (s < 0) return toast(p, 'Chợ quê hết chỗ, chờ có người dọn sạp'); p.stall = { spot: s, goods: [] }; }
  const g = p.stall.goods.find((x) => x.id === m.id);
  if (g) { if (g.n + n > V.STALL_MAX) return toast(p, `Mỗi món bày tối đa ${V.STALL_MAX} cái`); g.n += n; g.price = m.price; }
  else { if (p.stall.goods.length >= V.STALL_SLOTS) return toast(p, `Sạp chỉ bày được ${V.STALL_SLOTS} loại`); p.stall.goods.push({ id: m.id, n, price: m.price }); }
  take(p, m.id, n); markStall(p);
}
function unstock(p, m) {
  if (!p.stall) return; const k = p.stall.goods.findIndex((x) => x.id === m.id); if (k < 0) return;
  const [g] = p.stall.goods.splice(k, 1); give(p, g.id, g.n); tidyStall(p);
}
function tidyStall(p) { if (p.stall && !p.stall.goods.length) p.stall = null; markStall(p); }
function sold(q, g, n, who) { // trừ hàng, cộng tiền cho chủ sạp sau khi trừ phí chợ
  const net = Math.round(g.price * n * (1 - V.STALL_FEE)); g.n -= n; if (!g.n) q.stall.goods.splice(q.stall.goods.indexOf(g), 1);
  q.money += net; q.stats.sales += n; tell(q, `🧺 ${who} mua ${itemName(g.id, n)} ở sạp của bạn: +${fmt(net)}`, 'win'); tidyStall(q); P.checkAch(q);
}
function shopAt(p, m) { // mua ở sạp người khác, chủ vắng nhà vẫn mua được
  const q = stallOf(m.who), n = count(m.n, V.STALL_MAX); if (!q || q === p || !n || !playing()) return;
  if (!inZone(p, 'choque')) return;
  const g = q.stall.goods.find((x) => x.id === m.id); if (!g || g.n < n) return toast(p, 'Hết hàng mất rồi');
  if (g.price !== m.price) return toast(p, 'Chủ sạp vừa đổi giá, xem lại nhé');
  const over = (g.price - V.item(m.id).v) * n; if (!guard.canGive(p, over, q)) return; if (!guard.canGive(q, -over, p)) return toast(p, 'Sạp của tài khoản mới, hôm nay chưa bán rẻ thêm được');
  if (!pay(p, g.price * n)) return toast(p, '💸 Không đủ tiền');
  if (over > 0) guard.gave(p, q, over, 'mua sạp giá cao'); else guard.gave(q, p, -over, 'bán sạp giá rẻ');
  give(p, m.id, n); toast(p, `🧺 Mua ${itemName(m.id, n)} của ${q.name}: -${fmt(g.price * n)}`); sold(q, g, n, p.name);
}
function gift(p, m) {
  const q = players.get(m.to); if (!q || q === p || !q.ws || !V.item(m.id) || !near(p, q, 80)) return;
  if (!guard.canGive(p, V.item(m.id).v, q) || !take(p, m.id)) return;
  give(q, m.id); guard.gave(p, q, V.item(m.id).v, 'tặng ' + V.item(m.id).n); let bonus = '';
  if (p.username && q.username && !(p.vday.day === day() && (p.vday.pals || []).includes(q.token)) && guard.room(q) >= V.GIFT && (today(q), (q.vday.giftIn || 0) < V.GIFT_DAY) && daily(p, 'gift', V.GIFT_DAY)) {
    q.vday.giftIn = (q.vday.giftIn || 0) + 1; guard.receive(q, V.GIFT); (p.vday.pals = p.vday.pals || []).push(q.token); p.money += V.GIFT; q.money += V.GIFT; bonus = `, cả hai được ${fmt(V.GIFT)}`; }
  toast(p, `🎁 Tặng ${q.name} ${itemName(m.id)}${bonus}`, 'win'); toast(q, `🎁 ${p.name} tặng bạn ${itemName(m.id)}${bonus}`, 'win');
}

/* ---------- khách mặc cả: chủ sạp đứng ở chợ quê thì thỉnh thoảng có người trả giá ---------- */
function haggle(t) {
  const H = V.HAGGLE;
  for (const p of players.values()) {
    if (p.offer && (t > p.offer.until || !p.ws)) p.offer = null;
    if (!p.ws || !p.stall || !inZone(p, 'choque')) { p.haggleNext = 0; continue; }
    if (!p.haggleNext) { p.haggleNext = t + rnd(...H.every) * 1000; continue; }
    if (p.offer || t < p.haggleNext) continue;
    p.haggleNext = t + rnd(...H.every) * 1000;
    const goods = p.stall.goods.filter((g) => g.price <= V.item(g.id).v * H.over); if (!goods.length) continue; // hét giá quá thì khách bỏ đi luôn
    const g = core.pick(goods), n = Math.min(g.n, 1 + Math.floor(Math.random() * H.qty)), who = core.pick(['Bà Tám', 'Chú Sáu', 'Dì Ba', 'Cậu Út', 'Cô Hai', 'Thím Tư']);
    const each = Math.floor(Math.min(g.price * rnd(...H.cut), V.item(g.id).v * H.max) / 100) * 100;
    p.offer = { id: g.id, n, each, price: g.price, who, until: t + H.wait * 1000 };
    toast(p, `🗣️ ${who} trả ${fmt(each)} một ${V.item(g.id).n.toLowerCase()} (mua ${n}). Mở sạp của bạn để trả lời!`, 'secret');
  }
}
function haggleAnswer(p, m) {
  const o = p.offer; if (!o || !playing() || !inZone(p, 'choque') || !p.stall) return;
  p.offer = null;
  const g = p.stall.goods.find((x) => x.id === o.id); if (!g || g.n < o.n || g.price !== o.price) return toast(p, 'Hàng trên sạp vừa đổi, khách đi mất rồi');
  let each = o.each;
  if (!m.ok) { // giữ giá: có khi khách vẫn mua đúng giá, miễn là không cao quá mức khách máy chịu được
    if (g.price > V.item(g.id).v * V.NPC_BAND || Math.random() >= V.HAGGLE.keep) return toast(p, `${o.who} lắc đầu đi mất`, 'lose');
    each = g.price;
  }
  const net = each * o.n; g.n -= o.n; if (!g.n) p.stall.goods.splice(p.stall.goods.indexOf(g), 1);
  p.money += net; p.stats.sales += o.n; toast(p, `🤝 ${o.who} mua ${itemName(g.id, o.n)}: +${fmt(net)}`, 'win'); tidyStall(p); P.checkAch(p);
}

/* ---------- đi nhanh ---------- */
let events = null; // nạp muộn để tránh vòng require
function travel(p, m) {
  events = events || require('./events');
  const ev = events.state.ev; if (ev && ev.kind === 'congan') return toast(p, 'Công an đang kiểm tra, chạy bộ thôi!');
  if (core.now() - (p.lastGo || 0) < V.TRAVEL_MS) return toast(p, 'Từ từ, vài giây nữa đi tiếp');
  let to = Object.prototype.hasOwnProperty.call(V.SPOT_GO, m.to) ? V.SPOT_GO[m.to] : null;
  if (m.to === 'home') { const i = lotsOf(p).sort((a, b) => L[b].lv - L[a].lv)[0]; if (i === undefined) return toast(p, 'Bạn chưa có nhà. Tới Nhà làng mua đất nhé!'); to = V.gate(i); }
  else if (lotNo(m) >= 0) to = V.gate(m.lot);
  if (to) hop(p, to);
}
function hop(p, to) {
  p.lastGo = core.now(); p.inside = null; p.fish = null; p.chop = 0; if (p.taxi) { p.taxi = null; toast(p, '🚕 Bạn đi nhanh nên thôi chở khách'); } put(p, to);
}

function goTo(p, spot) { // tới chỗ một người bạn, cùng luật như đi nhanh
  events = events || require('./events'); const ev = events.state.ev; if (ev && ev.kind === 'congan') return toast(p, 'Công an đang kiểm tra, chạy bộ thôi!');
  if (core.now() - (p.lastGo || 0) < V.TRAVEL_MS) return toast(p, 'Từ từ, vài giây nữa đi tiếp'); hop(p, spot); return true;
}

/* ---------- vòng lặp ---------- */
let lastSec = 0, lastSend = 0;
function tick(t) {
  for (const p of online()) {
    if (p.fish && (t > p.fish.end + 400 || !inZone(p, p.fish.o || 'ben'))) { if (t > p.fish.end + 400) toast(p, 'Chậm tay rồi, cá ăn hết mồi!', 'lose'); p.fish = null; }
    if (p.chop) {
      if (!inZone(p, p.chopAt) || p.moving) { p.chop = 0; toast(p, 'Đi chỗ khác nên bỏ dở'); }
      else if (t >= p.chop && V.HAI[p.chopAt]) {
        const q = V.HAI[p.chopAt], n = Math.random() < q.two ? 2 : 1; p.chop = 0; give(p, q.id, n); toast(p, `${q.i} +${itemName(q.id, n)}`, 'win');
        if (q.rare && Math.random() < q.rare[1]) { give(p, q.rare[0]); toastAll(`🦪 ${p.name} nhặt được ${itemName(q.rare[0])}!`, 'big'); }
        P.track(p, 'nam'); guard.busyWork(p);
      }
      else if (t >= p.chop && p.chopAt === 'hosen') { p.chop = 0; const n = Math.random() < V.SEN.two ? 2 : 1; give(p, 'sen', n); toast(p, `🪷 +${n} bông sen`, 'win'); P.track(p, 'sen'); guard.busyWork(p); }
      else if (t >= p.chop) { p.chop = 0; const leaf = Math.random() < 0.45; give(p, 'go'); if (leaf) give(p, 'la', 2); toast(p, `🪓 +1 gỗ${leaf ? ', +2 lá dong' : ''}`, 'win'); P.track(p, 'chop'); guard.busyWork(p); }
    }
  }
  if (t - lastSec >= 1000) { lastSec = t; slow(t); }
  if (t - lastSend >= 200) { lastSend = t; push(); }
}
function slow(t) {
  const now = time();
  N.refill(); N.serve(t); N.weekly(); haggle(t); D.settle(); NB.tick(); TC.tick(); for (const p of players.values()) H.work(p);
  L.forEach((l, i) => {
    if (l.auc && l.auc.until <= now) { // chốt đấu giá
      const p = players.get(l.auc.by), amt = l.auc.amt; l.auc = null;
      if (p && canOwn(p, i)) { handOver(i, p); tell(p, `🔨 Bạn thắng đấu giá ${V.LOTS[i].name} với ${fmt(amt)}!`, 'big'); toastAll(`🔨 ${p.name} thắng đấu giá ${V.LOTS[i].name}: ${fmt(amt)}!`, 'big'); P.checkAch(p); }
      else { if (p) p.money += amt; mark(i); }
    }
    // ruộng làng hết hạn mà cây còn non (hild bị mất cây đào): giữ ruộng tới khi cây chín, chỉ không trồng thêm được
    if (V.LOTS[i].field && l.rent && l.rent.tenant) {
      const young = l.plots.filter((x) => x && V.readyAt(x) > now);
      if (l.rent.grace && !young.length) l.rent.until = now;
      else if (young.length && l.rent.until <= now) { l.rent.until = Math.max(...young.map(V.readyAt)); l.rent.grace = 1; mark(i); tell(players.get(l.rent.tenant), `🔑 Hết hạn thuê ${V.LOTS[i].name}, nhưng cây non được giữ lại tới khi chín rồi về túi bạn.`, 'secret'); }
    }
    if (l.rent && l.rent.tenant && l.rent.until <= now) { // hết hạn thuê: cây về túi người thuê
      const p = players.get(l.rent.tenant); clearPlots(i); takeEggs(l, p); if (V.LOTS[i].field) l.rent = null; else { l.rent.tenant = null; l.rent.until = 0; } mark(i);
      tell(p, `🔑 Hết hạn thuê ${V.LOTS[i].field ? '' : 'vườn '}${V.LOTS[i].name}. Cây chín đã cho vào túi, cây non được trả tiền giống.`, 'secret');
    }
  });
  for (const p of players.values()) if (p.stall) { // khách chợ máy ghé sạp, rẻ thì dễ bán
    if (!p.stallNext) p.stallNext = t + rnd(2, 5) * 60000;
    else if (t >= p.stallNext) {
      p.stallNext = t + rnd(2, 5) * 60000;
      const g = core.pick(p.stall.goods), k = g.price / V.item(g.id).v;
      if (k <= V.NPC_BAND && Math.random() < clamp(1 - (k - 1) * 2, 0.3, 1)) sold(p, g, Math.min(g.n, 1 + Math.floor(Math.random() * (V.item(g.id).v < 30000 ? 3 : 1))), core.pick(['Bà Tám', 'Chú Sáu', 'Dì Ba', 'Cậu Út', 'Cô Hai', 'Thím Tư']));
    }
  }
}

/* ---------- gửi cho người chơi: chỉ gửi phần thay đổi ---------- */
const nm = (id) => { const p = players.get(id); return p ? p.name : ''; };
function lotPub(i) {
  const l = L[i];
  const q = players.get(l.owner);
  const at = (k) => !!q && l.lv > 0 && N.baseOf(q, k) === i, quan = q && q.quan && at('quan') ? q.quan : null;
  return { ...(TC.con(i) ? { tc: TC.con(i) } : {}), pn: q ? Object.keys(q.pens || {}).filter(at) : [], sq: quan ? 1 : 0, sc: N.score(i), hb: l.hearts, bk: l.book, qg: quan ? quan.goods : null, o: l.owner, on: nm(l.owner), hd: l.had, lv: l.lv, up: l.up, rf: l.roof, nm: l.name, ...Object.fromEntries(STYLES.map((k) => [V.STYLE_KEY[k], l[k]])), pl: Array.from({ length: V.plots(i) }, (_, k) => { const x = l.plots[k]; return x ? { c: x.c, at: x.at, w: x.w, by: x.by, ...(x.h ? { h: 1 } : {}) } : null; }), h: l.hens, ea: l.eggAt, d: l.decor, sale: l.sale, rent: l.rent && { ...l.rent, tn: nm(l.rent.tenant) }, auc: l.auc && { ...l.auc, n: nm(l.auc.by) } };
}
const stallPub = (id) => { const p = stallOf(id); return p ? { n: p.name, spot: p.stall.spot, g: p.stall.goods } : null; };
function push() {
  if (!unsent.size) return;
  const o = { t: 'vil', now: time(), l: {}, s: {} };
  for (const k of unsent) if (k[0] === 'l') o.l[k.slice(1)] = lotPub(+k.slice(1)); else o.s[k.slice(1)] = stallPub(k.slice(1));
  unsent.clear(); const msg = JSON.stringify(o); for (const p of online()) core.send(p, msg);
}
function welcome(p) { // gửi trọn bộ khi vừa vào chợ
  H.back(p);
  const o = { t: 'vil', full: true, now: time(), l: {}, s: {} };
  L.forEach((_, i) => { o.l[i] = lotPub(i); }); for (const q of players.values()) if (q.stall) o.s[q.token] = stallPub(q.token);
  core.send(p, o);
  lotsOf(p).forEach((i) => unsent.add('l' + i)); if (p.stall) markStall(p); // tên hiển thị có thể vừa đổi
  if (p.quan && p.quan.away) { tell(p, `🍜 Lúc bạn vắng, quán bán được ${p.quan.away.n} món: +${fmt(p.quan.away.got)}`, 'win'); p.quan.away = null; }
  // mỗi bản mới báo một lần; người vừa lập tài khoản thì chưa biết bản cũ nên không báo, đỡ che màn hình lúc đang học chơi
  if (p.news !== S.NEWS.v) { const fresh = !p.news && core.now() - p.born < 36e5; p.news = S.NEWS.v; if (!fresh) for (const x of S.NEWS.list) toast(p, x, 'secret'); }
  if (p.mail.length) { toast(p, `📬 Lúc bạn vắng nhà có ${p.mail.length} tin:`, 'secret'); for (const x of p.mail.slice(-4)) toast(p, x); p.mail = []; }
}

/* ---------- lưu và nạp ---------- */
const isN = core.isNum, int = (v) => (isN(v) ? Math.max(0, Math.round(v)) : 0);
let saving = null;
async function drain() {
  while (dirty.size && core.store) {
    const i = dirty.values().next().value; dirty.delete(i);
    try { await core.store.setMeta('lot:' + i, JSON.parse(JSON.stringify(L[i]))); }
    catch (e) { dirty.add(i); console.error('[!] Lỗi lưu đất làng, thử lại sau 2 giây:', e.message); await new Promise((r) => setTimeout(r, 2000)); }
  }
}
function save() { if (core.store) { N.save(core.store); D.save(core.store); NB.save(core.store); } if (!saving && dirty.size && core.store) saving = drain().finally(() => { saving = null; }); return saving; }
const busy = () => !!saving || dirty.size > 0 || N.busy() || D.busy() || NB.busy(); // tắt máy chủ phải chờ cả phiên đấu giá ghi xong
function cleanLot(i, d) {
  const l = blank(); if (!d || typeof d !== 'object') return l;
  const who = (id) => (typeof id === 'string' && players.has(id) ? id : null);
  const plots = () => d.plots.slice(0, V.plots(i)).map((x) => (x && V.CROPS[x.c] && who(x.by) ? { c: x.c, at: int(x.at), w: x.w ? 1 : 0, by: x.by, ...(x.h ? { h: 1 } : {}) } : null));
  if (V.LOTS[i].field) { if (d.rent && who(d.rent.tenant)) { l.rent = { price: d.rent.price === V.FIELD.more ? V.FIELD.more : V.FIELD.price, tenant: d.rent.tenant, until: int(d.rent.until), ...(d.rent.grace ? { grace: 1 } : {}) }; if (Array.isArray(d.plots)) l.plots = plots(); } return l; }
  l.owner = who(d.owner); l.roof = Number.isInteger(d.roof) && V.ROOFS[d.roof] ? d.roof : 0;
  if (d.auc && who(d.auc.by) && !l.owner) l.auc = { by: d.auc.by, amt: int(d.auc.amt), until: int(d.auc.until) };
  if (!l.owner) return l; // chủ cũ không còn (đã reset chợ) thì đất về làng
  l.lv = clamp(int(d.lv), 0, 3); l.up = d.up && l.lv >= V.LAU.min ? 1 : 0; l.hens = clamp(int(d.hens), 0, 8); l.eggAt = int(d.eggAt); l.sale = int(d.sale); l.xong = typeof d.xong === 'string' ? d.xong : ''; l.loc = typeof d.loc === 'string' ? d.loc : '';
  l.name = core.cleanText(d.name, V.NAME_MAX);
  for (const k of STYLES) l[k] = Number.isInteger(d[k]) && V.STYLE[k][d[k]] ? d[k] : 0;
  if (Array.isArray(d.had)) l.had = [...new Set(d.had.filter((x) => { const [k, v] = String(x).split(':'); return STYLES.includes(k) && V.STYLE[k][v] && String(x) === `${k}:${Number(v)}`; }))];
  if (Array.isArray(d.plots)) l.plots = plots();
  if (Array.isArray(d.hearts)) l.hearts = d.hearts.filter(who).slice(0, 200);
  if (Array.isArray(d.book)) l.book = d.book.filter((x) => x && who(x.i) && typeof x.s === 'string').slice(0, V.BOOK.max).map((x) => ({ i: x.i, n: core.cleanText(x.n, 16), s: core.cleanText(x.s, V.BOOK.len), at: int(x.at) }));
  if (Array.isArray(d.decor)) l.decor = d.decor.filter((x) => x && V.FURN[x.id] && isN(x.x) && isN(x.y)).slice(0, 120).map((x) => ({ id: x.id, x: x.x, y: x.y, r: int(x.r) % 4 }));
  if (d.rent && int(d.rent.price)) l.rent = { price: int(d.rent.price), tenant: who(d.rent.tenant), until: int(d.rent.until) };
  return l;
}
async function load(st) {
  await N.load(st); await D.load(st); await NB.load(st);
  const was = ver, docs = await Promise.all(V.LOTS.map((_, i) => st.getMeta('lot:' + i)));
  if (was !== ver || busy()) return; // đang đọc mà đất vừa đổi thì thôi, giữ bản đang có
  docs.forEach((d, i) => { L[i] = cleanLot(i, d); V.levels[i] = L[i].lv; V.ups[i] = L[i].up; });
}
function reset() { L = V.LOTS.map(() => blank()); V.levels.fill(0); V.ups.fill(0); dirty.clear(); unsent.clear(); N.reset(); D.reset(); NB.reset(); }

const blankPlayer = () => ({ mau: [], bag: {}, jobs: {}, home: {}, pens: {}, nha: -1, cho: {}, quan: null, tho: null, stall: null, mail: [], vday: { day: '' }, inside: null, fish: null, chop: 0, chopAt: 'rung', news: '', trip: {} });
function cleanPlayer(d) { // đọc phần của làng trong bản ghi người chơi
  const o = blankPlayer(), v = d && d.village; if (!v || typeof v !== 'object') return o;
  o.mau = sachMau(v.mau);
  if (v.bag) for (const k of Object.keys(v.bag)) if (V.item(k) && int(v.bag[k])) o.bag[k] = Math.min(BAG_MAX, int(v.bag[k]));
  if (v.jobs) for (const st of Object.keys(V.STATIONS)) {
    const j = v.jobs[st]; if (!j || !V.CRAFT[j.id] || !int(j.n)) continue;
    o.jobs[st] = { id: j.id, n: Math.min(V.CRAFT_MAX, int(j.n)), at: int(j.at), ...(j.q ? { q: 1 } : {}), ...(j.g && ['lua', 'nho', 'to'].includes(j.g.k) ? { g: j.g } : {}) };
  }
  if (Number.isInteger(v.nha) && V.LOTS[v.nha]) o.nha = v.nha;
  if (v.cho && typeof v.cho === 'object') for (const k of N.KEYS) if (Number.isInteger(v.cho[k]) && V.LOTS[v.cho[k]]) o.cho[k] = v.cho[k];
  o.tho = H.clean(v.tho); if (typeof v.news === 'string') o.news = v.news.slice(0, 12);
  if (v.trip && typeof v.trip === 'object') for (const d of V.DANH) if (typeof v.trip[d.id] === 'string') o.trip[d.id] = v.trip[d.id].slice(0, 10);
  if (v.home) for (const k of Object.keys(V.HOME_ST)) if (v.home[k]) o.home[k] = 1;
  if (v.pens) for (const k of Object.keys(V.PENS)) if (v.pens[k]) o.pens[k] = { at: int(v.pens[k].at) };
  if (v.quan && typeof v.quan === 'object') { o.quan = { goods: {}, staff: int(v.quan.staff), away: v.quan.away && int(v.quan.away.n) ? { n: int(v.quan.away.n), got: int(v.quan.away.got) } : null }; for (const k of V.QUAN.sells) if (v.quan.goods && int(v.quan.goods[k])) o.quan.goods[k] = Math.min(V.QUAN.cap, int(v.quan.goods[k])); }
  if (v.stall && Array.isArray(v.stall.goods)) { const g = v.stall.goods.filter((x) => x && V.item(x.id) && int(x.n) && int(x.price)).map((x) => ({ id: x.id, n: int(x.n), price: int(x.price) })); if (g.length && V.SPOTS[v.stall.spot]) o.stall = { spot: v.stall.spot, goods: g }; }
  if (Array.isArray(v.mail)) o.mail = v.mail.filter((x) => typeof x === 'string').slice(-20);
  if (v.vday && typeof v.vday.day === 'string') o.vday = { day: v.vday.day, ...NAM.load(v.vday), help: int(v.vday.help), gift: int(v.vday.gift), giftIn: int(v.vday.giftIn), xong: int(v.vday.xong), deal: int(v.vday.deal), chua: int(v.vday.chua), out: int(v.vday.out), inn: int(v.vday.inn), pals: Array.isArray(v.vday.pals) ? v.vday.pals.filter((x) => typeof x === 'string') : [], extra: int(v.vday.extra), hearts: int(v.vday.hearts), dl: (Array.isArray(v.vday.dl) ? v.vday.dl : []).filter(isN).slice(-9), hx: Object.fromEntries(Object.entries(v.vday.hx || {}).filter(([k]) => V.HX[k]).map(([k, n]) => [k, int(n)])), sold: Object.fromEntries(Object.entries(v.vday.sold || {}).filter(([k]) => V.item(k)).map(([k, n]) => [k, int(n)])) };
  return o;
}
const snap = (p) => ({ mau: p.mau, bag: p.bag, jobs: p.jobs, home: p.home, pens: p.pens, nha: p.nha, cho: p.cho, quan: p.quan, tho: p.tho, stall: p.stall, mail: p.mail, vday: p.vday, news: p.news, trip: p.trip });
// Tài sản: đất + nhà tính nửa giá, hàng hoá tính nửa giá thu mua, cây đang trồng tính nửa tiền giống (chín rồi thì nửa giá nông sản), tiền đang đấu giá tính đủ
core.bidsOf = (p) => D.list.reduce((s, a) => s + (a.by === p.token ? a.amt : 0), 0) + L.reduce((s, l) => s + (l.auc && l.auc.by === p.token ? l.auc.amt : 0), 0); // tiền đang treo ở đấu giá
core.extraWorth = (p) => {
  if (!p.bag) return 0; let s = 0;
  for (const k in p.bag) s += V.item(k).v * p.bag[k]; if (p.stall) for (const g of p.stall.goods) s += V.item(g.id).v * g.n; for (const k in p.jobs) s += V.item(p.jobs[k].id).v * p.jobs[k].n;
  for (const k in p.home) s += V.HOME_ST[k]; for (const k in p.pens) s += V.PENS[k].price;
  s += H.worth(p);
  if (p.quan) { s += V.QUAN.price; for (const k in p.quan.goods) s += V.item(k).v * p.quan.goods[k]; }
  const t = time(); for (const l of L) for (const x of l.plots) if (x && x.by === p.token && !x.h) { const c = V.CROPS[x.c]; s += V.readyAt(x) <= t ? c.y * V.item(x.c).v : c.seed; }
  L.forEach((l, i) => { if (l.owner === p.token) { s += value(i) + l.hens * V.HEN; for (const d of l.decor) s += V.FURN[d.id].v; } });
  s = Math.floor(s / 2) + D.worthOf(p) + NB.worthOf(p); for (const l of L) if (l.auc && l.auc.by === p.token) s += l.auc.amt;
  return s;
};
// lộc phủ: căn nào đã phát hôm nay thì thôi, không chuyền nhà qua tay nhau để lĩnh nhiều lần được
core.locPhu = (p) => {
  const i = L.findIndex((l) => l.owner === p.token && l.lv >= 3 && l.loc !== day()); if (i < 0) return;
  L[i].loc = day(); mark(i); p.money += V.LOC_PHU; toast(p, `🏯 Lộc phủ: chủ biệt phủ nhận thêm ${fmt(V.LOC_PHU)}`, 'win');
};
core.houseOf = (p) => L.reduce((m, l) => (l.owner === p.token ? Math.max(m, l.lv) : m), 0);

module.exports = {
  goTo, vuong, traDat, tiec: (i) => TC.con(i),
  get lots() { return L; },
  N, D, NB, NAM, blank, reset, load, save, busy, welcome, push, slow, tick, blankPlayer, cleanPlayer, snap, eggs, minBid, value, farmer, give, take, dirty, cleanLot, lotPub, leave,
  open() { },
  pending() { return 0; }, pub() { return null; },
  seat, justSat,
  me(p) { const t = core.now(); return { vil: { ...NAM.me(p), trip: p.trip, bag: p.bag, mau: p.mau.map((q) => q && [q.f, q.d.length]), jobs: p.jobs, inside: p.inside, deal: p.vday.day === day() && p.vday.deal ? 1 : 0, chua: p.vday.day === day() && p.vday.chua ? 1 : 0, sold: p.vday.day === day() ? p.vday.sold || {} : {}, extra: p.vday.day === day() ? p.vday.extra || 0 : 0, home: p.home, pens: p.pens, nha: N.baseOf(p), cho: N.places(p), quan: p.quan, tho: p.tho, offer: p.offer || null, hx: p.vday.day === day() ? p.vday.hx || {} : {}, orders: N.orders, feast: N.feast(p), noi: NB.pub(p), auctions: D.pub(), day: day(), fish: p.fish ? (t >= p.fish.at ? 2 : 1) : 0, chop: p.chop ? Math.max(1, Math.ceil((p.chop - t) / 1000)) * 1000 : 0, quiz: guard.quizPub(p) } }; },
  handlers: {
    v_land: buyLand, v_bid: bid, v_sell: sellLand, v_list: listLand, v_buy: buyListed, v_rent: setRent, v_rentin: rentIn, v_field: rentField, v_build: build, v_roof: roof, v_style: style, v_name: rename, v_movehouse: moveHouse, v_book: bookWrite, v_unbook: bookErase,
    v_plant: plant, v_water: water, v_harvest: harvest, v_hen: hen, v_egg: egg, v_enter: enter, v_exit: leave, v_lau: addFloor, v_stairs: climb, v_place: place, v_pick: pickUp, v_turn: turn, v_move: move, v_dung: useDecor, v_mau: mauBay,
    ...NAM.handlers, v_haggle: haggleAnswer, v_quiz: guard.answer, v_cast: cast, v_pull: pull, v_chop: chop, v_huong: incense, v_dau: stamp, v_craft: craft, v_collect: collect, v_furn: buyFurn,
    v_trade: trade, v_hx: hangXen, v_stock: stock, v_unstock: unstock, v_shop: shopAt, v_gift: gift, v_go: travel, ...N.handlers, ...D.handlers, ...NB.handlers, ...H.handlers, ...TC.handlers,
  },
};
