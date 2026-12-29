'use strict';
// BỜ NAM (v7.55): kho báu mỗi ngày, ghe thu mua ở chợ nổi. Số liệu ở V.KHO, V.GHE; bản đồ ở public/village-data.js.
const S = require('../public/village-data.js');
const core = require('../lib/core');
const P = require('../lib/progress');
const { toast, toastAll, inZone, fmt, playing } = core;
const V = S.V, T = S.TILE;

module.exports = ({ today, has, give, take, itemName, earn, pay }) => {
  // chỗ chôn kho báu hôm nay của một người: ô đi được ở bờ Nam, mỗi người một chỗ
  function hide() {
    for (let k = 0; k < 400; k++) {
      const x = V.X0 + 3 + Math.floor(Math.random() * (V.X1 - V.X0 - 6)), y = V.NAM_Y + 2 + Math.floor(Math.random() * 42); // bãi biển để dành nhặt vỏ sò
      if ('.s'.includes(S.tile(x, y)) && !S.solidAt((x + .5) * T, (y + .5) * T) && V.reach(x, y) && V.DANH.every((d) => Math.hypot(d.x - x, d.y - y) > 5)) return [x, y];
    }
    return [20, V.NAM_Y + 2];
  }
  const spot = (p) => { const d = today(p); if (!d.kho) d.kho = hide(); return d.kho; };
  const dist = (p) => { const [x, y] = spot(p); return Math.hypot(p.x / T - x - .5, p.y / T - y - .5); };
  const heat = (d) => { const i = V.KHO.heat.findIndex((h) => d <= h); return i < 0 ? 0 : V.KHO.heat.length - i; }; // 0 lạnh ngắt … càng gần càng cao
  const onNam = (p) => p.inside === null && p.y / T >= V.NAM_Y && p.y / T < V.Y1;

  function dig(p) {
    if (!playing() || !onNam(p)) return;
    const d = today(p), t = core.now(); if (d.khoXong) return toast(p, 'Hôm nay bạn đào được kho báu rồi, mai có chỗ mới');
    if (t - (p.lastDig || 0) < V.KHO.cd) return; p.lastDig = t;
    const far = dist(p), h = heat(far);
    if (far > V.KHO.near) return toast(p, `⛏️ Toàn đất với cát... ${V.KHO.word[h]}`);
    d.khoXong = 1; d.kho = null;
    const amt = Math.round(core.rnd(...V.KHO.pay) / 1000) * 1000, paid = earn(p, amt), pearl = Math.random() < V.KHO.pearl;
    if (pearl) give(p, 'ngoc_trai');
    p.stats.kho = (p.stats.kho || 0) + 1;
    toast(p, `🗝️ Đào trúng rương! +${fmt(paid)}${pearl ? ` và ${itemName('ngoc_trai')}` : ''}`, 'win'); toastAll(`🗺️ ${p.name} vừa đào được kho báu ở bờ Nam!`);
    P.track(p, 'nam'); P.checkAch(p);
  }
  // ghe thu mua ở chợ nổi: mỗi ngày vài món, giá cao hơn thương lái, mỗi người bán có hạn
  function sell(p, m) {
    if (!playing()) return; if (!inZone(p, 'chonoi')) return toast(p, 'Tới cầu tàu chợ nổi mới bán được');
    if (typeof m.id !== 'string' || !Number.isInteger(m.n) || m.n < 1 || !V.gheHang(S.vnDay(core.time())).includes(m.id)) return;
    const d = today(p), g = d.ghe || (d.ghe = {}), n = Math.min(m.n, V.GHE.cap - (g[m.id] || 0));
    if (n <= 0) return toast(p, `Ghe chỉ mua của mỗi người ${V.GHE.cap} cái mỗi món một ngày`);
    if (!has(p, m.id, n) || !take(p, m.id, n)) return toast(p, 'Không đủ hàng');
    g[m.id] = (g[m.id] || 0) + n; const paid = earn(p, V.ghePrice(m.id) * n);
    toast(p, `🛶 Bán ${itemName(m.id, n)} cho ghe: +${fmt(paid)}`, 'win'); P.track(p, 'ghe');
  }
  // vòng quay: mua vé rồi ngồi một vòng ngắm chợ (phần hình ở World3D); đi khỏi chỗ là xuống
  function ride(p) {
    if (!playing() || !inZone(p, 'duquay')) return; const t = core.now();
    if (p.quay && t < p.quay) return void (p.quay = 0);
    if (!pay(p, V.QUAY.price)) return toast(p, `💸 Vé vòng quay ${fmt(V.QUAY.price)}`);
    p.quay = t + V.QUAY.ms;
  }
  return {
    handlers: { v_dao: dig, v_ghe: sell, v_quay: ride },
    me(p) { const d = today(p), t = core.now(); if (p.quay && (t >= p.quay || !inZone(p, 'duquay'))) p.quay = 0; return { quay: p.quay ? Math.ceil((p.quay - t) / 1000) * 1000 : 0, kho: d.khoXong ? -1 : onNam(p) ? heat(dist(p)) : null, ghe: d.ghe || {} }; },
    // dọn dữ liệu trong ngày lúc nạp lại
    load(v) { const o = {}; if (v.khoXong) o.khoXong = 1; if (Array.isArray(v.kho) && v.kho.length === 2 && V.reach(v.kho[0], v.kho[1])) o.kho = [v.kho[0], v.kho[1]]; if (v.ghe && typeof v.ghe === 'object') o.ghe = Object.fromEntries(Object.entries(v.ghe).filter(([k, n]) => V.GHE.pool.includes(k) && Number.isInteger(n) && n > 0)); return o; },
    hide, spot,
  };
};
