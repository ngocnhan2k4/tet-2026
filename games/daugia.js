'use strict';
// PHIÊN ĐẤU GIÁ ĐỒ ở Nhà làng: người chơi gửi đồ trong túi, ai trả cao nhất khi hết giờ thì được. Số liệu ở V.AUCTION.
const S = require('../public/village-data.js');
const core = require('../lib/core');
const guard = require('../lib/guard');
const { checkAch } = require('../lib/progress');
const { players, toast, toastAll, inZone, pay, fmt } = core;
const V = S.V;

module.exports = (vil) => { // vil: { time, has, give, take, itemName, tell }
  const { time, has, give, take, itemName, tell } = vil;
  let list = [], seq = 0, dirty = false, writing = 0;
  const worth = (a) => V.item(a.item).v * a.n;
  const minBid = (a) => (a.by ? Math.ceil(Math.round(a.amt * (1 + V.AUCTION.step)) / 100) * 100 : a.start);

  function consign(p, m) {
    const A = V.AUCTION, it = V.item(m.id), n = Number.isInteger(m.n) && m.n > 0 ? Math.min(m.n, A.qty) : 0;
    if (!it || !n || !core.playing()) return;
    if (!inZone(p, 'nhalang')) return toast(p, 'Tới Nhà làng mới gửi đấu giá được');
    if (list.some((a) => a.seller === p.token)) return toast(p, 'Mỗi người gửi một món một lần, chờ phiên trước xong đã');
    if (list.length >= A.max) return toast(p, 'Phiên đang kín món, lát nữa quay lại');
    const [lo, hi] = A.start.map((k) => Math.round(it.v * k));
    if (!Number.isInteger(m.price) || m.price < lo || m.price > hi) return toast(p, `Giá khởi điểm mỗi món từ ${fmt(lo)} tới ${fmt(hi)}`);
    if (!has(p, m.id, n) || !take(p, m.id, n)) return toast(p, 'Không đủ hàng');
    list.push({ id: ++seq, seller: p.token, item: m.id, n, start: m.price * n, by: null, amt: 0, until: time() + A.ms }); dirty = true;
    if (core.now() - (p.lastAd || 0) > 30000) { p.lastAd = core.now(); toastAll(`📦 ${p.name} gửi đấu giá ${itemName(m.id, n)}, khởi điểm ${fmt(m.price * n)}. Ra Nhà làng trả giá!`); }
  }
  function bid(p, m) {
    const a = list.find((x) => x.id === m.aid); if (!a || !core.playing() || a.until <= time()) return;
    if (!inZone(p, 'nhalang')) return toast(p, 'Tới Nhà làng mới trả giá được');
    if (a.seller === p.token) return toast(p, 'Đồ của mình mà');
    if (a.by === p.token) return toast(p, 'Bạn đang trả giá cao nhất rồi');
    const min = minBid(a), top = worth(a) * V.AUCTION.top;
    if (!Number.isInteger(m.amt) || m.amt < min) return toast(p, `Giá thấp nhất bây giờ là ${fmt(min)}`);
    if (m.amt > top) return toast(p, `Món này trả tối đa ${fmt(top)}`); // trần để không ai dồn tiền qua đấu giá
    const seller = players.get(a.seller);
    // tài khoản mới: tính cả phần trả vượt giá trị ở các phiên khác đang dẫn đầu, kẻo dồn tiền qua nhiều phiên cùng lúc
    const lead = list.reduce((s, x) => s + (x !== a && x.by === p.token ? Math.max(0, x.amt - worth(x)) : 0), 0);
    const over = m.amt - worth(a), wait = list.reduce((s, x) => s + (x !== a && x.by && x.seller === a.seller && guard.young(players.get(x.by) || p) ? Math.max(0, x.amt - worth(x)) : 0), 0);
    if (!guard.canGive(p, Math.max(0, over) + lead) || !guard.canGive(p, over, seller, wait)) return;
    const cheap = (young) => list.reduce((s, x) => s + (x !== a && x.by === p.token && (!young || guard.young(players.get(x.seller) || p)) ? Math.max(0, worth(x) - x.amt) : 0), 0); // phần mua rẻ đang chờ ở các phiên khác
    if (over < 0 && -over + cheap(false) > guard.room(p)) return toast(p, `🧧 Để giải Tết công bằng, mỗi ngày chỉ được lời tối đa ${fmt(S.GUARD.CAP_IN)} từ người khác. Trả giá cao hơn thử nhé`);
    if (seller && !guard.canGive(seller, -over, p, cheap(true))) return toast(p, 'Người gửi là tài khoản mới, chưa bán rẻ hơn giá trị được');
    if (!pay(p, m.amt)) return toast(p, '💸 Không đủ tiền trả giá');
    refund(a, `📦 ${p.name} trả cao hơn bạn ${itemName(a.item, a.n)}`);
    a.by = p.token; a.amt = m.amt; a.until = Math.max(a.until, time() + V.AUCTION.extra); dirty = true;
    toast(p, `🔨 Bạn dẫn đầu với ${fmt(m.amt)}`, 'win');
  }
  function cancel(p, m) { // rút món khi chưa ai trả
    const a = list.find((x) => x.id === m.aid); if (!a || a.seller !== p.token || !core.playing()) return;
    if (!inZone(p, 'nhalang')) return toast(p, 'Tới Nhà làng mới rút được');
    if (a.by) return toast(p, 'Đã có người trả giá, không rút được nữa');
    list = list.filter((x) => x !== a); dirty = true; give(p, a.item, a.n); toast(p, `📦 Đã rút ${itemName(a.item, a.n)} về túi`);
  }
  function refund(a, why) {
    const q = a.by && players.get(a.by); if (!q) return;
    q.money += a.amt; tell(q, `${why}. Đã hoàn ${fmt(a.amt)}.`, 'secret');
  }
  function settle() {
    const t = time(), done = list.filter((a) => a.until <= t); if (!done.length) return;
    list = list.filter((a) => a.until > t); dirty = true;
    for (const a of done) {
      const seller = players.get(a.seller), buyer = a.by && players.get(a.by);
      if (!buyer) { if (seller) { give(seller, a.item, a.n); tell(seller, `📦 Không ai trả giá, ${itemName(a.item, a.n)} đã về túi bạn`); } continue; }
      if (seller && worth(a) - a.amt > guard.room(buyer)) { // trong lúc chờ chốt người mua đã nhận đủ từ chỗ khác
        give(seller, a.item, a.n); tell(seller, `📦 Phiên ${itemName(a.item, a.n)} huỷ vì người mua đã nhận đủ từ người khác hôm nay, hàng đã về túi bạn`);
        buyer.money += a.amt; tell(buyer, `📦 Hôm nay bạn đã nhận đủ từ người khác nên không mua rẻ ${itemName(a.item, a.n)} được nữa, hoàn lại ${fmt(a.amt)}`, 'secret'); continue;
      }
      give(buyer, a.item, a.n); if (seller) { buyer.stats.wins++; checkAch(buyer); } tell(buyer, `📦 Bạn thắng đấu giá ${itemName(a.item, a.n)} với ${fmt(a.amt)}`, 'win');
      if (!seller) continue;
      const extra = Math.max(0, a.amt - worth(a) - guard.room(seller)); // trong lúc chờ chốt người gửi có thể đã nhận đủ từ chỗ khác
      if (extra > 0) { a.amt -= extra; buyer.money += extra; tell(buyer, `📦 ${seller.name} đã nhận đủ tiền từ người khác hôm nay, hoàn lại bạn ${fmt(extra)}`, 'secret'); }
      const net = Math.round(a.amt * (1 - V.AUCTION.fee)), over = a.amt - worth(a);
      seller.money += net; seller.stats.sales += a.n; tell(seller, `📦 ${buyer.name} mua ${itemName(a.item, a.n)} của bạn: +${fmt(net)} (đã trừ phí chợ)`, 'win');
      if (over > 0) guard.gave(buyer, seller, over, 'đấu giá cao'); else guard.gave(seller, buyer, -over, 'đấu giá rẻ');
    }
  }
  const pub = () => list.map((a) => ({ id: a.id, item: a.item, n: a.n, seller: a.seller, sn: (players.get(a.seller) || {}).name || '', by: a.by, bn: a.by ? (players.get(a.by) || {}).name || '' : '', amt: a.amt, min: minBid(a), until: a.until }));
  function worthOf(p) { let s = 0; for (const a of list) { if (a.seller === p.token) s += worth(a) / 2; if (a.by === p.token) s += a.amt; } return Math.floor(s); }

  async function load(st) {
    if (dirty) return; const d = await st.getMeta('daugia'); if (dirty || !d || !Array.isArray(d.list)) return;
    const int = (v) => (core.isNum(v) ? Math.max(0, Math.round(v)) : 0);
    seq = int(d.seq);
    list = d.list.filter((a) => a && players.has(a.seller) && V.item(a.item) && int(a.n)).map((a) => ({ id: int(a.id), seller: a.seller, item: a.item, n: int(a.n), start: int(a.start), by: players.has(a.by) ? a.by : null, amt: players.has(a.by) ? int(a.amt) : 0, until: int(a.until) }));
  }
  async function save(st) {
    if (!dirty) return; dirty = false;
    writing++; try { await st.setMeta('daugia', JSON.parse(JSON.stringify({ seq, list }))); } catch (e) { dirty = true; console.error('[!] Lỗi lưu phiên đấu giá:', e.message); } finally { writing--; }
  }
  return { settle, pub, worthOf, load, save, busy: () => writing > 0, get list() { return list; }, reset() { list = []; seq = 0; dirty = false; }, handlers: { v_consign: consign, v_abid: bid, v_acancel: cancel } };
};
