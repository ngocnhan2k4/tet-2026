'use strict';
// SHOP ĐỒ TẾT + ÔNG ĐỊA. v4: đồ hiếm bán theo đợt mỗi ngày (số lượng có hạn cả server), đồ giới hạn dịp Tết.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, now, toast, toastAll, inZone, perk, pay, fmt, short, playing } = core;

const RARE_POOL = Object.keys(S.ITEMS).filter((id) => S.ITEMS[id].rare);
const market = { day: '', items: [], sold: {} }; // đợt đồ hiếm hôm nay

function rareOf(day) { // mỗi ngày 3 món, ai cũng thấy giống nhau
  const r = core.seeded('rare|' + day), pool = [...RARE_POOL], out = [];
  while (out.length < S.RARE_PER_DAY && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}
function ensureMarket(t = core.time()) {
  const day = S.vnDay(t);
  if (market.day !== day) { market.day = day; market.items = rareOf(day); market.sold = {}; saveMarket(); }
  return market;
}
function saveMarket() { if (core.store && core.store.setMeta) core.store.setMeta('market', { day: market.day, sold: market.sold }).catch((e) => console.error('[!] Lỗi lưu đợt đồ hiếm:', e.message)); }
function loadMarket(doc) { // khởi động lại server trong ngày: giữ số đã bán
  ensureMarket();
  if (doc && doc.day === market.day && doc.sold && typeof doc.sold === 'object') for (const id of market.items) market.sold[id] = Math.max(0, doc.sold[id] | 0);
}
const stockLeft = (id) => S.RARE_STOCK - (market.sold[id] || 0);

const sale = { until: 0 }; // sự kiện Phiên chợ giảm giá: đồ thường giảm 20%
const priceOf = (it, t = now()) => (sale.until > t && !it.rare && !it.tet && !it.noel ? Math.round(it.price * (1 - S.SALE_OFF) / 1000) * 1000 : it.price);
function buy(p, id) {
  const it = S.ITEMS[id];
  if (!it || !playing()) return;
  const where = it.slot === 'chu' ? 'thaydo' : 'shop';
  if (!inZone(p, where)) return toast(p, where === 'thaydo' ? 'Tới chỗ Thầy đồ mới xin chữ được!' : 'Vào shop mới mua được!');
  if (p.owned.includes(id)) return;
  if (it.qua) return toast(p, `${it.name} chỉ đổi được bằng phiếu quà ở sạp bắn cá ông Cường`);
  if (it.rare) {
    ensureMarket();
    if (!market.items.includes(id)) return toast(p, `${it.name} hôm nay không bày bán. Mai ghé lại xem!`);
    if (stockLeft(id) <= 0) return toast(p, `😢 ${it.name} đã bán hết đợt này!`);
  }
  if (it.tet && !S.tetSaleOpen(core.time())) return toast(p, `${it.name} chỉ bán từ 23 tháng Chạp tới mùng 5 Tết.`);
  if (it.noel && !S.noelOpen(core.time())) return toast(p, `${it.name} chỉ bán dịp Noel, hẹn năm sau nhé!`);
  const price = priceOf(it);
  if (!pay(p, price)) return toast(p, '💸 Không đủ tiền mua ' + it.name);
  p.owned.push(id);
  if (!it.rare) (p.fresh = p.fresh || {})[id] = { at: now(), paid: price }; // để trả lại khi mua lầm
  p.equip[it.slot] = id;
  // mua, trả, mua lại cùng một món thì không báo cả chợ lần nữa (trả lại không mất tiền nên từng spam được)
  const again = (p.shown = p.shown || new Set()).has(id); p.shown.add(id);
  if (again && !it.rare) return;
  core.khoe(p, 'do', `Sắm ${it.name}`);
  if (it.rare) {
    market.sold[id] = (market.sold[id] || 0) + 1; saveMarket();
    toastAll(`💎 ${p.name} vừa tậu đồ hiếm ${it.name} (${fmt(it.price)})! Còn ${stockLeft(id)} cái.`, 'big');
    P.track(p, 'rare');
  } else if (it.tet) {
    toastAll(`🧧 ${p.name} vừa sắm đồ Tết giới hạn ${it.name}!`, 'big');
    P.track(p, 'tet');
  } else if (it.noel) toastAll(`🎄 ${p.name} vừa sắm đồ Noel ${it.name}!`, 'big');
  else toastAll(`🛍️ ${p.name} vừa sắm ${it.name}`);
  P.checkAch(p);
}
const refund = (p, id) => { const f = p.fresh && p.fresh[id]; return f && now() - f.at < S.REFUND ? f.paid : 0; };
function sell(p, id) {
  const it = S.ITEMS[id];
  if (!it || !p.owned.includes(id)) return;
  if (!inZone(p, 'shop') && !inZone(p, 'thaydo')) return;
  if (it.qua) return toast(p, 'Quà ông Cường tặng, giữ lại làm kỷ niệm chứ ai bán');
  p.owned = p.owned.filter((x) => x !== id);
  if (p.equip[it.slot] === id) p.equip[it.slot] = null;
  const back = refund(p, id), get = back || Math.floor(it.price / 2); if (p.fresh) delete p.fresh[id];
  p.money += get;
  toast(p, back ? `↩️ Đã trả lại ${it.name}, nhận đủ ${fmt(get)}` : `Đã bán ${it.name}, nhận ${fmt(get)}`);
}
function equip(p, id, slot) {
  if (id && S.ITEMS[id] && p.owned.includes(id)) p.equip[S.ITEMS[id].slot] = id;
  else if (!id && S.SLOTS.includes(slot)) p.equip[slot] = null;
}
function beg(p) {
  if (!playing() || !inZone(p, 'ongdia')) return;
  const t = now();
  if (p.money >= S.BEG_LIMIT) return toast(p, `👴 Ông Địa: "Còn ${fmt(p.money)} mà xin gì nữa con!" (chỉ phát khi dưới ${fmt(S.BEG_LIMIT)})`);
  // đồ mới mua còn trả lại được đủ tiền thì tính như tiền đang có, không thì mua rồi xin rồi trả lại mãi được
  const held = p.owned.reduce((s, id) => s + refund(p, id), 0) + (core.pendingFor ? core.pendingFor(p.token) : 0) + (core.bidsOf ? core.bidsOf(p) : 0);
  if (p.money + held >= S.BEG_LIMIT) return toast(p, `👴 Ông Địa: "Con còn tiền đang đặt hoặc đồ mới mua trả lại được mà, xin gì nữa!"`);
  if (P.ensureDay(p).beg >= S.BEG_MAX) return toast(p, `👴 Ông Địa: "Hôm nay ông hết lộc cho con rồi, mai ghé nghen!" (tối đa ${S.BEG_MAX} lần một ngày)`);
  const d = P.ensureDay(p), full = d.beg < S.BEG_FULL, cd = full ? S.BEG_COOLDOWN : S.BEG_LESS_CD;
  if (t - p.lastBeg < cd) return toast(p, `👴 Ông Địa: "Từ từ, ${Math.ceil((cd - (t - p.lastBeg)) / 1000)} giây nữa quay lại."`);
  const lk = P.luck(p), bonus = lk === 'daicat' ? 1.2 : lk === 'cat' ? 1.1 : lk === 'hung' ? 0.9 : 1;
  const amt = Math.round((full ? S.BEG_AMOUNT : S.BEG_LESS) * (full && perk(p, 'ao_dai_do') ? 2 : 1) * bonus);
  p.money += amt; p.lastBeg = t; d.beg++;
  if (d.beg === S.BEG_FULL) toast(p, `👴 Ông Địa: "Hôm nay ông phát nhiều rồi, từ giờ mỗi lần ${fmt(S.BEG_LESS)} thôi nghen!"`);
  toastAll(`🧧 Ông Địa lì xì ${p.name} ${fmt(amt)}${bonus !== 1 ? ` (quẻ ${S.QUE[lk].name} ${bonus > 1 ? '+' : ''}${Math.round((bonus - 1) * 100)}%)` : ''}. Năm mới phát tài!`);
  P.track(p, 'beg');
}

module.exports = {
  zone: 'shop',
  sale, priceOf, market, rareOf, ensureMarket, loadMarket, stockLeft,
  buy, sell, equip, beg,
  open() { ensureMarket(); },
  tick() { },
  handlers: { buy: (p, m) => buy(p, m.id), sell: (p, m) => sell(p, m.id), equip: (p, m) => equip(p, m.id, m.slot), beg },
  pending() { return 0; },
  pub(t) {
    ensureMarket();
    return { day: market.day, rare: market.items.map((id) => ({ id, left: stockLeft(id) })), tetOpen: S.tetSaleOpen(core.time()), sale: Math.max(0, sale.until - t) };
  },
  me(p) { const o = {}; for (const id of Object.keys(p.fresh || {})) { const v = refund(p, id); if (v) o[id] = v; else delete p.fresh[id]; } return { refund: o }; },
  short,
};
