'use strict';
// VẼ HÌNH ĐOÁN CHỮ: lần lượt mỗi người chọn một từ rồi vẽ, cả phòng gõ đáp án. Đoán sớm được nhiều điểm, người vẽ được điểm theo số người đoán ra.
// Có một mình thì Ông Đồ máy vẽ cho đoán. Nét vẽ đi qua server rồi phát cho cả phòng.
const HINH = require('./phong-hinh');
const T = { k: 'vehinh', min: 1, max: 8 };
const CHON = 14000, VE = 80000, LO = 6000, NET_MAX = 14000;
const TU = `bánh chưng|bánh tét|hoa mai|hoa đào|lì xì|pháo hoa|câu đối|múa lân|dưa hấu|mâm ngũ quả|ông đồ|đèn lồng|ông Táo|cây nêu|hạt dưa|nồi lẩu|áo dài|nón lá|chả giò|củ kiệu|dê vàng|heo đất|bầu cua|đu quay|kẹo mút|trống lân|chùa một cột|hồ gươm|chợ nổi|xích lô|con trâu|đàn gà|con mèo|con chó|con voi|con khỉ|con rắn|con rồng|con bướm|con ong|con cua|con tôm|con mực|cá mập|con vịt|con ếch|con thỏ|con rùa|con ốc sên|con nhện|con chuồn chuồn|chim cánh cụt|hươu cao cổ|cá sấu|con cú|quả chuối|quả táo|trái dừa|quả dứa|chùm nho|quả ớt|củ cà rốt|bắp ngô|cây nấm|xương rồng|cây dừa|hoa sen|hoa hướng dương|cây thông|ngôi nhà|cái cầu|ngọn núi|ngôi sao|mặt trời|mặt trăng|cầu vồng|đám mây|tia chớp|mưa|người tuyết|núi lửa|hòn đảo|con thuyền|máy bay|tàu hoả|xe đạp|xe máy|xe tăng|xe cứu hoả|tên lửa|khinh khí cầu|trực thăng|cái ô|cái kéo|cái búa|cái thang|chìa khoá|ổ khoá|cái nồi|cái chảo|đôi đũa|cái quạt|bóng đèn|đồng hồ|điện thoại|máy tính|tivi|cái bàn|cái ghế|cái giường|cái mũ|đôi giày|đôi dép|cái kính|cái bút|quyển sách|cặp sách|đàn guitar|cái trống|quả bóng|cánh diều|bong bóng|con diều|cái kem|bánh kem|bánh mì|tô phở|ly trà sữa|trái tim|vương miện|thanh kiếm|cung tên|cái khiên|kho báu|cướp biển|người máy|con ma|người nhện|siêu nhân|nàng tiên cá|công chúa|chú hề|bác sĩ|cảnh sát|câu cá|đá bóng|bơi lội|ngủ gật|khóc nhè|răng sún|râu quai nón`.split('|');
const bo = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const gon = (s) => bo(s).replace(/^(con|cai|qua|trai|cay|hoa|bong|doi|dan|cu|quyen|canh) (?=\S)/, ''); // "mèo" cũng như "con mèo"
function lech(a, b) { // số chữ gõ sai, quá 1 thì thôi khỏi đếm kỹ
  if (Math.abs(a.length - b.length) > 1) return 9; let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length];
}
const coTu = (s, w) => ` ${bo(s)} `.includes(` ${w} `);
const X = () => T.X, ghe = (r, i) => r.ng.find((n) => n.i === i);

