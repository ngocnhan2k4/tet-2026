'use strict';
/* THUÊ NGƯỜI LÀM: chủ vắng (thoát ra hoặc đứng yên quá 5 phút) thì người làm tự hái và gieo lại vườn nhà.
   Người làm tự bỏ tiền giống, lấy công bằng nửa phần lời tính theo nông sản, nên chủ không trả tiền mặt và không bao giờ lỗ.
   p.tho = { lot, c, on, since, day, used, kho }: on = đã làm tới lúc nào (0 là chủ đang ở nhà), kho = phần của chủ, có số lẻ. */
const S = require('../public/village-data.js');
const core = require('../lib/core');
const { players, toast } = core;
const V = S.V, H = V.HAND, DAY = 86400000, VN = 7 * 3600000;

module.exports = ({ time, lots, mark, atLot, give, itemName, rented }) => {
  const working = (h) => !!h && !!h.c && h.lot >= 0;
  const away = (p) => !p.ws || core.now() - p.lastAct > S.PIG_IDLE;
  const add = (p, c, n) => { if (p && p.tho) p.tho.kho[c] = Math.round(((p.tho.kho[c] || 0) + n) * 1000) / 1000; };
  const shareOf = (c) => V.CROPS[c].y * V.handShare(c);
  // cây người làm gieo (hộ chủ) mà bị hái hay dọn: phần của chủ vào kho, phần công người làm giữ
  function settle(x) { add(players.get(x.by), x.c, shareOf(x.c)); }

  function tend(p, l, h, from, end) { // làm từ from tới end; đuổi kịp được cả lúc máy chủ ngủ
    for (let k = 0; k < V.plots(h.lot); k++) {
      let x = l.plots[k], at = x ? Math.max(from, V.readyAt(x)) : from;
      while (at < end) {
        if (x) { if (x.h) settle(x); else add(p, x.c, V.CROPS[x.c].y); } // cây chủ tự trồng thì chủ được trọn
        x = l.plots[k] = { c: h.c, at, w: 0, by: p.token, h: 1 }; at = V.readyAt(x);
      }
      if (!x) l.plots[k] = null;
    }
    mark(h.lot);
  }
  const roll = (h, t) => { const d = S.vnDay(t); if (h.day !== d) { h.day = d; h.used = 0; } };
  function work(p) {
    const h = p.tho; if (!working(h)) return;
    const t = time(), gone = away(p), l = lots()[h.lot];
    if (!gone && !h.on) return;
    if (l.owner !== p.token || rented(l)) { h.on = 0; return; }
    if (!h.on) { h.on = h.since = t; return; }
    const stop = Math.min(t, h.since + H.gone);
    if (gone) { // chưa có việc gì thì khỏi đụng vào, đỡ ghi DB mỗi giây
      if (h.on >= stop || (h.day === S.vnDay(t) && h.used >= H.ms)) return;
      let due = false; for (let k = 0; k < V.plots(h.lot); k++) if (!l.plots[k] || V.readyAt(l.plots[k]) < stop) due = true;
      if (!due) return;
    }
    while (h.on < stop) {
      roll(h, h.on);
      const mid = Math.min(stop, (Math.floor((h.on + VN) / DAY) + 1) * DAY - VN), end = Math.min(mid, h.on + Math.max(0, H.ms - h.used));
      if (end > h.on) { tend(p, l, h, h.on, end); h.used += end - h.on; }
      h.on = mid; // hết giờ công thì nghỉ tới nửa đêm
    }
    if (!gone) h.on = 0;
  }

  function hire(p, m) {
    const i = Number.isInteger(m.lot) && lots()[m.lot] ? m.lot : -1; if (i < 0 || !core.playing() || !atLot(p, i)) return;
    if (V.LOTS[i].field || lots()[i].owner !== p.token) return toast(p, 'Người làm chỉ chăm vườn nhà bạn');
    if (rented(lots()[i])) return toast(p, 'Vườn đang có người khác thuê');
    if (!V.FIELD.crops.includes(m.c)) return;
    const h = p.tho; if (h && h.c === m.c && h.lot === i) return;
    p.tho = { on: 0, since: 0, day: '', used: 0, kho: {}, ...(h || {}), lot: i, c: m.c };
    toast(p, `🧑‍🌾 Người làm sẽ trồng ${V.item(m.c).n.toLowerCase()} mỗi khi bạn vắng`, 'win');
  }
  function fire(p) { const h = p.tho; if (!working(h)) return; h.c = null; h.on = 0; toast(p, '🧑‍🌾 Đã cho người làm nghỉ. Đồ trong kho vẫn còn'); }
  const ready = (p) => (p.tho ? Object.entries(p.tho.kho).map(([c, n]) => [c, Math.floor(n + 1e-6)]).filter(([, n]) => n > 0) : []);
  function takeAll(p) {
    const got = ready(p); let sum = 0;
    for (const [c, n] of got) { give(p, c, n); sum += n; p.tho.kho[c] = Math.round(Math.max(0, p.tho.kho[c] - n) * 1000) / 1000; if (!p.tho.kho[c]) delete p.tho.kho[c]; }
    p.stats.crops += sum; return got;
  }
  function claim(p, m) {
    const i = m.lot; if (!Number.isInteger(i) || !lots()[i] || lots()[i].owner !== p.token || !atLot(p, i)) return;
    const got = takeAll(p); if (!got.length) return toast(p, 'Kho chưa có gì');
    toast(p, `🧺 Lấy từ kho: ${got.map(([c, n]) => itemName(c, n)).join(', ')}`, 'win');
  }
  function lose(p, i) { if (p && p.tho && p.tho.lot === i) { takeAll(p); p.tho.lot = -1; p.tho.c = null; p.tho.on = 0; } } // mất đất: đồ trong kho về túi
  function back(p) { // chủ vừa vào lại chợ
    if (!p.tho) return; work(p);
    const got = ready(p); if (got.length) toast(p, `🧑‍🌾 Trong kho người làm có ${got.map(([c, n]) => itemName(c, n)).join(', ')}, ra vườn lấy nhé!`, 'win');
  }
  function clean(v) {
    if (!v || typeof v !== 'object') return null;
    const n = (x) => (core.isNum(x) ? Math.max(0, x) : 0), kho = {};
    for (const c of Object.keys(V.CROPS)) if (v.kho && n(v.kho[c])) kho[c] = Math.min(9999, n(v.kho[c]));
    const lot = Number.isInteger(v.lot) && V.LOTS[v.lot] && !V.LOTS[v.lot].field ? v.lot : -1;
    return { lot, c: lot >= 0 && V.FIELD.crops.includes(v.c) ? v.c : null, on: n(v.on), since: n(v.since), day: typeof v.day === 'string' ? v.day : '', used: n(v.used), kho };
  }
  const worth = (p) => ready(p).reduce((a, [c, n]) => a + V.item(c).v * n, 0);
  return { work, settle, lose, back, clean, worth, handlers: { v_tho: hire, v_thonghi: fire, v_tholay: claim } };
};
