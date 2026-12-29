'use strict';
// BẠN BÈ: xin kết bạn (người kia vắng cũng được, lúc vào chợ sẽ thấy), xem bạn đang ở đâu, tới chỗ bạn, rủ bạn tới chỗ mình.
// Hai bên phải cùng đồng ý; không có tiền bạc gì ở đây. p.bb = { f: mã bạn bè, x: mã người đang xin kết bạn với mình }
const core = require('../lib/core');
const P = require('../lib/progress');
const village = require('./village');
const { S, players, now, send, toast, playing, zoneOf } = core;
const V = S.V, MAX = 60, WAIT_MAX = 30, RU_CD = 20000;

const who = (id) => (typeof id === 'string' && players.get(id)) || null;
const isFriend = (p, q) => p.bb.f.includes(q.id) && q.bb.f.includes(p.id);
const status = (p, q) => (p === q || !q.username ? '' : isFriend(p, q) ? 'ban' : q.bb.x.includes(p.id) ? 'cho' : p.bb.x.includes(q.id) ? 'xin' : 'la'); // để hồ sơ hiện đúng nút
const without = (a, id) => a.filter((x) => x !== id);
const clean = (d) => { const list = (a, n) => (Array.isArray(a) ? [...new Set(a.filter((x) => typeof x === 'string'))].slice(0, n) : []); return { f: list(d && d.f, MAX), x: list(d && d.x, WAIT_MAX) }; };
const slow = (p, ms) => { if (now() - (p.lastBb || 0) < ms) return true; p.lastBb = now(); return false; };

function place(q) { // tên chỗ một người đang đứng
  if (q.inside !== null && q.inside !== undefined) return V.LOTS[q.inside] ? `trong nhà ở ${V.LOTS[q.inside].name}` : 'trong nhà';
  const z = zoneOf(q); if (z && S.ZONES[z].label) return S.ZONES[z].label;
  let best = null, d = 16; for (const s of Object.values(V.SPOT_GO)) { const k = Math.hypot(q.x / S.TILE - s.x, q.y / S.TILE - s.y); if (k < d) { d = k; best = s; } }
  return best ? best.n : 'ngoài đường làng';
}
function join(a, b) { // hai người thành bạn
  for (const [p, q] of [[a, b], [b, a]]) { p.bb.x = without(p.bb.x, q.id); if (!p.bb.f.includes(q.id)) p.bb.f.push(q.id); toast(p, `🤝 Bạn và ${q.name} đã là bạn bè`, 'win'); P.checkAch(p); list(p); }
}
function ask(p, m) {
  const q = who(m.id); if (!playing() || !q || q === p || !q.username || !p.username) return; if (slow(p, 800)) return toast(p, 'Từ từ, bấm chậm lại chút nhé');
  if (isFriend(p, q)) return toast(p, `Bạn và ${q.name} là bạn rồi`); if (p.bb.f.length >= MAX) return toast(p, `Danh sách đủ ${MAX} bạn rồi`); if (q.bb.f.length >= MAX) return toast(p, `${q.name} đã đủ bạn bè rồi`);
  if (p.bb.x.includes(q.id)) return join(p, q); // người kia xin trước rồi
  if (q.bb.x.includes(p.id)) return toast(p, `Đã gửi lời cho ${q.name}, chờ trả lời nhé`); if (q.bb.x.length >= WAIT_MAX) return toast(p, `${q.name} đang có quá nhiều lời mời`);
  q.bb.x.push(p.id); toast(p, `🤝 Đã gửi lời kết bạn tới ${q.name}`); toast(q, `🤝 ${p.name} muốn kết bạn, bấm 👥 Bạn bè để trả lời`, 'secret'); prof(p, q);
}
function reply(p, m) {
  const q = who(m.id); if (typeof m.id !== 'string' || !p.bb.x.includes(m.id)) return; if (!q || !m.ok) { p.bb.x = without(p.bb.x, m.id); return list(p); }
  if (p.bb.f.length >= MAX || q.bb.f.length >= MAX) return toast(p, 'Một trong hai người đã đủ bạn bè'); join(p, q); prof(p, q);
}
function drop(p, m) { // thôi làm bạn: xoá ở cả hai bên, không báo cho người kia
  const q = who(m.id); if (typeof m.id !== 'string' || !p.bb.f.includes(m.id)) return; p.bb.f = without(p.bb.f, m.id); if (q) { q.bb.f = without(q.bb.f, p.id); prof(p, q); } list(p);
}
const prof = (p, q) => send(p, { t: 'bb', st: status(p, q), id: q.id });
function list(p) {
  const f = p.bb.f.map(who).filter((q) => q && isFriend(p, q)).map((q) => ({ id: q.id, n: q.name, on: !!q.ws, at: q.ws ? place(q) : '', seen: q.ws ? 0 : q.lastSeen || 0, ti: q.title || '' })).sort((a, b) => b.on - a.on || b.seen - a.seen);
  send(p, { t: 'bb', ds: { f, x: p.bb.x.map(who).filter(Boolean).map((q) => ({ id: q.id, n: q.name })) } });
}
function visit(p, m) { // tới chỗ bạn đang đứng; bạn ở trong nhà thì tới cổng
  const q = who(m.id); if (!playing() || !q || !isFriend(p, q)) return; if (!q.ws) return toast(p, `${q.name} đang vắng`);
  const home = q.inside !== null && q.inside !== undefined; village.goTo(p, home ? V.gate(q.inside) : { x: q.x / S.TILE, y: q.y / S.TILE });
}
function call(p, m) { // rủ bạn tới chỗ mình
  const q = who(m.id); if (!playing() || !q || !isFriend(p, q)) return; if (!q.ws) return toast(p, `${q.name} đang vắng`); if (p.mute > now()) return toast(p, '🔇 Bạn đang bị khoá chat nên chưa rủ được');
  p.ru = p.ru || new Map(); const w = RU_CD - (now() - (p.ru.get(q.id) || 0)); if (w > 0) return toast(p, `Vừa rủ ${q.name} rồi, chờ ${Math.ceil(w / 1000)} giây nữa nhé`);
  p.ru.set(q.id, now()); send(q, { t: 'bb', ru: { id: p.id, n: p.name, at: place(p) } }); toast(p, `👋 Đã rủ ${q.name} tới ${place(p)}`);
}
module.exports = {
  clean, status, place, isFriend, open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { bbx: p.bb.x.length }; },
  handlers: { bb_xin: ask, bb_tl: reply, bb_bo: drop, bb_ds: list, bb_den: visit, bb_ru: call },
};
