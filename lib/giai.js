'use strict';
// GIẢI PHÚ ÔNG CHỢ TẾT: hết tối mùng 5 máy chủ tự chốt ba người có tài sản nhiều nhất, lưu làm bằng chứng để chủ chợ trao thưởng.
// Đã chốt thì không bao giờ ghi đè, nên tắt máy chủ lúc nào sau đó cũng được.
const crypto = require('crypto');
const core = require('./core');
const admin = require('./admin');
const { S, players, toastAll, fmt } = core;

const C = S.GIAI, AT = Date.parse(C.at);
let done = null, busy = false, retryAt = 0, shot = null;

const standings = (n = 10) => [...players.values()].filter((p) => p.username && !admin.isAdmin(p))
  .map((p) => ({ p, nw: core.netWorth(p) + (core.pendingFor ? core.pendingFor(p.token) : 0) })).sort((a, b) => b.nw - a.nw).slice(0, n)
  .map(({ p, nw }, i) => ({ rank: i + 1, username: p.username, name: p.name, nw, money: p.money, born: p.born || 0, games: (p.stats && p.stats.games) || 0 }));
const stamp = (d) => crypto.createHash('sha256').update(JSON.stringify({ at: d.at, taken: d.taken, top: d.top.map(({ so, ...x }) => x) })).digest('hex');

async function load(store) { done = shot = null; busy = false; const d = await store.getMeta(C.id); if (d && d.top) done = d; }
function tick(t) {
  if (done || busy || t < AT || t < retryAt) return;
  busy = true;
  // chụp đúng một lần lúc hết giờ: kho trục trặc phải ghi lại thì vẫn là bảng lúc đó
  const d = shot || (shot = { at: C.at, taken: new Date(t).toISOString(), top: standings() });
  d.hash = d.hash || stamp(d);
  const st = core.store;
  // sổ chuyển tiền của ba người đầu lưu kèm, để soát chuyện tài khoản phụ dồn tiền
  Promise.all(d.top.slice(0, C.prizes.length).map(async (x) => {
    const p = [...players.values()].find((q) => q.username === x.username);
    x.so = (await st.listLogs(p.id, 30)).map((l) => ({ at: l.at, kind: l.kind, from: l.fromName, to: l.toName, amt: l.amt }));
  })).then(() => st.setMeta(C.id, d)).then(() => {
    done = d;
    toastAll(`🏁 Đã chốt ${C.name}! ` + d.top.slice(0, C.prizes.length).map((x, i) => `${C.ranks[i]}: ${x.name} (${fmt(x.nw)})`).join(' · '), 'big');
  }).catch((e) => { retryAt = t + 10000; console.error('[!] Lỗi chốt giải:', e.message); }).finally(() => { busy = false; });
}

module.exports = { AT, standings, stamp, load, tick, get result() { return done; } };
