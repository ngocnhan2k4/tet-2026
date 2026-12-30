'use strict';
// MA SÓI LÀNG TẾT: đêm sói đi săn, sáng cả làng bàn rồi bỏ phiếu. Thiếu người thì dân làng máy vào chơi.
// Bạn máy chỉ dùng những gì vai của nó được biết: sói biết sói, tiên tri biết người mình soi, còn lại đoán theo lời tố giữa làng.
const T = { k: 'masoi', min: 5, max: 10, du: 7, may: true, giuGhe: true };
const X = () => T.X, G = 1000, VAI = { soi: '🐺 Ma sói', tien: '🔮 Tiên tri', bao: '🛡️ Bảo vệ', phu: '🧪 Phù thuỷ', san: '🏹 Thợ săn', dan: '🌾 Dân làng' };
const boBai = (n) => ['soi', 'tien', 'bao', ...(n >= 7 ? ['phu'] : []), ...(n >= 8 ? ['soi'] : []), ...(n >= 9 ? ['san'] : [])];
const ghe = (r, i) => r.ng.find((n) => n.i === i), song = (r) => r.ng.filter((n) => n.song), sois = (r) => song(r).filter((n) => n.vai === 'soi');
const dai = (t, r, s) => { r.het = t + s * G; };
function ghi(r, s, kenh = 'lang', i = -1) { r.d.so.push({ i, s, kenh }); if (r.d.so.length > 60) r.d.so.shift(); X().bao(r, { a: 'chat', i, s, kenh }, (n) => nghe(r, n, kenh)); }
const nghe = (r, n, kenh) => kenh === 'lang' || (kenh === 'soi' ? n.vai === 'soi' || !n.song : !n.song);

