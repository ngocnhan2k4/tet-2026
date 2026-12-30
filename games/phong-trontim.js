'use strict';
// TRỐN TÌM HOÁ ĐỒ VẬT: người trốn biến thành đồ trong sân đình, người tìm đi đập. Đập nhầm đồ thật thì mất một lượt.
// Hai hiệp, đổi người tìm. Trốn càng lâu càng nhiều điểm, tìm ra ai được điểm người đó.
const Ch = require('./phong-chay'), { TRON: H } = require('../public/tro-luat');
const T = { k: 'trontim', min: 2, max: 8, du: 6, may: true, giuGhe: true };
const X = () => T.X, LOAI = Object.keys(H.DO), ghe = (r, i) => r.ng.find((n) => n.i === i), tron = (r) => r.ng.filter((n) => n.vai === 'tron' && !n.lo), tims = (r) => r.ng.filter((n) => n.vai === 'tim');
const vat = (r) => r.d.do.map((q) => ({ x: q[1], z: q[2], r: H.DO[q[0]][1] }));
T.batDau = (r, t) => { for (const n of r.ng) { n.datim = 0; n.bat = 0; } r.d = { hiep: 0 }; hiep(r, t); };
function hiep(r, t) {
  const d = r.d; d.hiep++; d.b = 'tron'; d.hat = 1 + Math.floor(Math.random() * 1e9); d.do = H.rai(d.hat); d.vat = vat(r); d.dau = t; r.het = t + H.TRON; const so = Math.max(1, Math.floor(r.ng.length / 4)), xep = X().tron(r.ng).sort((a, b) => a.datim - b.datim);
  xep.forEach((n, i) => { n.vai = i < so ? 'tim' : 'tron'; if (i < so) { n.datim++; n.mau = H.MAU; } n.lo = false; n.loai = n.vai === 'tron' ? X().ngau(LOAI) : ''; const a = i / xep.length * 6.283; Ch.dat(n, Math.cos(a) * 1.6, 0, -4 + Math.sin(a) * 1.6, a); n.m = { at: 0 }; if (!n.tk) nghiMay(r, n, t); }); d.keuAt = 0; X().gui(r);
}
function nghiMay(r, n, t) { // bạn máy trốn: chọn chỗ cạnh một món cùng loại cho dễ lẫn
  const m = n.m; if (n.vai === 'tron') { n.loai = X().ngau(LOAI); const g = r.d.do.filter((q) => q[0] === n.loai), q = g.length ? X().ngau(g) : X().ngau(r.d.do), a = Math.random() * 6.283, k = H.DO[n.loai][1] + H.DO[q[0]][1] + .5 + Math.random(); m.dich = [q[1] + Math.cos(a) * k, q[2] + Math.sin(a) * k]; m.at = t + Math.random() * 3000; } else { m.dich = null; m.at = t + 500; }
}
function di(r, n, v, dt) { // đi tới đích, vướng thì lách
  const m = n.m; if (!m.dich) return true; const dx = m.dich[0] - n.p[0], dz = m.dich[1] - n.p[2], l = Math.hypot(dx, dz); if (l < .35) { m.dich = null; n.st = 0; return true; } const R = n.vai === 'tim' ? .4 : H.DO[n.loai][1] * .8, a = Math.atan2(dx, dz) + (m.lach || 0), q = H.day(n.p[0] + Math.sin(a) * v * dt, n.p[2] + Math.cos(a) * v * dt, R, r.d.vat);
  const buoc = Math.hypot(q[0] - n.p[0], q[1] - n.p[2]); if (buoc < v * dt * .45) { m.ket = (m.ket || 0) + dt; if (!m.lach || m.ket > .8) { m.lach = (Math.random() < .5 ? -1 : 1) * (1 + Math.random()); if (m.ket > 2.5) { m.dich = null; m.ket = 0; } } } else { m.ket = 0; if (m.lach) m.lach *= Math.max(0, 1 - dt * 1.6); } n.p = [q[0], 0, q[1], a]; n.st = 1; n.diAt = Date.now(); return false;
}
function dap(r, n, t) { // đập phía trước mặt: trúng người trốn hay trúng đồ thật
  if (t - (n.dapAt || 0) < 650 || n.mau <= 0) return; n.dapAt = t; const hx = n.p[0] + Math.sin(n.p[3]) * 1.1, hz = n.p[2] + Math.cos(n.p[3]) * 1.1; let b = null, m = 9;
  for (const q of tron(r)) { const l = Math.hypot(q.p[0] - hx, q.p[2] - hz) - H.DO[q.loai][1]; if (l < .75 && l < m) { m = l; b = q; } } if (b) { b.lo = true; b.loAt = t; const v = Math.round((t - r.d.dau) / 1000); b.diem += v; n.diem += 60; n.bat++; X().bao(r, { a: 'thay', i: b.i, ai: n.i, v }); X().gui(r); return; }
  let k = -1; m = .7; r.d.do.forEach((q, i) => { const l = Math.hypot(q[1] - hx, q[2] - hz) - H.DO[q[0]][1]; if (l < m) { m = l; k = i; } }); if (k >= 0) n.mau--; X().bao(r, { a: 'dap', i: n.i, k, mau: n.mau }); if (k >= 0) { r.d.nho = r.d.nho || {}; (r.d.nho[n.i] = r.d.nho[n.i] || new Set()).add(k); }
}
T.lenh = (r, n, m, t) => {
  const d = r.d; if (d.b === 'nghi') return; if (m.a === 'vt') { if ((n.vai === 'tim' && d.b === 'tron') || n.lo) return; const cu = n.p; if (Ch.nhan(X(), r, n, m, t, H.VT * 1.5) && Math.hypot(cu[0] - n.p[0], cu[2] - n.p[2]) > .02) n.diAt = t; }
  else if (m.a === 'loai' && n.vai === 'tron' && !n.lo && Object.hasOwn(H.DO, m.k) && t - (n.doiAt || 0) > (d.b === 'tron' ? 250 : 6000)) { n.doiAt = t; n.loai = m.k; X().bao(r, { a: 'loai', i: n.i, k: m.k }); } else if (m.a === 'dap' && n.vai === 'tim' && d.b === 'tim') dap(r, n, t); else if (m.a === 'keu' && n.vai === 'tron' && !n.lo && d.b === 'tim' && t - (n.keuAt || 0) > 8000) { n.keuAt = t; n.diem += 5; X().bao(r, { a: 'keu', i: n.i, x: n.p[0], z: n.p[2] }); }
};
function mayTim(r, n, t, dt) { // máy đi tìm: đập món nào vừa động đậy, không thì đi dò từng cụm; không được biết trước ai là đồ giả
  const d = r.d, m = n.m; if (m.dap) { if (t >= m.dap) { m.dap = 0; dap(r, n, t); m.at = t + 700 + Math.random() * 900; } return; } if (t < m.at) { n.st = 0; return; }
  const v = tron(r).filter((q) => t - (q.diAt || 0) < 900 && Math.hypot(q.p[0] - n.p[0], q.p[2] - n.p[2]) < 11 && t > d.dau + H.TRON); if (v.length && Math.random() < dt * 1.6) { const q = v[0]; m.dich = [q.p[0], q.p[2]]; m.toi = [q.p[0], q.p[2], H.DO[q.loai][1]]; }
  if (!m.dich) { const da = (d.nho && d.nho[n.i]) || new Set(), mon = [...d.do.map((q, i) => [q[1], q[2], H.DO[q[0]][1], i]).filter((q) => !da.has(q[3])), ...tron(r).map((q) => [q.p[0], q.p[2], H.DO[q.loai][1], -1])], g = mon.sort((a, b) => Math.hypot(a[0] - n.p[0], a[1] - n.p[2]) - Math.hypot(b[0] - n.p[0], b[1] - n.p[2])).slice(0, 14), q = X().ngau(g); if (!q) return; m.toi = [q[0], q[1], q[2]]; m.dich = [q[0], q[1]]; m.han = t + 7000; }
  if (Math.hypot(m.toi[0] - n.p[0], m.toi[1] - n.p[2]) < m.toi[2] + .95) { n.p[3] = Math.atan2(m.toi[0] - n.p[0], m.toi[1] - n.p[2]); n.st = 0; m.dich = null; if (Math.random() < (n.mau > 3 ? .6 : .3) || m.han > t + 5500) m.dap = t + 350 + Math.random() * 500; else m.at = t + 400; return; } if (t > m.han) m.dich = null; else di(r, n, H.VT * .82, dt);
}
T.tick = (r, t, dt) => {
  const d = r.d; dt = Math.min(.1, dt); if (d.b === 'nghi') { if (t >= r.het) { if (d.hiep >= 2) return het(r); hiep(r, t); } return; }
  for (const n of r.ng) if (!n.tk || !X().coMat(n)) { if (n.vai === 'tron') { if (n.lo) continue; const m = n.m; if (d.b === 'tron') { if (t > m.at) di(r, n, H.V, dt); } else if (!m.dich && t > (m.nhuc || 0)) { m.nhuc = t + 9000 + Math.random() * 16000; const gan = tims(r).some((q) => Math.hypot(q.p[0] - n.p[0], q.p[2] - n.p[2]) < 6); if (!gan && Math.random() < .45) { const a = Math.random() * 6.283; m.dich = [n.p[0] + Math.cos(a) * 2.2, n.p[2] + Math.sin(a) * 2.2]; } } else if (m.dich) di(r, n, H.V * .8, dt); } else if (d.b === 'tim') mayTim(r, n, t, dt); }
  Ch.phat(X(), r, t); if (d.b === 'tron' && t >= r.het) { d.b = 'tim'; r.het = t + H.TIM; d.keuAt = t + 22000; X().gui(r); return; }
  if (d.b === 'tim') { if (t >= d.keuAt) { d.keuAt = t + 22000; for (const n of tron(r)) X().bao(r, { a: 'keu', i: n.i, x: n.p[0], z: n.p[2] }); } const con = tron(r); if (!con.length || t >= r.het || tims(r).every((n) => n.mau <= 0)) { const v = Math.round((t - d.dau) / 1000); for (const n of con) n.diem += Math.round((H.TRON + H.TIM) / 1000) + 30; d.b = 'nghi'; d.thang = con.length ? 'tron' : 'tim'; d.v = v; r.het = t + 7000; X().gui(r); } }
};
function het(r) { const h = [...r.ng].sort((a, b) => b.diem - a.diem); X().ket(r, h.map((n, i) => [n, n.tk && n.diem > 0 ? Math.min(2, i) : -1, `${n.diem} điểm${n.bat ? ` · bắt ${n.bat}` : ''}`]), `🙈 ${h[0].ten} trốn tìm giỏi nhất sân đình!`); }
T.roi = (r, n) => { if (!n.m) n.m = { at: 0 }; n.m.dich = null; n.m.at = Date.now() + 800; };
T.xem = (r, n) => { const d = r.d, lo = d.b === 'nghi'; return { b: d.b, hiep: d.hiep, hat: d.hat, vai: n.vai, lo: n.lo ? 1 : 0, mau: n.mau || 0, thang: d.thang, v: r.ng.map((q) => [q.i, q.vai, q.lo ? 1 : 0, q.loai || '', q.mau || 0]), vt: r.ng.map((q) => [q.i, ...q.p, 0]), hien: lo ? 1 : 0 }; };
T.tronCon = tron;
module.exports = T;
