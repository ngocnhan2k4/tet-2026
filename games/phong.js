'use strict';
// PHÒNG CHƠI: khung chung cho sáu trò ở quảng trường, nhà chơi, bếp Tết. Lo việc lập phòng, vào ra, thêm bạn máy, rớt mạng, chat, thưởng.
// Luật từng trò nằm ở games/phong-<trò>.js: { k, min, max, may, batDau, tick, xem, lenh, vao, roi, chat }. Không trò nào cược xu.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, now, toast, toastAll, fmt, playing, cleanText, send, perk, inZone } = core;
const C = S.PHONG, TRO = {}, phong = new Map(), of = new Map(); // số phòng → phòng; mã người chơi → phòng
let so = 1;

const nguoi = (n) => (n.tk ? players.get(n.tk) : null);
const coMat = (n) => { const p = nguoi(n); return !!(p && p.ws); };
const that = (r) => r.ng.filter((n) => n.tk); // người thật trong phòng
const cua = (p) => { const r = of.get(p.token); return r ? [r, r.ng.find((n) => n.tk === p.token)] : [null, null]; };
const X = { // đồ nghề cho từng trò
  coMat, that, nguoi, toast, fmt,
  bao(r, m, loc) { const s = JSON.stringify(Object.assign({ t: 'pv' }, m)); for (const n of r.ng) if (n.tk && (!loc || loc(n))) send(nguoi(n), s); },
  gui(r, chi) { // gửi mặt bàn: mỗi người thấy một kiểu, vì có trò giấu vai
    const T = TRO[r.k], t = now(), ng = r.ng.map((n) => [n.i, n.ten, n.tk ? 0 : 1, n.diem, n.tk && !coMat(n) ? 0 : 1, n.look, n.eq]);
    for (const n of r.ng) if (n.tk && (!chi || chi === n)) send(nguoi(n), { t: 'ph', r: { id: r.id, k: r.k, ph: r.ph, chu: r.chu, me: n.i, ng, con: r.het ? Math.max(0, r.het - t) : 0, kq: r.ph === 'het' ? r.kq : undefined, g: r.ph === 'cho' ? null : T.xem(r, n) } });
  },
  thuong(r, n, muc) { // muc: 0 nhất, 1 nhì, 2 có chơi. Mỗi trò mỗi ngày thưởng vài ván đầu
    const p = nguoi(n); if (!p || !p.username) return 0; const d = P.ensureDay(p), o = d.tro || (d.tro = {}); if ((o[r.k] || 0) >= C.LUOT) return 0; o[r.k] = (o[r.k] || 0) + 1;
    const v = Math.round(C.THUONG[muc] * (perk(p, 'khan_dong') ? 1.05 : 1)); p.money += v; toast(p, `${S.TRO[r.k].i} Thưởng ${fmt(v)} (lượt ${o[r.k]}/${C.LUOT} hôm nay)`, 'win'); return v;
  },
  ket(r, ds, loi) { // xong ván. ds: [[ghế, mức thưởng hoặc -1, chữ ghi điểm]] xếp từ nhất xuống
    r.ph = 'het'; r.het = now() + C.NGHI; r.kq = { loi, ds: ds.map(([n, muc, chu]) => [n.i, n.tk && muc >= 0 ? X.thuong(r, n, muc) : 0, chu]) };
    X.gui(r); for (const [n, muc, chu] of ds) if (n.tk && muc === 0) core.khoe(nguoi(n), 'tro', `Thắng ${S.TRO[r.k].n}: ${chu}`);
  },
  ngau: (a) => a[Math.floor(Math.random() * a.length)],
  tron(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; },
};
const them = (T) => { TRO[T.k] = T; T.X = X; };
for (const T of [require('./phong-vehinh'), require('./phong-masoi'), require('./phong-trontim'), require('./phong-duaxe'), require('./phong-beptet'), require('./phong-vuot')]) them(T);