T.batDau = (r, t) => {
  const bai = boBai(r.ng.length); while (bai.length < r.ng.length) bai.push('dan'); const tron = X().tron(bai);
  r.ng = X().tron(r.ng); r.ng.forEach((n, i) => { n.vai = tron[i]; n.song = true; n.biet = {}; }); r.d = { b: 'chia', dem: 0, so: [], ngo: {}, thuoc: { cuu: 1, doc: 1 }, truoc: -1, hd: {}, phieu: {}, xong: new Set(), nx: {} }; dai(t, r, 7);
};
function vaoDem(r, t) { const d = r.d; d.b = 'dem'; d.dem++; d.hd = { soi: {}, soi1: null, bao: null }; d.dau = t; d.nx = {}; for (const n of song(r)) if (!n.tk) d.nx[n.i] = t + (3 + Math.random() * 6) * G; dai(t, r, 24); ghi(r, `🌙 Đêm ${d.dem}. Cả làng đi ngủ.`); X().gui(r); }
const coViec = (r, n) => n.song && ((n.vai === 'soi' && r.d.hd.soi[n.i] === undefined) || (n.vai === 'tien' && r.d.hd.soi1 === null) || (n.vai === 'bao' && r.d.hd.bao === null));
const moiNguoiXong = (r) => !song(r).some((n) => coViec(r, n) && (!n.tk || X().coMat(n)));
function moiCua(r) { const v = {}; for (const x of Object.values(r.d.hd.soi)) v[x] = (v[x] || 0) + 1; const m = Math.max(0, ...Object.values(v)), a = Object.keys(v).filter((k) => v[k] === m).map(Number); return a.length ? a : []; }
function hetDem(r, t) {
  const d = r.d, m = moiCua(r); d.moi = m.length ? X().ngau(m) : -1; if (d.moi >= 0 && d.moi === d.hd.bao) { d.do = true; } else d.do = false; d.truoc = d.hd.bao === null ? -1 : d.hd.bao; d.cuu = false; d.doc = -1;
  const phu = song(r).find((n) => n.vai === 'phu'); if (phu && (d.thuoc.cuu || d.thuoc.doc)) { d.b = 'khuya'; dai(t, r, 13); d.nx = { [phu.i]: t + (3 + Math.random() * 4) * G }; return X().gui(r); } sangRa(r, t);
}
function chet(r, n) { n.song = false; n.lo = true; r.d.moiChet.push(n.i); }
function sangRa(r, t) {
  const d = r.d; d.moiChet = []; const a = ghe(r, d.moi); if (a && a.song && !d.do && !d.cuu) chet(r, a); const b = ghe(r, d.doc); if (b && b.song) chet(r, b);
  ghi(r, d.moiChet.length ? `☀️ Trời sáng. Đêm qua ${d.moiChet.map((i) => `${ghe(r, i).ten} (${VAI[ghe(r, i).vai]})`).join(' và ')} không qua khỏi.` : '☀️ Trời sáng. Đêm qua cả làng bình an!'); d.b = 'xu'; d.tiep = 'sang'; dai(t, r, 5); X().gui(r);
}
function xet(r) { const s = sois(r).length, l = song(r).length - s; return !s ? 'dan' : s >= l ? 'soi' : ''; }
function sauXu(r, t) { // có người chết: thợ săn được bắn, rồi xem thắng thua
  const d = r.d, san = d.moiChet.map((i) => ghe(r, i)).find((n) => n && n.vai === 'san' && !n.ban); if (san) { san.ban = true; d.b = 'ban'; d.san = san.i; d.nx = { [san.i]: t + 3 * G }; dai(t, r, 13); ghi(r, `🏹 ${san.ten} là thợ săn, được bắn một phát cuối!`); return X().gui(r); }
  const w = xet(r); if (w) return xong(r, w); if (d.tiep === 'sang') moSang(r, t); else vaoDem(r, t);
}
function moSang(r, t) { const d = r.d; d.b = 'sang'; d.xong = new Set(); dai(t, r, Math.min(75, 30 + song(r).filter((n) => n.tk).length * 9)); d.nx = {}; for (const n of song(r)) if (!n.tk) d.nx[n.i] = t + (2 + Math.random() * 14) * G; X().gui(r); }
function moBau(r, t) { const d = r.d; d.b = 'bau'; d.phieu = {}; dai(t, r, 20); d.nx = {}; for (const n of song(r)) if (!n.tk) d.nx[n.i] = t + (3 + Math.random() * 10) * G; ghi(r, '🗳️ Bỏ phiếu: ai là ma sói?'); X().gui(r); }
function demPhieu(r) { const v = {}; for (const x of Object.values(r.d.phieu)) v[x] = (v[x] || 0) + 1; return v; }
function hetBau(r, t) {
  const d = r.d, v = demPhieu(r), m = Math.max(0, ...Object.values(v)), a = Object.keys(v).filter((k) => v[k] === m).map(Number); d.moiChet = [];
  if (a.length === 1 && a[0] >= 0) { const n = ghe(r, a[0]); chet(r, n); ghi(r, `⚖️ Làng đuổi ${n.ten} ra khỏi cổng. ${n.ten} là ${VAI[n.vai]}!`); for (const [ai, ke] of Object.entries(d.to || {})) if (n.vai !== 'soi' && ke === n.i) d.ngo[ai] = (d.ngo[ai] || 0) + .6; } else ghi(r, '⚖️ Phiếu ngang nhau, hôm nay không đuổi ai.');
  d.to = {}; d.ngo[-1] = 0; d.b = 'xu'; d.tiep = 'dem'; dai(t, r, 6); X().gui(r);
}
function xong(r, w) {
  for (const n of r.ng) n.lo = true; const thang = (n) => (n.vai === 'soi') === (w === 'soi'), ds = [...r.ng].sort((a, b) => thang(b) - thang(a) || b.song - a.song);
  ghi(r, w === 'soi' ? '🐺 Ma sói thắng, cả làng bị ăn sạch!' : '🎉 Dân làng thắng, đã đuổi hết ma sói!'); X().ket(r, ds.map((n) => [n, !n.tk ? -1 : thang(n) ? 0 : 2, `${VAI[n.vai]}${n.song ? '' : ' · đã mất'}`]), w === 'soi' ? '🐺 PHE MA SÓI THẮNG' : '🎉 DÂN LÀNG THẮNG');
}
/* ---- bạn máy ---- */
const nghi = (r, n, j) => { if (n.vai === 'soi') return ghe(r, j).vai === 'soi' ? -5 : (r.d.ngo[j] || 0) + 1; if (n.biet[j] === 'soi') return 20; if (n.biet[j] === 'dan') return -5; return r.d.ngo[j] || 0; };
function chonNghi(r, n, lech = 1.4) { let b = -1, m = -9; for (const x of song(r)) if (x !== n) { const v = nghi(r, n, x.i) + Math.random() * lech; if (v > m) { m = v; b = x.i; } } return [b, m]; }
function toCao(r, n, j, chac) { const d = r.d; if (j === n.i || !ghe(r, j) || !ghe(r, j).song) return; d.to = d.to || {}; if (d.to[n.i] === j) return; if (d.to[n.i] !== undefined) d.ngo[d.to[n.i]] = Math.max(0, (d.ngo[d.to[n.i]] || 0) - 1); d.to[n.i] = j; d.ngo[j] = (d.ngo[j] || 0) + (chac ? 3 : 1); }
const CAU = ['Tui nghi {x} lắm nha', '{x} im re, chắc có tật', 'Đêm qua nghe tiếng bên nhà {x}', 'Nhìn mặt {x} gian gian', 'Ai theo tui, đuổi {x} đi', '{x} nói thử coi, đêm qua ở đâu?'], NGAY = ['Mới đêm đầu, ai biết gì không?', 'Tui dân thường thôi à', 'Bình tĩnh bàn đã bà con', 'Khoan đuổi bậy, coi chừng trúng tiên tri', 'Tết nhất mà sói mò về làng, khổ ghê'];
function mayNoi(r, n) {
  const biet = Object.keys(n.biet).find((j) => n.biet[j] === 'soi' && ghe(r, +j).song); if (n.vai === 'tien' && biet !== undefined) { n.lo1 = true; toCao(r, n, +biet, true); return ghi(r, `Tui là tiên tri! Tui soi rồi, ${ghe(r, +biet).ten} là ma sói!`, 'lang', n.i); }
  const [j, m] = chonNghi(r, n); if (j < 0 || (m < 1.1 && Math.random() < .5)) return ghi(r, X().ngau(NGAY), 'lang', n.i); toCao(r, n, j); ghi(r, X().ngau(CAU).replace('{x}', ghe(r, j).ten), 'lang', n.i);
}
function mayDem(r, n) {
  const d = r.d, khac = song(r).filter((x) => x !== n); if (n.vai === 'soi') { const theo = Object.values(d.hd.soi)[0], moi = khac.filter((x) => x.vai !== 'soi'), tt = moi.find((x) => x.lo1); d.hd.soi[n.i] = theo !== undefined ? theo : (tt && Math.random() < .75 ? tt : X().ngau(moi)).i; }
  else if (n.vai === 'tien') { const c = khac.filter((x) => !n.biet[x.i]); soi1(r, n, (c.length ? X().ngau(c) : khac[0]).i); } else if (n.vai === 'bao') { const c = song(r).filter((x) => x.i !== d.truoc), tt = c.find((x) => x.lo1); d.hd.bao = (tt || X().ngau(c)).i; }
}
function soi1(r, n, j) { r.d.hd.soi1 = j; n.biet[j] = ghe(r, j).vai === 'soi' ? 'soi' : 'dan'; }
function mayPhu(r, n) { const d = r.d; if (d.thuoc.cuu && d.moi >= 0 && !d.do && (d.dem > 1 || Math.random() < .5)) { d.cuu = true; d.thuoc.cuu = 0; } else if (d.thuoc.doc && d.dem > 1) { const [j, m] = chonNghi(r, n, .5); if (m >= 2.5) { d.doc = j; d.thuoc.doc = 0; } } d.phuXong = true; }