T.batDau = (r, t) => {
  const that = X().tron(X().that(r)).map((n) => n.i), d = r.d; d.hang = that.length < 2 ? Array(5).fill(-1) : Array.from({ length: Math.max(1, Math.ceil(4 / that.length)) }, () => that).flat(); if (that.length === 2) d.hang.push(-1);
  Object.assign(d, { luot: -1, da: new Set(), mot: that.length < 2, trung: {} }); sang(r, t);
};
function sang(r, t) { // tới lượt người kế
  const d = r.d; do d.luot++; while (d.luot < d.hang.length && d.hang[d.luot] >= 0 && !(ghe(r, d.hang[d.luot]) && X().coMat(ghe(r, d.hang[d.luot]))));
  if (d.luot >= d.hang.length) return xong(r);
  Object.assign(d, { ve: d.hang[d.luot], net: [], so: 0, trung: {}, goi: [], tu: '', w: [] });
  if (d.ve < 0) { const co = Object.keys(HINH).filter((w) => !d.da.has(w)); d.may = { net: HINH[d.tu = X().ngau(co)](), j: 0, at: t + 900 }; d.da.add(d.tu); return veDi(r, t); }
  while (d.w.length < 3) { const w = X().ngau(TU); if (!d.w.includes(w) && !d.da.has(w)) d.w.push(w); } d.b = 'chon'; r.het = t + CHON; X().gui(r);
}
function veDi(r, t) { r.d.b = 've'; r.d.dau = t; r.het = t + VE; X().gui(r); }
function lo(r, t) { r.d.b = 'lo'; r.het = t + LO; X().gui(r); }
function xong(r) {
  const ds = [...r.ng].sort((a, b) => b.diem - a.diem), nhat = ds[0]; X().ket(r, ds.map((n, i) => [n, !n.diem ? -1 : r.d.mot ? (n.diem >= 200 ? 1 : 2) : i === 0 ? 0 : i === 1 ? 1 : 2, `${n.diem} điểm`]), nhat && nhat.diem ? (r.d.mot ? `Bạn đoán được ${nhat.diem} điểm từ tranh của Ông Đồ` : `${nhat.ten} là hoạ sĩ nhí của chợ!`) : 'Chưa ai ghi điểm, chơi ván nữa nhé');
}
const conDoan = (r) => X().that(r).filter((n) => n.i !== r.d.ve && r.d.trung[n.i] === undefined && X().coMat(n));
T.tick = (r, t) => {
  const d = r.d; if (d.b === 'chon') { if (t >= r.het || !ghe(r, d.ve)) { if (!ghe(r, d.ve)) return sang(r, t); d.tu = d.w[0]; d.da.add(d.tu); veDi(r, t); } return; }
  if (d.b === 'lo') { if (t >= r.het) sang(r, t); return; }
  if (d.ve < 0 && t >= d.may.at && d.may.j < d.may.net.length) { d.may.at = t + 60; const [c, w, p] = d.may.net[d.may.j], k = d.may.k || 0, q = p.slice(k, k + 10); X().bao(r, { a: 'net', c, w, p: q, n: k ? 0 : 1 }); if (k) d.net.at(-1)[2].push(...q); else d.net.push([c, w, [...q]]); if (k + 10 >= p.length) { d.may.j++; d.may.k = 0; d.may.at = t + 420; } else d.may.k = k + 10; }
  const u = (t - d.dau) / VE, chu = [...d.tu].map((c, i) => (c === ' ' ? -1 : i)).filter((i) => i >= 0), can = u > .8 ? Math.min(3, Math.floor(chu.length / 3)) : u > .6 ? Math.min(2, Math.floor(chu.length / 3)) : u > .4 ? 1 : 0;
  if (d.goi.length < can) { d.goi.push(X().ngau(chu.filter((i) => !d.goi.includes(i)))); X().gui(r); }
  if (t >= r.het || !conDoan(r).length) lo(r, t);
};
T.chat = (r, n, s, t) => { // vừa là chat, vừa là chỗ gõ đáp án
  const d = r.d; if (d.b !== 've') return null; if (n.i === d.ve || d.trung[n.i] !== undefined) { return coTu(s, gon(d.tu)) ? (X().bao(r, { a: 'nhac', s: 'Đừng nói lộ đáp án nhé!' }, (x) => x === n), true) : { kenh: 'biet', loc: (x) => x.i === d.ve || d.trung[x.i] !== undefined }; }
  const a = gon(s), b = gon(d.tu); if (a === b || bo(s) === bo(d.tu)) {
    const v = Math.round(40 + 60 * Math.max(0, r.het - t) / VE) + (Object.keys(d.trung).length ? 0 : 15); d.trung[n.i] = v; n.diem += v; const ve = ghe(r, d.ve); if (ve) ve.diem += 25; X().bao(r, { a: 'dung', i: n.i, v }); X().gui(r); return true;
  }
  if (coTu(s, b) || (b.length > 3 && lech(a, b) <= 1) || (bo(d.tu).length > 4 && lech(bo(s), bo(d.tu)) <= 1)) { X().bao(r, { a: 'nhac', s: `"${s}" gần đúng rồi!` }, (x) => x === n); return true; } return null;
};
T.lenh = (r, n, m, t) => {
  const d = r.d; if (n.i !== d.ve) return; if (m.a === 'chon') { if (d.b === 'chon' && d.w.includes(m.w)) { d.tu = m.w; d.da.add(d.tu); veDi(r, t); } return; }
  if (d.b !== 've') return; const khac = (x) => x !== n;
  if (m.a === 'net') {
    const p = m.p; if (!Array.isArray(p) || !p.length || p.length > 240 || p.length % 2 || !p.every((v) => Number.isInteger(v) && v >= -20 && v <= 820) || d.so + p.length > NET_MAX) return; d.so += p.length;
    const c = Number.isInteger(m.c) ? Math.max(0, Math.min(15, m.c)) : 0, w = Number.isInteger(m.w) ? Math.max(2, Math.min(60, m.w)) : 6; if (m.n || !d.net.length) d.net.push([c, w, [...p]]); else d.net.at(-1)[2].push(...p); X().bao(r, { a: 'net', c, w, p, n: m.n ? 1 : 0 }, khac);
  } else if (m.a === 'xoa') { d.net = []; X().bao(r, { a: 'net0', net: [] }, khac); } else if (m.a === 'lui') { d.net.pop(); X().bao(r, { a: 'net0', net: d.net }); }
};
T.vao = (r, n) => X().bao(r, { a: 'net0', net: r.d.net }, (x) => x === n); // vào giữa chừng hay tải lại trang: gửi lại cả bức tranh
T.giuaVan = (r, n) => { if (!r.d.mot) r.d.hang.push(n.i); else { r.d.mot = false; r.d.hang.push(n.i, ...X().that(r).filter((x) => x !== n).map((x) => x.i)); } };
T.roi = (r, n) => { if (r.d.ve === n.i && r.d.b !== 'lo') { if (r.d.tu) lo(r, Date.now()); else sang(r, Date.now()); } };
T.xem = (r, n) => {
  const d = r.d, biet = n.i === d.ve || d.b === 'lo' || d.trung[n.i] !== undefined;
  return { b: d.b, luot: d.luot, tong: d.hang.length, ve: d.ve, w: n.i === d.ve && d.b === 'chon' ? d.w : undefined, tu: d.tu && biet ? d.tu : '', o: d.tu ? [...d.tu].map((c, i) => (c === ' ' ? ' ' : biet || d.goi.includes(i) ? c : '_')).join('') : '', tr: Object.entries(d.trung).map(([i, v]) => [+i, v]) };
};
T.bo = bo; T.gon = gon; T.TU = TU;
module.exports = T;