function bo(r) { phong.delete(r.id); for (const n of r.ng) if (n.tk && of.get(n.tk) === r) of.delete(n.tk); }
function ngoi(r, p) { const n = { i: r.dem++, tk: p.token, ten: p.name, look: p.look, eq: p.equip, diem: 0, mat: 0 }; r.ng.push(n); of.set(p.token, r); return n; }
function themMay(r) {
  const T = TRO[r.k]; if (!T.may || r.ng.length >= T.max) return false; const co = new Set(r.ng.map((n) => n.ten)), ten = X.ngau(C.MAY.filter((x) => !co.has(x))), look = {};
  for (const k of Object.keys(S.LOOKS)) look[k] = Math.floor(Math.random() * S.LOOKS[k].length); r.ng.push({ i: r.dem++, tk: null, ten, look, diem: 0, mat: 0 }); return true;
}
function vao(k, p, m) {
  if (!playing()) return; const T = TRO[k], [cu] = cua(p); if (cu && cu.k === k && (!m.id || m.id === cu.id)) return xem(p); if (cu) ra(p);
  let r = Number.isInteger(m.id) ? phong.get(m.id) : m.moi ? null : [...phong.values()].find((q) => q.k === k && q.ph === 'cho' && q.ng.length < T.max);
  if (r && (r.k !== k || (r.ph === 'choi' && !T.giuaVan) || (r.ng.length >= T.max && !r.ng.some((n) => !n.tk && r.ph !== 'choi')))) { toast(p, r.ph === 'choi' ? 'Phòng đang chơi dở, chờ hết ván nhé' : 'Phòng vừa đầy mất rồi'); r = null; if (m.id) return; }
  if (!r) { if (phong.size >= C.MAX) return toast(p, 'Đông quá, chờ một phòng trống nhé'); r = { id: so++, k, ph: 'cho', ng: [], dem: 0, chu: 0, het: 0, d: {} }; phong.set(r.id, r); }
  if (r.ng.length >= T.max) r.ng.splice(r.ng.findIndex((n) => !n.tk), 1); // phòng chờ đầy bạn máy thì nhường ghế cho người thật
  const n = ngoi(r, p); if (that(r).length === 1) r.chu = n.i; if (r.ph === 'choi') T.giuaVan(r, n); X.gui(r); if (T.vao && r.ph === 'choi') T.vao(r, n); X.bao(r, { a: 'vao', s: p.name });
}
function xem(p) { const [r, n] = cua(p); if (!r) return send(p, { t: 'ph', r: null }); X.gui(r, n); if (r.ph === 'choi' && TRO[r.k].vao) TRO[r.k].vao(r, n); }
function roiGhe(r, n) {
  if (n.tk && of.get(n.tk) === r) of.delete(n.tk); const p = n.tk && players.get(n.tk);
  if (r.ph === 'choi' && TRO[r.k].giuGhe) { n.tk = null; n.ten += ' (máy)'; TRO[r.k].roi(r, n, now()); } else { r.ng.splice(r.ng.indexOf(n), 1); if (r.ph === 'choi') TRO[r.k].roi(r, n); }
  if (p && p.ws) send(p, { t: 'ph', r: null }); const con = that(r); if (!con.length) return bo(r); if (!con.some((x) => x.i === r.chu)) r.chu = con[0].i; X.gui(r);
}
function ra(p) { const [r, n] = cua(p); if (r) roiGhe(r, n); else send(p, { t: 'ph', r: null }); }
function batDau(r) { const T = TRO[r.k], t = now(); while (r.ng.length < (T.du || T.min) && themMay(r)); if (r.ng.length < T.min) return false; for (const n of r.ng) n.diem = 0; r.d = {}; r.kq = null; r.ph = 'choi'; r.het = 0; T.batDau(r, t); X.gui(r); return true; }
function choLai(r) { r.ph = 'cho'; r.het = 0; r.d = {}; r.kq = null; r.ng = r.ng.filter((n) => n.tk || !/\(máy\)$/.test(n.ten)); X.gui(r); }
const chu = (p, f) => { const [r, n] = cua(p); if (!r) return; if (r.chu !== n.i) return toast(p, 'Chỉ chủ phòng bấm được nút này'); f(r, n); };

