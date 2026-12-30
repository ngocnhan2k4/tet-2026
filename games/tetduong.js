'use strict';
// TẾT DƯƠNG LỊCH 2027: quà mỗi ngày, quà cho ai có mặt lúc 0 giờ, cây điều ước ở quảng trường. Mốc và tiền ở S.TDL.
const core = require('../lib/core');
const { S, players, online, toast, toastAll, fmt, playing, cleanText } = core;
const C = S.TDL, MAX = 60;
let uoc = [], dirty = false;

const conQua = (p, t = core.time()) => S.tdlOpen(t) && !!p.username && p.daily.gift !== S.vnDay(t);
function tang(p, id) { if (p.owned.includes(id)) return ''; const it = S.ITEMS[id]; p.owned.push(id); p.equip[it.slot] = id; return ' và ' + it.name; }
function qua(p) {
  const t = core.time(); if (!playing() || !S.tdlOpen(t)) return;
  if (!conQua(p, t)) return toast(p, '🎁 Hôm nay bạn nhận quà rồi, mai quay lại nhé!');
  const moi = t >= C.at, v = moi ? C.QUA : C.CHO; p.daily.gift = S.vnDay(t); p.money += v;
  toast(p, `🎁 Quà Tết dương lịch: ${fmt(v)}${moi ? tang(p, 'mu_2027') : '. Từ 0 giờ ngày 1/1 quà lớn hơn, có cả mũ tiệc!'}`, 'big');
}
function treo(p, m) { // mỗi người một điều ước, viết lại thì thay tờ cũ
  const t = core.time(); if (!playing() || !S.tdlOpen(t) || !p.username || p.mute > core.now()) return;
  const s = typeof m.s === 'string' ? cleanText(m.s, C.UOC) : ''; if (s.length < 2) return toast(p, 'Bạn viết điều ước vào đã nhé');
  if (core.now() - (p.lastUoc || 0) < 5000) return toast(p, 'Chờ vài giây rồi viết lại nhé'); p.lastUoc = core.now();
  const cu = uoc.some((x) => x.i === p.id); uoc = [...uoc.filter((x) => x.i !== p.id), { i: p.id, n: p.name, s }].slice(-MAX); dirty = true;
  const k = tang(p, 'kinh_2027'); toast(p, `🌟 Điều ước của bạn đã treo ở quảng trường${k ? '. Tặng bạn ' + k.slice(4) : ''}!`, 'win');
  if (!cu) toastAll(`🌟 ${p.name} vừa treo một điều ước cho năm 2027`);
}
let last = 0;
function tick(t) {
  if (t - last < 500) return; last = t; const g = core.time() - C.at; if (g < 0 || g > 10 * 60000) return;
  for (const p of online()) if (p.username && !p.wtitles.includes(C.TITLE)) { p.wtitles.push(C.TITLE); p.money += C.GIAO; toast(p, `🎆 CHÚC MỪNG NĂM MỚI 2027! Chợ mừng tuổi bạn ${fmt(C.GIAO)} và danh hiệu "${C.TITLE}"`, 'big'); }
}
module.exports = {
  qua, treo, tick, open() { }, pending() { return 0; },
  handlers: { td_qua: qua, td_uoc: treo },
  pub() { const t = core.time(); return S.tdlOpen(t) ? { moi: t >= C.at, u: uoc.map((x) => [x.n, x.s]) } : null; },
  me(p) { return { tdQua: conQua(p) }; },
  xoaCua(id) { const n = uoc.length; uoc = uoc.filter((x) => x.i !== id); if (uoc.length !== n) dirty = true; },
  dirty: () => dirty, touch() { dirty = true; }, chup() { dirty = false; return { u: uoc.slice() }; },
  nap(d) { uoc = d && Array.isArray(d.u) ? d.u.filter((x) => x && typeof x.i === 'string' && typeof x.n === 'string' && typeof x.s === 'string').slice(-MAX) : []; dirty = false; },
};
