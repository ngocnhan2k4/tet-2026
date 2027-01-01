'use strict';
// VUI HỘI: thả đèn trời, bắn pháo hoa, kỷ lục câu cá, xem hồ sơ người chơi. Chỗ tiêu tiền cho vui, không thứ nào sinh ra tiền.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, online, now, send, toast, toastAll, pay, fmt, cleanText, playing } = core;
const V = S.V;

const muted = (p) => (p.mute > now() ? (toast(p, '🔇 Bạn đang bị khoá chat nên chưa viết được', 'lose'), true) : false);
const outside = (p) => (p.inside === null || p.inside === undefined ? true : (toast(p, 'Ra ngoài trời đã nhé, trong nhà vướng mái'), false));
const fxAll = (o) => { const msg = JSON.stringify({ t: 'fx', ...o }); for (const q of online()) send(q, msg); };
function lantern(p, m) { // thả đèn trời kèm một điều ước, cả chợ cùng thấy
  if (!playing() || !outside(p) || muted(p)) return; const H = S.HOI, s = cleanText(m.text, H.WISH);
  if (s.length < 2) return toast(p, 'Viết điều ước trước đã nhé');
  const wait = H.DEN_CD - (now() - (p.lastDen || 0)); if (wait > 0) return toast(p, `Chờ ${Math.ceil(wait / 1000)} giây nữa thả tiếp nhé`);
  if (!pay(p, H.DEN)) return toast(p, `💸 Đèn trời giá ${fmt(H.DEN)}`);
  p.lastDen = now(); fxAll({ k: 'den', from: p.id, x: Math.round(p.x), y: Math.round(p.y), s });
  toastAll(`🏮 ${p.name} thả đèn trời: "${s}"`); P.track(p, 'den');
}
function fireworks(p) {
  if (!playing() || !outside(p)) return; const H = S.HOI, wait = H.PHAO_CD - (now() - (p.lastPhao || 0));
  if (wait > 0) return toast(p, `Pháo còn nóng, chờ ${Math.ceil(wait / 1000)} giây nữa`);
  if (!pay(p, H.PHAO)) return toast(p, `💸 Dàn pháo hoa giá ${fmt(H.PHAO)}`);
  p.lastPhao = now(); fxAll({ k: 'phaohoa', from: p.id, x: Math.round(p.x), y: Math.round(p.y) }); toastAll(`🎆 ${p.name} bắn pháo hoa!`);
}
const slow = (p, k, ms) => { if (now() - (p[k] || 0) < ms) return true; p[k] = now(); return false; };
function records() { // con to nhất của từng loài, tính trên mọi người chơi
  const o = {}; for (const id of Object.keys(V.FISH_G)) for (const p of players.values()) { const g = p.username ? p.stats['w_' + id] : 0; if (g && (!o[id] || g > o[id].g)) o[id] = { n: p.name, g }; }
  return o;
}
function split(p) { // tài sản của mình gồm những gì (chỉ gửi cho chính người đó)
  const half = (f) => p.owned.reduce((s, id) => s + (S.ITEMS[id] && f(S.ITEMS[id]) ? Math.floor(S.ITEMS[id].price / 2) : 0), 0);
  const o = { cash: p.money, xe: half((i) => i.slot === 'xe'), gear: half((i) => i.slot !== 'xe') }; o.vil = core.netWorth(p) - o.cash - o.xe - o.gear; return o;
}
function profile(p, m) { // chỉ những gì ai trong chợ cũng thấy được: tên hiển thị, đồ mặc, tài sản, thành tựu, nhà, kỷ lục cá
  const q = players.get(m.id); if (!q || !q.username || slow(p, 'lastProf', 300)) return;
  const lots = require('./village').lots, own = lots.map((l, i) => [l, i]).filter(([l]) => l.owner === q.token).map(([l, i]) => ({ i, lv: l.lv, up: l.up, nm: l.name, hb: l.hearts.length }));
  const fish = {}; for (const id of Object.keys(V.FISH_G)) if (q.stats['w_' + id]) fish[id] = q.stats['w_' + id];
  const F = S.BANCA.FISH, bac = [0, 0, 0]; let to = null; if (q.cs) q.cs.n.forEach((n, k) => { const b = S.huyBac(k, n); if (b) bac[b - 1]++; if (q.cs.m[k] && (!to || q.cs.m[k] > to[1])) to = [k, q.cs.m[k]]; });
  const ca = S.dexCount(q.stats) ? { cap: q.stats.caCap || 0, dex: S.dexCount(q.stats), n: F.length, bac, to, thi: q.stats.caThi || 0, rong: q.stats.caRong || 0 } : null, thu = (q.thu || []).map((n, k) => (n ? k : -1)).filter((k) => k >= 0);
  send(p, { t: 'hoi', k: 'prof', d: { ca, thu, id: q.id, name: q.name, title: q.title, on: !!q.ws, nw: core.netWorth(q), look: q.look, equip: q.equip, ach: q.ach, own, fish, games: q.stats.games, nfish: q.stats.fish, crops: q.stats.crops, oaq: q.stats.oaqWins, dau: V.DANH.filter((x) => q.trip && q.trip[x.id]).map((x) => x.id), seen: q.ws ? 0 : q.lastSeen || 0, split: q === p ? split(p) : undefined, hc: q.hc ? q.hc.ca.length : 0, bb: require('./banbe').status(p, q), bt: require('./bangtin').soBai(q.id) } });
}
module.exports = {
  lantern, fireworks, records, profile,
  open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me() { return {}; },
  handlers: { hoi_den: lantern, hoi_phao: fireworks, prof: profile, kyluc(p) { if (!slow(p, 'lastKl', 700)) send(p, { t: 'hoi', k: 'kyluc', d: records() }); } },
};
