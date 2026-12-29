'use strict';
// HỒ CÁ CẢNH: mỗi người một hồ, thả những loài mình đã hạ được ở sạp bắn cá. Đổi cá, mở chỗ bằng phiếu quà; mỗi ngày cho ăn một lần, khách tới xem thả tim.
// Không dính gì tới tiền. Hồ của người đang vắng vẫn xem và thả tim được.
const core = require('../lib/core');
const P = require('../lib/progress');
const banca = require('./banca');
const { S, players, send, toast, playing, isNum, clamp } = core;
const C = S.HOCA, F = S.BANCA.FISH, homnay = () => S.vnDay(core.time());
const nuoi = (k) => Number.isInteger(k) && k >= 0 && k < F.length && F[k].sp !== 'raid';
const moi = () => ({ ca: [], canh: 0, mo: C.O, tim: 0, an: '', day: '', cho: [], nhan: 0 });
const int = (x, a, b, d) => (isNum(x) ? clamp(Math.round(x), a, b) : d);
const clean = (d) => { if (!d || typeof d !== 'object') return null; const mo = int(d.mo, C.O, C.MAX, C.O); return { mo, ca: (Array.isArray(d.ca) ? d.ca : []).filter(nuoi).slice(0, mo), canh: int(d.canh, 0, S.BANCA.SCENES - 1, 0), tim: int(d.tim, 0, 1e7, 0), an: typeof d.an === 'string' ? d.an.slice(0, 10) : '', day: typeof d.day === 'string' ? d.day.slice(0, 10) : '', cho: (Array.isArray(d.cho) ? d.cho : []).filter((x) => typeof x === 'string').slice(0, 200), nhan: int(d.nhan, 0, 1e6, 0) }; };
const ho = (p) => { const h = p.hc || (p.hc = moi()), d = homnay(); if (h.day !== d) Object.assign(h, { day: d, cho: [], nhan: 0 }); return h; };
const find = (id) => { if (typeof id !== 'string') return null; for (const p of players.values()) if (p.id === id && p.username) return p; return null; };
const pubHo = (p, q) => { const h = q.hc || moi(), minh = p === q; return { id: q.id, n: q.name, ca: h.ca, canh: h.canh, mo: h.mo, tim: h.tim, minh: minh ? 1 : 0, an: minh && h.an === homnay() ? 1 : 0, da: minh || ho(p).cho.includes(q.id) ? 1 : 0 }; };
const top = () => [...players.values()].filter((p) => p.username && p.hc && p.hc.ca.length).sort((a, b) => b.hc.tim - a.hc.tim || b.hc.ca.length - a.hc.ca.length).slice(0, 20).map((p) => ({ id: p.id, n: p.name, c: p.hc.ca.length, tim: p.hc.tim }));
const gui = (p, q = p, o = {}) => send(p, { t: 'hc', ho: pubHo(p, q), ve: p.stats.caVe, ...o });
const ok = (p) => playing() && p.username;
function xem(p, m) { if (!ok(p)) return; const q = m.id === undefined ? p : find(m.id); if (!q) return toast(p, 'Không tìm thấy hồ này'); gui(p, q, { top: top() }); }
function tha(p, m) {
  if (!ok(p) || !nuoi(m.k)) return; const h = ho(p), g = S.hcGia(m.k); if (!S.dexHas(p.stats, m.k)) return toast(p, `Hạ được ${F[m.k].name} ở sạp bắn cá rồi mới nuôi được`);
  if (h.ca.length >= h.mo) return toast(p, h.mo < C.MAX ? 'Hồ hết chỗ rồi, mở thêm chỗ hoặc vớt bớt nhé' : 'Hồ đầy rồi, vớt bớt một con nhé'); if (p.stats.caVe < g) return toast(p, `Cần ${g.toLocaleString('vi-VN')} phiếu quà để rước ${F[m.k].name} về`);
  p.stats.caVe -= g; h.ca.push(m.k); p.stats.hoCa = Math.max(p.stats.hoCa, new Set(h.ca).size); P.checkAch(p); gui(p, p, { them: m.k });
}
function vot(p, m) { const h = ho(p); if (!ok(p) || !Number.isInteger(m.i) || m.i < 0 || m.i >= h.ca.length || h.ca[m.i] !== m.k) return; h.ca.splice(m.i, 1); const v = Math.floor(S.hcGia(m.k) / 2); p.stats.caVe += v; toast(p, `Thả ${F[m.k].name} về biển, nhận lại ${v.toLocaleString('vi-VN')} phiếu`); gui(p); } // trả lại nửa giá, không tính là phiếu kiếm được
function mo(p) { const h = ho(p); if (!ok(p) || h.mo >= C.MAX) return; const g = C.MO[h.mo - C.O]; if (p.stats.caVe < g) return toast(p, `Mở thêm một chỗ cần ${g.toLocaleString('vi-VN')} phiếu quà`); p.stats.caVe -= g; h.mo++; gui(p); }
function canh(p, m) { if (!ok(p) || !Number.isInteger(m.c) || m.c < 0 || m.c >= S.BANCA.SCENES) return; ho(p).canh = m.c; gui(p); }
function an(p) { const h = ho(p); if (!ok(p) || !h.ca.length) return; if (h.an === homnay()) return toast(p, 'Hôm nay cá no rồi, mai cho ăn tiếp nhé'); h.an = homnay(); const v = h.ca.length * C.AN; banca.themVe(p, v); P.track(p, 'cho_ca'); gui(p, p, { an: v }); }
function tim(p, m) {
  const q = find(m.id), h = ho(p); if (!ok(p) || !q || q === p || !q.hc || !q.hc.ca.length) return; if (h.cho.includes(q.id)) return toast(p, 'Hôm nay bạn thả tim hồ này rồi'); if (h.cho.length >= C.CHO) return toast(p, `Mỗi ngày thả tim được ${C.CHO} hồ thôi`);
  h.cho.push(q.id); const k = ho(q); k.tim++; k.nhan++; /* nick chưa bắn cá bao giờ thì tim vẫn tính, phiếu thì không, để khỏi lập nick phụ cày phiếu */ P.checkAch(q); const co = k.nhan <= C.NHAN && p.stats.caVeAll > 0; if (co) banca.themVe(q, C.TIM); if (q.ws) toast(q, `❤️ ${p.name} thả tim hồ cá của bạn${co ? `, +${C.TIM} phiếu` : ''}`); gui(p, q, { tim: 1, top: top() });
}
module.exports = {
  clean, ho, top, open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me(p) { return { hc: p.hc && p.hc.ca.length ? (p.hc.an === homnay() ? 0 : 1) : null }; },
  handlers: { hc_xem: xem, hc_tha: tha, hc_vot: vot, hc_mo: mo, hc_canh: canh, hc_an: an, hc_tim: tim },
};