const handlers = {
  ph_ra: ra, ph_xem: xem,
  ph_bd(p) { chu(p, (r) => { if (r.ph === 'cho' && !batDau(r)) toast(p, `Cần ít nhất ${TRO[r.k].min} người. Bấm 📣 rủ cả chợ nhé!`); }); },
  ph_may(p, m) { chu(p, (r) => { if (r.ph !== 'cho') return; if (m.n > 0) { if (!themMay(r)) return; } else { const j = r.ng.map((n) => !n.tk).lastIndexOf(true); if (j < 0) return; r.ng.splice(j, 1); } X.gui(r); }); },
  ph_lai(p) { const [r] = cua(p); if (r && r.ph === 'het') choLai(r); },
  ph_ru(p) { const [r] = cua(p), t = now(); if (!r || r.ph === 'choi') return; if (t - (p.lastRuPh || 0) < 60000) return toast(p, 'Vừa rủ xong, chờ một phút rồi rủ tiếp nhé'); p.lastRuPh = t; const T = S.TRO[r.k]; toastAll(`${T.i} ${p.name} mở phòng ${T.n}, bấm 🎪 Vui hội → 🎮 Trò mới để vào chơi cùng!`); },
  ph_chat(p, m) {
    const [r, n] = cua(p), t = now(), s = typeof m.s === 'string' ? cleanText(m.s, 80) : ''; if (!r || !s || t - (p.lastPh || 0) < 450) return; p.lastPh = t;
    const T = TRO[r.k], x = r.ph === 'choi' && T.chat ? T.chat(r, n, s, t) : null; if (x === true) return; // câu đoán đã xử lý xong
    if (p.mute > t) return toast(p, '🔇 Bạn đang bị khoá chat', 'lose'); X.bao(r, { a: 'chat', i: n.i, s, kenh: x ? x.kenh : undefined }, x ? x.loc : null);
  },
  ph_l(p, m) { const [r, n] = cua(p); if (r && r.ph === 'choi' && typeof m.a === 'string') TRO[r.k].lenh(r, n, m, now()); },
};
for (const k of Object.keys(TRO)) handlers['vao_' + k] = (p, m) => vao(k, p, m);

let last = 0;
function tick(t, dt) {
  const cham = Math.abs(t - last) >= 500; if (cham) last = t; dt = dt > 0 ? Math.min(.1, dt) : .05;
  for (const r of phong.values()) {
    if (cham) for (const n of [...r.ng]) if (n.tk) {
      if (coMat(n)) { if (n.mat) { n.mat = 0; X.gui(r); } } else if (!n.mat) { n.mat = t; X.gui(r); } else if (t - n.mat > (r.ph === 'choi' ? 45000 : 8000)) roiGhe(r, n);
    }
    if (!phong.has(r.id)) continue;
    if (r.ph === 'choi') try { TRO[r.k].tick(r, t, dt); } catch (e) { console.error('[!] Lỗi phòng', r.k, e); X.bao(r, { a: 'loi' }); choLai(r); } // một phòng hỏng không được kéo theo cả chợ
    else if (r.ph === 'het' && t >= r.het) choLai(r);
  }
}
module.exports = {
  handlers, tick, phong, TRO, X, vao, ra, cua, batDau, open() { }, pending() { return 0; },
  pub() { return [...phong.values()].slice(0, 30).map((r) => { const c = r.ng.find((n) => n.i === r.chu); return [r.id, r.k, c ? c.ten : '', r.ng.filter((n) => n.tk).length, TRO[r.k].max, r.ph === 'choi' ? 1 : 0, that(r).filter((n) => inZone(nguoi(n) || { x: -1, y: -1 }, r.k)).length]; }); },
  me(p) { const [r] = cua(p), d = p.daily.tro || {}; return { ph: r ? r.id : 0, phLuot: Object.keys(TRO).map((k) => d[k] || 0) }; },
};