T.tick = (r, t) => {
  const d = r.d; for (const k of Object.keys(d.nx)) if (t >= d.nx[k]) {
    const n = ghe(r, +k); delete d.nx[k]; if (!n) continue;
    if (d.b === 'dem') { if (n.song) mayDem(r, n); X().gui(r); } else if (d.b === 'khuya') { if (!n.tk) { mayPhu(r, n); r.het = Math.min(r.het, t + 2 * G); } } else if (d.b === 'sang') { if (n.song) { mayNoi(r, n); if (r.het - t > 16 * G) d.nx[k] = t + (10 + Math.random() * 12) * G; d.xong.add(n.i); X().gui(r); } }
    else if (d.b === 'bau') { if (n.song) { const [j, m] = chonNghi(r, n, 1), v = demPhieu(r); d.phieu[n.i] = m < .55 && !v[j] ? -1 : j; X().gui(r); } } else if (d.b === 'ban' && !n.tk) return ban(r, chonNghi(r, n, .4)[0], t);
  }
  if (d.b === 'dem' && moiNguoiXong(r) && t - d.dau > 9 * G) return hetDem(r, t);
  if (d.b === 'sang' && song(r).every((n) => d.xong.has(n.i) || (n.tk && !X().coMat(n)))) return moBau(r, t);
  if (d.b === 'bau' && song(r).every((n) => d.phieu[n.i] !== undefined) && r.het - t > 2500) r.het = t + 2500;
  if (t < r.het) return;
  if (d.b === 'chia') vaoDem(r, t); else if (d.b === 'dem') { for (const n of song(r)) if (coViec(r, n) && (!n.tk || n.vai === 'soi')) mayDem(r, n); hetDem(r, t); } else if (d.b === 'khuya') sangRa(r, t); else if (d.b === 'xu') sauXu(r, t); else if (d.b === 'sang') moBau(r, t); else if (d.b === 'bau') hetBau(r, t); else if (d.b === 'ban') ban(r, -1, t);
};
function ban(r, j, t) { const d = r.d, n = ghe(r, j); d.moiChet = []; if (n && n.song) { chet(r, n); ghi(r, `🏹 Đoàng! ${n.ten} (${VAI[n.vai]}) trúng tên.`); } else ghi(r, '🏹 Thợ săn hạ cung, không bắn ai.'); d.b = 'xu'; dai(t, r, 4); X().gui(r); }
T.lenh = (r, n, m, t) => {
  const d = r.d, i = m.i, x = Number.isInteger(i) ? ghe(r, i) : null, dich = x && x.song;
  if (m.a === 'ban') { if (d.b === 'ban' && d.san === n.i && (i === -1 || dich)) ban(r, i, t); return; } if (!n.song) return;
  if (m.a === 'dem' && d.b === 'dem' && dich) { if (n.vai === 'soi' && x.vai !== 'soi') d.hd.soi[n.i] = i; else if (n.vai === 'tien' && d.hd.soi1 === null && x !== n) soi1(r, n, i); else if (n.vai === 'bao' && i !== d.truoc) d.hd.bao = i; else return; X().gui(r); }
  else if (m.a === 'cuu' && d.b === 'khuya' && n.vai === 'phu' && d.thuoc.cuu && d.moi >= 0) { d.thuoc.cuu = 0; d.cuu = true; r.het = Math.min(r.het, t + 6 * G); X().gui(r); }
  else if (m.a === 'doc' && d.b === 'khuya' && n.vai === 'phu' && d.thuoc.doc && dich && x !== n) { d.thuoc.doc = 0; d.doc = i; r.het = Math.min(r.het, t + 3 * G); X().gui(r); } else if (m.a === 'thoi' && d.b === 'khuya' && n.vai === 'phu') r.het = Math.min(r.het, t + 1500);
  else if (m.a === 'nghi' && d.b === 'sang' && dich && x !== n) { if (t - (n.lastNghi || 0) < 1500 || (d.to && d.to[n.i] === i)) return; n.lastNghi = t; toCao(r, n, i); ghi(r, `👉 Tôi nghi ${x.ten}`, 'lang', n.i); X().gui(r); }
  else if (m.a === 'xong' && d.b === 'sang') { d.xong.add(n.i); X().gui(r); } else if (m.a === 'bau' && d.b === 'bau' && (i === -1 || (dich && x !== n))) { d.phieu[n.i] = i; X().gui(r); }
};
T.chat = (r, n, s) => { // sống thì ban ngày nói cả làng nghe, đêm chỉ sói nói với nhau; mất rồi thì nói chuyện với người đã mất
  const d = r.d, dem = d.b === 'dem' || d.b === 'khuya', kenh = !n.song ? 'ma' : dem ? (n.vai === 'soi' ? 'soi' : '') : 'lang'; if (!kenh) { X().toast(X().nguoi(n), '🤫 Đêm khuya, dân làng đang ngủ'); return true; } const p = X().nguoi(n); if (p.mute > Date.now()) { X().toast(p, '🔇 Bạn đang bị khoá chat', 'lose'); return true; }
  if (kenh === 'lang' && d.b === 'sang' && /nghi|sói|soi|đuổi|treo|giết|bầu/i.test(s)) { const x = song(r).find((q) => q !== n && s.toLowerCase().includes(q.ten.toLowerCase())); if (x) toCao(r, n, x.i); } // gọi tên ai ra tố thì bạn máy cũng nghe
  ghi(r, s, kenh, n.i); return true;
};
T.roi = (r, n) => { const d = r.d, t = Date.now(); ghi(r, `${n.ten.replace(' (máy)', '')} rời phòng, máy chơi thay.`); if (n.song && ['dem', 'sang', 'bau'].includes(d.b)) d.nx[n.i] = t + 2500; else if (d.b === 'khuya' && n.vai === 'phu') r.het = Math.min(r.het, t + 2000); else if (d.b === 'ban' && d.san === n.i) d.nx[n.i] = t + 1000; };
T.xem = (r, n) => {
  const d = r.d, soi = n.vai === 'soi', v = r.ng.map((x) => [x.i, x.song ? 1 : 0, x.lo || x === n || (soi && x.vai === 'soi') || (!n.song && r.d.b !== 'ban') ? x.vai : n.biet[x.i] || '']);
  return { b: d.b, dem: d.dem, v, vai: n.vai, chet: d.b === 'xu' || d.b === 'ban' ? d.moiChet || [] : [], san: d.b === 'ban' ? d.san : -1, so: d.so.filter((x) => nghe(r, n, x.kenh)).slice(-40), sx: d.b === 'sang' ? [...d.xong] : [], phieu: d.b === 'bau' || d.b === 'xu' ? d.phieu : {}, truoc: n.vai === 'bao' ? d.truoc : -1,
    hd: d.b === 'dem' ? (soi ? d.hd.soi : n.vai === 'tien' ? d.hd.soi1 : n.vai === 'bao' ? d.hd.bao : null) : null, thuoc: n.vai === 'phu' ? d.thuoc : undefined, moi: n.vai === 'phu' && d.b === 'khuya' ? (d.thuoc.cuu || d.cuu ? d.moi : -2) : undefined, cuu: n.vai === 'phu' && d.b === 'khuya' ? d.cuu : undefined };
};
T.VAI = VAI; T.xet = xet;
module.exports = T;
