'use strict';
// NGHỀ Ở NHÀ VÀ CHỢ QUÊ (v7.2): bếp/xưởng tại nhà kèm mini-game, chuồng trại, quán trước nhà, đơn đặt hàng, điểm nhà đẹp.
// Số liệu nằm ở public/village-data.js. village.js gọi hàm này một lần và đưa vào những thứ dùng chung.
const S = require('../public/village-data.js');
const core = require('../lib/core');
const guard = require('../lib/guard');
const { checkAch } = require('../lib/progress');
const { players, toast, toastAll, inZone, pay, fmt, rnd } = core;
const V = S.V;

module.exports = (vil) => { // vil: { time, today, has, give, take, itemName, tell, lots, lotsOf, mark, atLot }
  const { time, today, give, take, has, itemName, tell, lots, lotsOf, mark, atLot } = vil;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // Tiền từ quán, đơn hàng, thưởng khéo tay: chung một mức mỗi ngày, vượt mức chỉ còn được một phần
  function earn(p, amt) {
    const d = today(p), used = d.extra || 0, full = Math.max(0, Math.min(amt, V.EXTRA_CAP - used));
    const paid = full + Math.round((amt - full) * V.EXTRA_OVER);
    d.extra = used + amt; p.money += paid; return paid;
  }
  // Mỗi người chỉ có một bếp, một quán, mỗi loại chuồng một cái; từng thứ đặt ở căn nào cũng được: p.cho[k] là căn đặt món k
  // (k: bep, lo, nghe, vit, heo, ca, ong, quan). Chưa đặt riêng hay căn đó đã bán thì theo căn chính p.nha, không có nữa thì căn to nhất.
  const KEYS = [...Object.keys(V.HOME_ST), ...Object.keys(V.PENS), 'quan'];
  const nameOf = (k) => (k === 'quan' ? '🍜 Quán' : V.STATIONS[k] || V.PENS[k].i + ' ' + V.PENS[k].n);
  const owns = (p, k) => (k === 'quan' ? !!p.quan : !!(p.home[k] || p.pens[k]));
  function baseOf(p, k) {
    const mine = lotsOf(p).filter((i) => lots()[i].lv); if (k && mine.includes(p.cho[k])) return p.cho[k]; if (mine.includes(p.nha)) return p.nha;
    return mine.length ? mine.reduce((b, i) => (lots()[i].lv > lots()[b].lv ? i : b)) : -1;
  }
  const places = (p) => Object.fromEntries(KEYS.filter((k) => owns(p, k)).map((k) => [k, baseOf(p, k)]));
  const standing = (p) => { const i = p.inside !== null && p.inside !== undefined ? p.inside : V.lotAt(p.x, p.y), l = lots()[i]; return l && l.owner === p.token && l.lv ? i : -1; };
  // Cấp căn nhà đặt món k nếu đang đứng ở đó (trong nhà hoặc trên đất), 0 là không ở đó
  function homeLv(p, k) { const i = standing(p); return i >= 0 && i === baseOf(p, k) ? lots()[i].lv : 0; }
  function needHome(p, k) { // k đã sắm thì phải đứng đúng căn đặt nó; chưa sắm thì căn nào của mình cũng được
    const i = standing(p); if (i < 0) { toast(p, 'Về nhà mình (đã xây) mới làm được'); return true; }
    if (!owns(p, k) || i === baseOf(p, k)) return false;
    toast(p, nameOf(k) + ' của bạn đặt ở nhà kia. Tới đó, hoặc mở tab 💼 Nghề bấm Dời về đây nhé'); return true;
  }
  const put = (p, k) => { const i = standing(p); if (!KEYS.some((x) => x !== k && owns(p, x))) p.nha = i; p.cho[k] = i; touch(p); }; // món đầu tiên sắm ở đâu thì đó là căn chính
  function moveBase(p, m) { // dời một món (m.k) hoặc dời hết về căn đang đứng, miễn phí, mẻ đang làm vẫn chạy
    const i = standing(p), k = m && m.k; if (i < 0 || !core.playing()) return;
    if (k !== undefined) { if (!KEYS.includes(k) || !owns(p, k) || baseOf(p, k) === i) return; p.cho[k] = i; touch(p); return toast(p, '🚚 Đã dời ' + nameOf(k) + ' về nhà này', 'win'); }
    if (baseOf(p) === i && Object.values(places(p)).every((x) => x === i)) return;
    p.nha = i; p.cho = {}; touch(p); toast(p, '🚚 Đã dời bếp, chuồng và quán về nhà này', 'win');
  }
  const touch = (p) => lotsOf(p).forEach(mark);

  /* ---------- bếp, xưởng tại nhà ---------- */
  function buyStation(p, m) {
    if (!own(V.HOME_ST, m.id) || !core.playing() || p.home[m.id] || needHome(p, m.id)) return;
    const price = V.HOME_ST[m.id]; if (!pay(p, price)) return toast(p, `💸 Cần ${fmt(price)}`);
    p.home[m.id] = 1; put(p, m.id); toast(p, `${V.STATIONS[m.id]} đã đặt ở nhà bạn!`, 'win');
  }
  function newGame(st) { // đề mini-game cho một mẻ làm ở nhà
    if (st === 'bep') return { k: 'lua', a: 15 + Math.floor(Math.random() * 60) };
    const len = st === 'lo' ? 4 : 5; return { k: st === 'lo' ? 'nho' : 'to', seq: Array.from({ length: len }, () => Math.floor(Math.random() * 4)) };
  }
  function cook(p, m) { // chơi mini-game: mỗi mẻ một lần, làm khéo thì lúc lấy ra có tiền thưởng
    const j = own(p.jobs, m.st) ? p.jobs[m.st] : null; if (!j || !j.g || guard.blocked(p)) return;
    const g = j.g; delete j.g;
    const ok = g.k === 'lua' ? Number.isFinite(m.ans) && m.ans >= g.a && m.ans <= g.a + V.FIRE_WIN : Array.isArray(m.ans) && m.ans.length === g.seq.length && g.seq.every((x, i) => m.ans[i] === x);
    if (ok) { j.q = 1; p.stats.skill++; checkAch(p); }
    toast(p, ok ? `👏 Khéo tay! Mẻ này được thưởng thêm ${V.SKILL_BONUS * 100}%` : 'Hơi lỡ tay, mẻ này không có thưởng', ok ? 'win' : 'lose');
    guard.busyWork(p);
  }

  /* ---------- chuồng trại sau nhà ---------- */
  const penOf = (p, m) => (own(V.PENS, m.id) && core.playing() && !needHome(p, m.id) ? V.PENS[m.id] : null);
  function penBuy(p, m) {
    const d = penOf(p, m); if (!d || p.pens[m.id]) return;
    if (!pay(p, d.price)) return toast(p, `💸 ${d.n} giá ${fmt(d.price)}`);
    p.pens[m.id] = { at: 0 }; put(p, m.id); toast(p, `${d.i} Đã dựng ${d.n.toLowerCase()}!`, 'win');
  }
  function penFeed(p, m) {
    const d = penOf(p, m), x = d && p.pens[m.id]; if (!x || x.at) return;
    const need = Object.entries(d.feed);
    for (const [k, q] of need) if (!has(p, k, q)) return toast(p, `Thiếu ${itemName(k)} (cần ${q})`);
    for (const [k, q] of need) take(p, k, q);
    x.at = time() + d.ms; toast(p, `${d.i} ${d.n}: chăm xong rồi, chờ tới giờ thu nhé`);
  }
  function penTake(p, m) {
    const d = penOf(p, m), x = d && p.pens[m.id]; if (!x || !x.at) return;
    if (time() < x.at) return toast(p, 'Chưa tới giờ thu');
    if (guard.blocked(p)) return; // thu hoài như máy thì Bà Tám hỏi thăm
    x.at = 0; const got = Object.entries(d.out); for (const [k, q] of got) give(p, k, q);
    toast(p, `🧺 Thu được ${got.map(([k, q]) => itemName(k, q)).join(', ')}`, 'win'); p.stats.pens++; checkAch(p); guard.busyWork(p);
  }

  function penAll(p) { // thu mọi chuồng ở căn này đã tới giờ, rồi cho ăn những chuồng đủ đồ ăn
    for (const id of Object.keys(p.pens || {})) {
      const x = p.pens[id], d = V.PENS[id]; if (!d || !homeLv(p, id)) continue;
      if (x.at && time() >= x.at) penTake(p, { id });
      if (!x.at && Object.entries(d.feed).every(([k, q]) => has(p, k, q))) penFeed(p, { id });
    }
  }

  /* ---------- quán trước nhà ---------- */
  const stockOf = (q) => Object.values(q.goods).reduce((a, b) => a + b, 0);
  function quanOpen(p) {
    if (!core.playing() || p.quan || needHome(p, 'quan')) return;
    if (!pay(p, V.QUAN.price)) return toast(p, `💸 Mở quán cần ${fmt(V.QUAN.price)}`);
    p.quan = { goods: {}, staff: 0 }; put(p, 'quan'); checkAch(p); toastAll(`🍜 ${p.name} vừa mở quán trước nhà!`);
  }
  function quanPut(p, m) {
    const q = p.quan; if (!q || !V.QUAN.sells.includes(m.id) || !Number.isInteger(m.n) || m.n <= 0 || needHome(p, 'quan')) return;
    const n = Math.min(m.n, V.QUAN.cap - stockOf(q)); if (n <= 0) return toast(p, `Quán chỉ để được ${V.QUAN.cap} món`);
    if (!take(p, m.id, n)) return toast(p, 'Không đủ hàng');
    q.goods[m.id] = (q.goods[m.id] || 0) + n; touch(p); toast(p, `🍜 Bày ${itemName(m.id, n)} ra quán`);
  }
  function quanTake(p, m) {
    const q = p.quan; if (!q || !own(q.goods, m.id)) return;
    give(p, m.id, q.goods[m.id]); delete q.goods[m.id]; touch(p);
  }
  function quanStaff(p) {
    const q = p.quan; if (!q || !core.playing()) return;
    if (q.staff > time()) return toast(p, 'Phụ quán đang làm rồi');
    if (!pay(p, V.QUAN.wage)) return toast(p, `💸 Thuê phụ quán cần ${fmt(V.QUAN.wage)}`);
    q.staff = time() + V.QUAN.wageMs; toast(p, '🧑‍🍳 Đã thuê phụ quán 1 giờ, bạn đi đâu quán vẫn bán', 'win');
  }
  const dishPrice = (id) => Math.round(V.item(id).v * V.QUAN.markup);
  function quanBuy(p, m) { // bạn bè ghé mua mang về
    const q = players.get(m.who);
    if (!q || q === p || !q.quan || !own(q.quan.goods, m.id) || !core.playing()) return;
    const l = lots()[p.inside !== null && p.inside !== undefined ? p.inside : V.lotAt(p.x, p.y)]; if (!l || l !== lots()[baseOf(q, 'quan')]) return toast(p, 'Tới tận quán mới mua được');
    const price = dishPrice(m.id), over = price - V.item(m.id).v;
    if (!guard.canGive(p, over, q)) return;
    if (!pay(p, price)) return toast(p, '💸 Không đủ tiền');
    guard.gave(p, q, over, 'mua ở quán');
    if (!--q.quan.goods[m.id]) delete q.quan.goods[m.id];
    give(p, m.id); q.money += price; q.stats.sales++; touch(q);
    toast(p, `🍜 Mua ${itemName(m.id)}: -${fmt(price)}`, 'win'); tell(q, `🍜 ${p.name} ghé quán mua ${itemName(m.id)}: +${fmt(price)}`, 'win');
  }
  function serve(t) { // khách máy: chủ đứng ở nhà thì đông và có tiền boa, vắng thì phải có phụ quán
    for (const p of players.values()) {
      const q = p.quan; if (!q) continue;
      const here = !!p.ws && !!homeLv(p, 'quan'), ids = core.houseOf(p) ? Object.keys(q.goods) : []; // bán nhà rồi thì quán đóng
      if (!ids.length || (!here && q.staff <= time())) { p.quanNext = 0; continue; }
      const wait = () => t + rnd(...(here ? V.QUAN.here : V.QUAN.away)) * 1000;
      if (!p.quanNext) { p.quanNext = wait(); continue; }
      if (t < p.quanNext) continue;
      p.quanNext = wait();
      const id = core.pick(ids), price = dishPrice(id) + (here ? Math.round(dishPrice(id) * V.QUAN.tip) : 0);
      if (!--q.goods[id]) delete q.goods[id];
      const paid = earn(p, price); p.stats.sales++; touch(p);
      if (here) toast(p, `🍜 Khách ăn ${itemName(id)}: +${fmt(paid)}`, 'win');
      else { const a = q.away || { n: 0, got: 0 }; q.away = { n: a.n + 1, got: a.got + paid }; }
      if (p.ws && !here && q.away) { q.away = null; toast(p, `🍜 Phụ quán bán ${itemName(id)}: +${fmt(paid)}`, 'win'); } // đang chơi thì báo luôn
    }
  }

  /* ---------- đơn đặt hàng: cả chợ cùng thấy, ai giao trước được trước ---------- */
  let orders = [], seq = 0;
  function refill() {
    const t = time(); orders = orders.filter((o) => o.until > t);
    while (orders.length < V.ORDER.count) {
      const item = core.pick(V.ORDER.pool), v = V.item(item).v, n = v >= 100000 ? 3 + Math.floor(Math.random() * 3) : 4 + Math.floor(Math.random() * 5);
      orders.push({ id: ++seq, item, n, pay: Math.floor(v * n * V.ORDER.markup / 1000) * 1000, who: core.pick(['Bà Tám', 'Chú Sáu', 'Dì Ba', 'Cậu Út', 'Cô Hai', 'Thím Tư']), until: t + V.ORDER.ms });
    }
  }
  function deliver(p, m) {
    if (!core.playing()) return; refill();
    const k = orders.findIndex((o) => o.id === m.oid); if (k < 0) return toast(p, 'Đơn này có người giao mất rồi');
    if (!inZone(p, 'choque')) return toast(p, 'Ra Chợ quê mới giao đơn được');
    const d = today(p); d.dl = (d.dl || []).filter((x) => time() - x < 3600e3); // ghi theo người, máy chủ khởi động lại vẫn nhớ
    if (d.dl.length >= V.ORDER.perHour) return toast(p, `Mỗi giờ giao tối đa ${V.ORDER.perHour} đơn, nhường bà con với`);
    if (guard.blocked(p)) return;
    const o = orders[k]; if (!take(p, o.item, o.n)) return toast(p, `Cần đủ ${itemName(o.item, o.n)}`);
    orders.splice(k, 1); d.dl.push(time()); const paid = earn(p, o.pay); refill();
    toast(p, `📋 Giao đơn cho ${o.who}: +${fmt(paid)}`, 'win'); p.stats.orders++; checkAch(p); guard.busyWork(p);
  }

  /* ---------- mâm cỗ làng: mỗi ngày một món, cả chợ cùng góp; đủ số thì ai góp từ V.FEAST.need món được lì xì ---------- */
  let feast = { day: '', got: 0, by: {}, done: false }, dirtyFeast = false;
  function feastNow() {
    const day = S.vnDay(time()); if (feast.day !== day) { feast = { day, got: 0, by: {}, done: false }; dirtyFeast = true; }
    const F = V.FEAST, k = Math.floor(Date.parse(day) / 864e5);
    if (!feast.goal) { // chốt một lần trong ngày, chợ vắng thì mâm nhỏ cho đủ sức góp
      const n = [...players.values()].filter((p) => p.ws || time() - (p.lastSeen || 0) < 864e5).length;
      feast.goal = Math.max(Math.min(F.goal, Math.max(F.min, n * F.perHead)), feast.got + 1); dirtyFeast = true;
    }
    return F.pool[(Number.isFinite(k) ? k : 0) % F.pool.length];
  }
  const feastPub = (p) => { const item = feastNow(); return { item, goal: feast.goal, got: feast.got, done: feast.done, mine: feast.by[p.token] || 0, n: Object.keys(feast.by).length }; };
  function feastGive(p, m) {
    if (!core.playing()) return; const F = V.FEAST, item = feastNow();
    if (!inZone(p, 'choque')) return toast(p, 'Ra Chợ quê mới góp mâm cỗ được');
    if (feast.done) return toast(p, 'Mâm cỗ hôm nay đủ rồi, mai góp tiếp nhé');
    const mine = feast.by[p.token] || 0, n = Math.min(Number.isInteger(m.n) && m.n > 0 ? m.n : 0, F.mine - mine, feast.goal - feast.got);
    if (mine >= F.mine) return toast(p, `Mỗi người góp tối đa ${F.mine} món một ngày, nhường bà con với`);
    if (!n) return;
    if (guard.blocked(p)) return;
    if (!take(p, item, n)) return toast(p, `Cần đủ ${itemName(item, n)}`);
    feast.by[p.token] = mine + n; feast.got += n; dirtyFeast = true;
    const paid = earn(p, Math.round(V.item(item).v * F.markup) * n); p.stats.feast += n; checkAch(p); guard.busyWork(p);
    toast(p, `🎋 Góp ${itemName(item, n)} vào mâm cỗ: +${fmt(paid)}`, 'win');
    if (feast.got < feast.goal) return;
    feast.done = true;
    for (const [tk, c] of Object.entries(feast.by)) { const q = players.get(tk); if (!q || c < F.need || guard.young(q)) continue; q.money += F.bonus; tell(q, `🎋 Mâm cỗ làng đã đủ! Lì xì cho người góp: +${fmt(F.bonus)}`, 'big'); }
    toastAll(`🎋 Mâm cỗ làng hôm nay đã đủ ${itemName(item, feast.goal)}. Cảm ơn bà con!`, 'big');
  }

  /* ---------- nhà đẹp: điểm chủ yếu theo đồ bày và kiểu nhà, tim cộng ít ---------- */
  let week = '', dirtyWeek = false, writing = 0;
  function score(i) {
    const l = lots()[i]; if (!l.owner || !l.lv) return 0;
    const P = V.SCORE, styles = Object.keys(V.STYLE).filter((k) => l[k]).length;
    return l.lv * P.level + new Set(l.decor.map((d) => d.id)).size * P.kind + l.decor.length * P.item + styles * P.style + V.duBo(l.decor).length * P.bo + Math.min(l.hearts.length, P.heartMax) * P.heart;
  }
  function heart(p, m) {
    const i = m.lot, l = Number.isInteger(i) ? lots()[i] : null; if (!l || !l.owner || !l.lv || l.owner === p.token || !core.playing()) return;
    if (p.inside !== i && !atLot(p, i)) return toast(p, 'Ghé tận nhà mới thả tim được');
    if (!p.username || guard.young(p)) return toast(p, '🌱 Tài khoản mới chơi quen chợ một ngày rồi mới thả tim được');
    if (l.hearts.includes(p.token)) return toast(p, 'Tuần này bạn thả tim nhà này rồi');
    const d = today(p); if ((d.hearts || 0) >= V.SCORE.perDay) return toast(p, `Hôm nay thả đủ ${V.SCORE.perDay} tim rồi`);
    d.hearts = (d.hearts || 0) + 1; l.hearts.push(p.token); mark(i);
    toast(p, '❤️ Đã thả tim', 'win'); tell(players.get(l.owner), `❤️ ${p.name} thả tim nhà bạn`, 'win');
  }
  function weekly() { // sang tuần mới: 3 nhà điểm cao nhất nhận thưởng, tim đếm lại
    const wk = S.vnWeek(time()); if (!week || week === wk) return;
    week = wk; dirtyWeek = true;
    const top = V.LOTS.map((_, i) => ({ i, s: score(i), o: lots()[i].owner })).filter((x) => x.s >= V.SCORE.min && players.get(x.o) && !guard.young(players.get(x.o))).sort((a, b) => b.s - a.s);
    const best = top.filter((x, k) => top.findIndex((y) => y.o === x.o) === k).slice(0, V.SCORE.prize.length); // mỗi người một giải
    best.forEach((x, k) => { const p = players.get(x.o); if (!p) return; p.money += V.SCORE.prize[k]; tell(p, `🏅 Nhà bạn đẹp thứ ${k + 1} tuần này: +${fmt(V.SCORE.prize[k])}`, 'big'); });
    if (best.length) toastAll(`🏅 Nhà đẹp tuần này: ${best.map((x, k) => `${k + 1}. ${players.get(x.o).name} (${x.s} điểm)`).join(' · ')}`, 'big');
    lots().forEach((l, i) => { if (l.hearts.length) { l.hearts = []; mark(i); } });
  }

  return {
    earn, homeLv, baseOf, places, KEYS, score, newGame, serve, weekly, refill,
    get orders() { return orders; },
    get week() { return week; },
    set week(w) { week = w; },
    async load(st) { const d = await st.getMeta('home:week'); const f = await st.getMeta('home:feast'); if (!dirtyFeast && f && typeof f.day === 'string') feast = { day: f.day, got: Math.max(0, f.got | 0), goal: Math.max(0, f.goal | 0), by: Object.fromEntries(Object.entries(f.by || {}).filter(([k]) => players.has(k)).map(([k, n]) => [k, Math.max(0, n | 0)])), done: !!f.done }; week = d && typeof d.wk === 'string' ? d.wk : S.vnWeek(time()); dirtyWeek = !d; },
    async save(st) {
      if (dirtyFeast) { dirtyFeast = false; writing++; st.setMeta('home:feast', JSON.parse(JSON.stringify(feast))).catch((e) => { dirtyFeast = true; console.error('[!] Lỗi lưu mâm cỗ:', e.message); }).finally(() => { writing--; }); }
      if (!dirtyWeek) return; dirtyWeek = false; writing++; try { await st.setMeta('home:week', { wk: week }); } catch (e) { dirtyWeek = true; console.error('[!] Lỗi lưu tuần nhà đẹp:', e.message); } finally { writing--; } },
    busy: () => writing > 0,
    reset() { orders = []; week = ''; dirtyWeek = false; feast = { day: '', got: 0, by: {}, done: false }; dirtyFeast = false; },
    feast: feastPub,
    handlers: {
      v_nha: moveBase, v_station: buyStation, v_cook: cook, v_penbuy: penBuy, v_penfeed: penFeed, v_pentake: penTake, v_penall: penAll,
      v_quan: quanOpen, v_quanput: quanPut, v_quantake: quanTake, v_staff: quanStaff, v_quanbuy: quanBuy, v_order: deliver, v_heart: heart, v_feast: feastGive,
    },
  };
};
