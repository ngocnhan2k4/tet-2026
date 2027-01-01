'use strict';
// SẠP BẮN CÁ CỦA ÔNG CƯỜNG: 6 ghế bắn chung một bể. Đạn bao nhiêu trừ bấy nhiêu, hạ được con nào thì ăn đạn × hệ số con đó.
// Máy người chơi tự vẽ đạn bay và báo trúng con nào; hạ được hay không do server quay: xác suất = RTP / hệ số.
// Con nào cũng hoàn vốn trung bình như nhau nên có báo gian "trúng" cũng không lợi hơn. Đạn chưa trúng ai thì được trả lại.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { S, now, toast, toastAll, toastZone, inZone, pay, fmt, playing, send, players } = core;
const C = S.BANCA;

const IDLE = 150000; // bể đầy mà ngồi không bắn lâu chừng này thì nhường ghế
const LIFE = 8000; // đạn sống lâu nhất (ms), quá thì trả tiền lại
const RATE = 8, BURST = 5, MAX_LIVE = 25; // tốc độ bắn: 8 viên/giây, tối đa 25 viên cùng lúc
const NEN = C.RTP - C.JACKPOT - C.SIEU; // phần hoàn vốn ăn ngay khi hạ cá, còn lại nằm ở Hũ Thần Tài và bình Siêu Pháo
const FULL = 22; // số cá trong bể
const BOSSES = C.FISH.map((f, i) => (f.boss ? i : -1)).filter((i) => i >= 0);
let seats = Array(C.SEATS).fill(null); // { p, live: Map(id đạn → { bet, at }), tok, tokAt, ang, bet }
let fish = new Map(), nextId = 1, spawnAt = 0, bossAt = 0, lastBoss = -1, nhomCu = -1, tideAt = 0, iceEnd = 0, pot = C.JP_SEED, callAt = 0, potDirty = false, scene = 0;
let may = Array(C.SEATS).fill(null), mayAt = 0; // bạn máy: { ten, lv, ban: lúc bắn viên tới, ha: lúc hạ con tới }
let noAt = 0; // lần tới báo bình năng lượng
let mua = null, muaAt = 0; // mưa lì xì: { at, ds: [[x, chờ, thời gian rơi]], by: mã người chơi → { p, co: Set, v } }
let raid = null, raidAt = 0, raidSay = 0; // trùm chung: { f, mau, dau, until, by: mã người chơi → { p, d } }
let nv = null, nvAt = 0; const ruong = new Map(); // nhiệm vụ cả bể đang chạy; rương đang chờ chọn: mã người chơi → { p, vals, until }
const gone = (f, t, slack = 0) => t > f.b + f.d + (f.fd || 0) + slack;
const gunX = (i) => (i + .5) * C.W / C.SEATS, GUN_Y = C.H - 20;

const seatOf = (p) => seats.findIndex((s) => s && s.p === p);
const MUC_MAY = [5, 10, 20, 50, 100].map((d) => C.BETS.indexOf(d * C.DV)); // mức đạn của bạn máy
const seated = () => seats.filter(Boolean);
const say = (msg, except) => { const str = JSON.stringify(Object.assign({ t: 'bn', now: now(), pot: Math.round(pot) }, msg)); for (const s of seated()) if (s.p !== except) send(s.p, str); };
const seatPub = () => seats.map((s, i) => (s ? { id: s.p.id, name: s.p.name, g: s.p.stats.sung || 0, d: s.p.stats.caKieu || 0, l: s.p.stats.caLinh || 0, c: s.p.stats.caCap || 0 } : may[i] ? { id: -1 - i, name: '🤖 ' + may[i].ten, g: 0, may: 1 } : null));

function add(k, t, o = {}) {
  const K = C.FISH[k], y0 = core.rnd(K.y ? K.y[0] : 70, K.y ? K.y[1] : C.H - 150);
  const f = { i: nextId++, k, dir: Math.random() < 0.5 ? 1 : -1, y0, y1: core.clamp(y0 + core.rnd(-90, 90), K.y ? K.y[0] : 60, K.y ? K.y[1] : C.H - 130), a: core.rnd(6, K.wave || 26), w: core.rnd(4, 9), ph: core.rnd(0, 6.28), b: t, d: Math.round(K.d * core.rnd(850, 1150)), ...o };
  for (const q of ['y0', 'y1', 'a', 'w', 'ph', 'or', 'ow', 'op']) if (f[q] !== undefined) f[q] = Math.round(f[q] * 100) / 100;
  fish.set(f.i, f); return f;
}
const randomKind = () => { let r = Math.random() * C.FISH.reduce((a, f) => a + f.w, 0); for (let i = 0; i < C.FISH.length; i++) { if (r < C.FISH[i].w) return i; r -= C.FISH[i].w; } return 0; };
// ĐỘI HÌNH: cả đàn trôi cùng tốc độ v (px/ms). xr = cách mũi đội hình bao xa về phía sau; o = bay vòng quanh tâm nếu có or
function place(born, t, v, dir, k, xr, y, o = {}) {
  const m = C.FISH[k].r * 2.2 + (o.or || 0);
  born.push(add(k, t + 3200 + Math.round((xr - m) / v), { dir, y0: y, y1: y, a: 0, w: 0, ph: 0, d: Math.round((C.W + 2 * m) / v), ...o }));
}
const CHU = { T: ['###', '.#.', '.#.', '.#.', '.#.'], Ế: ['###', '#..', '##.', '#..', '###'], 2: ['###', '..#', '###', '#..', '###'], 0: ['###', '#.#', '#.#', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'] };
const small = () => core.pick([0, 10]);
const FORMS = {
  hang(t, dir, out) { // ba hàng cá nhỏ
    const rows = [small(), core.pick([1, 12]), core.pick([3, 2])];
    rows.forEach((k, r) => { for (let c = 0; c < 8; c++) place(out, t, .066, dir, k, c * 43 + r * 13, 130 + r * 120, { a: 14, w: 6, ph: c * .7 }); });
  },
  vong(t, dir, out) { // vòng tròn, giữa là cá lì xì
    const k = core.pick([0, 10, 12]); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; place(out, t, .06, dir, k, 120 * (1 - Math.cos(a)), 250 + 120 * Math.sin(a)); }
    place(out, t, .06, dir, 6, 120, 250);
  },
  xoay(t, dir, out) { // hai vòng quay ngược chiều nhau, giữa là một con to
    const v = .05, big = core.pick([7, 13, 24, 28, 29]); place(out, t, v, dir, big, 170, 245);
    for (const [k, n, R, w] of [[small(), 9, 92, 13], [core.pick([1, 2, 12]), 14, 160, -10]]) for (let i = 0; i < n; i++) place(out, t, v, dir, k, 170, 245, { or: R, ow: w, op: i / n * 6.283 });
  },
  chu(t, dir, out) { // cá xếp chữ TẾT, hoặc năm mới
    const word = core.pick(['TẾT', '2027']), k = small(), z = 40, cols = word.length * 4 - 1;
    [...word].forEach((ch, n) => CHU[ch].forEach((row, y) => [...row].forEach((q, x) => { if (q === '#') { const c = n * 4 + x; place(out, t, .056, dir, k, (dir > 0 ? cols - 1 - c : c) * z, 150 + y * z); } })));
    if (word === 'TẾT') for (const [x, y] of [[4.3, -1], [5, -1.6], [5.7, -1], [6.5, -2]]) place(out, t, .056, dir, k, (dir > 0 ? cols - 1 - x : x) * z, 150 + y * z); // dấu mũ và dấu sắc
  },
  tim(t, dir, out) { // trái tim, giữa là cá lì xì
    const k = core.pick([3, 12]); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, x = 16 * Math.sin(a) ** 3, y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a); place(out, t, .056, dir, k, 160 + x * 9.6, 235 - y * 9.6); }
    place(out, t, .056, dir, 6, 160, 235);
  },
  doidau(t, dir, out) { // hai đoàn đi ngược chiều, cắt mặt nhau giữa bể
    [[dir, 140, core.pick([1, 2])], [-dir, 235, core.pick([12, 3])], [dir, 330, small()]].forEach(([d, y, k]) => { for (let c = 0; c < 9; c++) place(out, t, .06, d, k, c * 62, y, { a: 16, w: 7, ph: c * .6 }); });
  },
  rong(t, dir, out) { // rồng cá uốn lượn: cá rồng dẫn đầu, cả đàn nối đuôi theo đúng một đường
    const o = { a: 82, w: 11, ph: 0 }, k = core.pick([12, 3]); place(out, t, .058, dir, 29, 0, 245, o); for (let c = 0; c < 24; c++) place(out, t, .058, dir, c % 8 === 7 ? 6 : k, 78 + c * 36, 245, o);
  },
  hoamai(t, dir, out) { // bông mai năm cánh, nhuỵ là cá lì xì
    const k = core.pick([12, 40, 3]); for (let i = 0; i < 25; i++) { const a = i / 25 * Math.PI * 2 - Math.PI / 2, r = 72 + 66 * Math.abs(Math.cos(2.5 * (a + Math.PI / 2))); place(out, t, .054, dir, k, 160 + Math.cos(a) * r, 250 + Math.sin(a) * r); } place(out, t, .054, dir, 6, 160, 250);
  },
  muiten(t, dir, out) { // mũi tên bay như đàn chim: con to dẫn đầu, hai cánh xoè dần ra sau
    const k = core.pick([1, 12, 40]); place(out, t, .06, dir, core.pick([13, 17, 27]), 0, 245); for (let r = 1; r < 10; r++) for (const q of [-1, 1]) place(out, t, .06, dir, k, 24 + r * 34, 245 + q * r * 17);
  },
  longden(t, dir, out) { // lồng đèn: thân bầu, quai trên, tua dưới, lòng đèn là cá lì xì
    const k = core.pick([3, 12]), g = small(); for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; place(out, t, .055, dir, k, 150 + Math.cos(a) * 118, 230 + Math.sin(a) * 78); }
    for (const x of [96, 150, 204]) place(out, t, .055, dir, g, x, 126); for (const x of [120, 150, 180]) for (let r = 0; r < 3; r++) place(out, t, .055, dir, g, x, 330 + r * 26); for (const x of [104, 150, 196]) place(out, t, .055, dir, 6, x, 230);
  },
  duoimoi(t, dir, out) { // cá mập háu đói rượt cả đàn cá nhỏ: để nó kịp ăn no hay hạ sớm là tuỳ bạn
    const v = .05, mapDoi = C.FISH.findIndex((f) => f.sp === 'nuot'); for (let c = 0; c < 9; c++) for (let r = 0; r < 3; r++) place(out, t, v, dir, r === 1 ? 1 : small(), c * 40 + (r === 1 ? 20 : 0), 205 + r * 45, { a: 12, w: 9, ph: c * .6 + r }); place(out, t, v * 1.16, dir, mapDoi, 520, 250);
  },
  xoanoc(t, dir, out) { // đường xoắn ốc, giữa là một con to
    place(out, t, .052, dir, core.pick([7, 13, 41]), 170, 245); const k = small(); for (let i = 0; i < 26; i++) { const a = i * .55, r = 62 + i * 3.8; place(out, t, .052, dir, k, 170 + Math.cos(a) * r, 245 + Math.sin(a) * r); }
  },
  ruoc(t, dir, out) { // đám rước: trùm đi giữa, cá nhỏ hộ tống trước sau
    const v = .044, b = core.pick(BOSSES), y = C.FISH[b].y ? core.clamp(250, ...C.FISH[b].y) : 250; lastBoss = b; place(out, t, v, dir, b, 330, y); bossAt = Math.max(bossAt, t + 45000);
    const k = core.pick([1, 3, 12]); for (let c = 0; c < 12; c++) for (const q of [-1, 1]) place(out, t, v, dir, k, c * 60, y + q * 118, { a: 10, w: 9, ph: c * .5 });
  },
};
function tide(t, form = core.pick(Object.keys(FORMS))) { // một đội hình bơi qua bể, chiều nào cũng có
  const born = []; FORMS[form](t, Math.random() < .5 ? 1 : -1, born); return born;
}
// Sóng quét: cuốn sạch cá cũ, đổi cảnh bể rồi thả đội hình. Đạn đang bay tới con đã bị cuốn thì được trả lại như thường
function sweep(t) {
  fish.clear(); scene = (scene + 1 + Math.floor(Math.random() * (C.SCENES - 1))) % C.SCENES; tideAt = t + 150000 + Math.random() * 60000; spawnAt = t + 11000; bossAt = Math.max(bossAt, t + 20000);
  const born = tide(t); say({ scene, fish: born }); return born;
}
// trùm hiếm ra thì réo cả chợ vô bắn chung, mười phút réo một lần thôi cho khỏi phiền
function call(K, t) { if (t < callAt || K.x < 90 || !seated().length || seated().length >= C.SEATS) return; callAt = t + 600000; toastAll(`🐟 ${K.name} đang lượn ở sạp bắn cá ông Cường, ai rảnh vô bắn chung!`); }
// mỗi con một kiểu bơi: vọt rồi lướt, lộn vòng, quay đầu, trùm thì lượn giữa bể (đường đi tính ở S.fishPos). Chỉ đổi đường bơi, không đụng tới tỉ lệ ăn
const LON = new Set(['long', 'ro', 'chep', 'he', 'buom', 'kiem', 'duoi', 'map', 'caheo', 'mucong', 'cavang', 'sathu', 'thantien', 'capira', 'cachuon', 'cangu', 'kimlong', 'tre']);
function kieuBoi(f) {
  const K = C.FISH[f.k], u = Math.random(), giua = f.y0 + (f.y1 - f.y0) * .5; if (K.sp === 'raid' || K.sp === 'doi') return f; // đôi sam bơi sát nhau nên giữ đường thẳng
  if (K.boss || K.sp === 'nuot') f.di = [4, Math.round(core.rnd(70, 135)) * (Math.random() < .5 ? 1 : -1), 2 + Math.floor(Math.random() * 2)];
  else if ((K.y && K.y[0] >= 330) || K.sp) f.di = [1, .7, 2 + Math.floor(Math.random() * 3)]; // cua ốc bò đáy và cá đặc biệt: đi khúc nhanh khúc chậm
  else if (LON.has(K.id) && u < .42) f.di = [2, +core.rnd(.3, .7).toFixed(2), Math.round(core.rnd(34, 62)) * (giua > 240 ? -1 : 1)];
  else if (u < .66) f.di = [3, Math.round(core.rnd(40, 90)) * (giua > 240 ? -1 : 1)];
  else f.di = [1, +core.rnd(.7, .9).toFixed(2), 3 + Math.floor(Math.random() * 3)];
  return f;
}
function spawn(t, k = randomKind()) {
  const one = kieuBoi(add(k, t)), out = [one];
  if (C.FISH[k].sp === 'doi') { const K = C.FISH[k], q = add(k, t + Math.round(one.d * K.r * 1.75 / (C.W + K.r * 4.4)), { dir: one.dir, y0: one.y0, y1: one.y1, a: one.a, w: one.w, ph: one.ph, d: one.d, di: one.di }); q.ban = one.i; one.ban = q.i; out.push(q); } // sam đi đâu cũng có đôi
  if (C.FISH[k].school) for (let n = 2 + Math.floor(Math.random() * 3), j = 1; j <= n; j++) out.push(add(k, t + j * 420, { dir: one.dir, y0: one.y0 + (j % 2 ? 22 : -22), y1: one.y1 + (j % 2 ? 22 : -22), a: one.a, w: one.w, ph: one.ph, d: one.d, di: one.di })); // đi cả đàn
  return out;
}
// TRÙM ĐI CHUNG: cả nhóm vào cùng lúc, cùng kiểu bơi, cách đều nhau thành một hàng
function nhomTrum(t, n) {
  const ids = C.NHOM.DS[n][1].map((id) => C.FISH.findIndex((f) => f.id === id)), N = ids.length, gap = [0, 0, 270, 262, 222][N], dau = kieuBoi(add(ids[0], t)), x0 = -(N - 1) / 2; dau.di[1] = Math.round(dau.di[1] * .5); lastBoss = ids[0];
  return ids.map((k, i) => { const K = C.FISH[k], y = core.clamp(Math.round(dau.y0) + (i % 2 ? 34 : 0), K.y[0], K.y[1]), f = i ? add(k, t, { dir: dau.dir, d: dau.d, a: Math.min(dau.a, 14), w: dau.w, ph: dau.ph, di: dau.di }) : dau; f.y0 = y; f.y1 = core.clamp(Math.round(dau.y1) + (i % 2 ? 34 : 0), K.y[0], K.y[1]); f.a = Math.min(f.a, 14); f.ox = Math.round((x0 + i) * gap * -dau.dir); f.om = Math.round(-x0 * gap); return f; });
}
function fill(t) { // bể trống mà có người mới ngồi: thả sẵn cá đang bơi dở
  fish.clear(); may.fill(null); mayAt = t + 9000; bossAt = t + 25000; spawnAt = t + 800; tideAt = t + 90000; iceEnd = 0; nv = null; nvAt = Math.max(nvAt, t + 15000); raid = null; raidAt = Math.max(raidAt, t + C.RAID.DAU); mua = null; muaAt = Math.max(muaAt, t + C.MUA.DAU); // đứng dậy ngồi lại không làm trò phát phiếu tới sớm hơn
  while (fish.size < FULL) for (const f of spawn(t)) f.b -= Math.round(f.d * core.rnd(0.1, 0.6));
}

function sit(p, m) {
  if (!playing()) return;
  if (!inZone(p, 'banca')) return toast(p, 'Tới sạp bắn cá của ông Cường mới bắn được!');
  const t = now(); let i = seatOf(p);
  const want = m && Number.isInteger(m.i) && m.i >= 0 && m.i < C.SEATS && !seats[m.i] ? m.i : -1;
  if (want >= 0) may[want] = null;
  if (i >= 0 && want >= 0) { seats[want] = seats[i]; seats[i] = null; i = want; say({ seats: seatPub() }, p); } // dời ghế, đạn đang bay vẫn tính
  if (i < 0) {
    i = want >= 0 ? want : seats.findIndex((s, q) => !s && !may[q]); if (i < 0) i = seats.findIndex((s) => !s); if (i < 0) return toast(p, `Bể đang đủ ${C.SEATS} người, chờ xíu nhé!`);
    if (!seated().length) fill(t);
    may[i] = null; seats[i] = { p, live: new Map(), last: t, xu: 0 };
    say({ seats: seatPub() }, p);
  }
  send(p, { t: 'bn', now: t, pot: Math.round(pot), hu: huPub(), scene, xu: conXu(seats[i]), open: i, seats: seatPub(), fish: [...fish.values()], nv: nvPub(t), thi: thiPub(p), raid: raidPub(t), ...(trongDen > now() ? { trong: trongDen - now() } : {}), ...(mua ? { mua: { at: mua.at, ds: mua.ds, co: [...((mua.by.get(p.token) || {}).co || [])] } } : {}) });
}
const freeVal = (s) => (s.free || 0) * (s.fbet || 0); // đạn miễn phí còn lại quy ra tiền: đã tính đủ vào hệ số con cá nên không ai lời hơn khi đứng dậy sớm
// XU ÔNG CƯỜNG: C.XU xu chợ đổi 1 xu của sạp, mỗi xu bắn được C.DIEM điểm, đổi về đúng giá đó. s.xu là phần xu chợ người đó đã đem đổi; tiền vẫn nằm nguyên trong p.money nên rớt mạng hay
// máy chủ khởi động lại cũng không mất đồng nào. Bắn thì trừ cả hai, ăn thì cộng cả hai; đứng dậy là coi như đổi hết về xu chợ
const conXu = (s) => (s.xu = Math.max(0, Math.min(s.xu, s.p.money)));
const cong = (s, n) => { s.p.money += n; s.xu += n; };
const tra = (s, n) => { if (conXu(s) < n || !pay(s.p, n)) return false; s.xu -= n; return true; };
const quayXu = (p, m) => { // mua: n xu chợ, tròn xu ông Cường; n = 0 là đổi hết về
  const s = seats[seatOf(p)]; if (!s || !m || !Number.isSafeInteger(m.n) || m.n < 0) return; conXu(s);
  if (!m.n) { if (!s.xu) return toast(p, 'Bạn chưa có xu ông Cường để đổi'); const n = s.xu; s.xu = 0; toast(p, `🪙 Ông Cường đổi lại ${fmt(n)} chợ cho bạn`); }
  else { if (m.n % C.XU) return; if (m.n > p.money - s.xu) return toast(p, 'Không đủ xu chợ để mua chừng đó'); s.xu += m.n; }
  send(p, { t: 'bn', now: now(), xu: s.xu });
};
const refund = (s) => { for (const b of s.live.values()) cong(s, b.bet); cong(s, freeVal(s)); s.free = 0; s.live.clear(); };
function leave(p) {
  const i = seatOf(p); if (i < 0) return;
  const s = seats[i]; refund(s); if (conXu(s)) toast(p, `🪙 Ông Cường đổi lại ${fmt(s.xu)} chợ cho bạn`); seats[i] = null;
  say({ seats: seatPub() }); send(p, { t: 'bn', now: now(), close: 1 });
}
// nhịp bắn và giờ nạp vũ khí đi theo người chơi, không theo ghế: đứng dậy ngồi lại không được làm mới
const rate = (p, t) => p.bn || (p.bn = { tok: BURST, tokAt: t, skillAt: 0 });
function shot(p, m, t = now()) {
  const i = seatOf(p), s = seats[i]; if (!s || !playing()) return;
  const no = (txt) => { send(p, { t: 'bn', now: t, no: m.b }); if (txt) toast(p, txt); };
  if (!Number.isInteger(m.b) || s.live.has(m.b) || !core.isNum(m.a) || !C.BETS.includes(m.bet)) return no();
  const free = s.free > 0, bet = free ? s.fbet : m.bet; // còn đạn miễn phí thì bắn đạn đó trước, đúng mức đạn lúc hạ cá
  const r = rate(p, t); r.tok = Math.min(BURST, r.tok + Math.max(0, t - r.tokAt) / 1000 * RATE); r.tokAt = t;
  if (r.tok < 1 || s.live.size >= MAX_LIVE) return no();
  if (free) { s.free--; if (!s.free) send(p, { t: 'bn', now: t, dan: 0 }); } else if (!tra(s, bet)) return no('Hết xu ông Cường rồi! Ghé quầy mua thêm hoặc giảm mức đạn nhé.');
  s.last = t; r.tok--; s.live.set(m.b, { bet, at: t });
  if (!s.counted) { s.counted = true; p.stats.games++; }
  say({ shot: [i, Math.round(core.clamp(m.a, -1.5, 1.5) * 1000) / 1000, C.BETS.indexOf(bet)] }, p);
}
function lenNac(p, f) { // cá chép vượt Vũ Môn: trúng thì ăn hệ số của nấc này rồi lên nấc sau, chỉ nấc cuối mới chịu đi
  const N = C.FISH[f.k].nac; if (!N) return false; f.n = (f.n || 0) + 1; if (f.n < N.length) return true;
  p.stats.caHoaRong++; P.checkAch(p); toastAll(`🐲 ${p.name} đưa cá chép vượt Vũ Môn hoá rồng ở sạp bắn cá!`, 'big'); return false;
}
function hit(p, m, t = now()) {
  const i = seatOf(p), s = seats[i], b = s && s.live.get(m.b); if (!b) return;
  s.live.delete(m.b);
  const f = fish.get(m.f);
  if (!f || t < f.b || gone(f, t, 500)) { cong(s, b.bet); return; } // cá vừa bị người khác hạ: trả lại đạn
  const K = C.FISH[f.k];
  // cá nổ, sứa điện: hạ được là ăn luôn cả đám bị lây, nên khó hạ tương ứng (vẫn hoàn vốn như nhau)
  const sp = f.vua ? 'vua' : K.sp, chain = sp === 'no' || sp === 'set' || sp === 'vua' || sp === 'khoan' || sp === 'xoay' || sp === 'lien3', caught = chain ? around(f, sp, t, i) : [];
  const HX = S.bnHe(f, t), total = HX + caught.reduce((a, q) => a + C.FISH[q.k].x, 0);
  jackpot(p, i, b.bet); tranDanh(p, f, 1);
  if (sp === 'raid') { const x = rutNho(K), win = x * b.bet; board.add('banca', b.bet, win); if (win) { cong(s, win); say({ roi: { f: f.i, s: i, win } }); tickets(p, x, b.bet); } P.seasonNet(p, win - b.bet); return danhRaid(p, 1, t); }
  // trùm nhả ngọc (drip): mỗi phát trúng có thể rơi ngay một món nhỏ, phần đó trừ bớt vào cơ hội hạ nên hoàn vốn vẫn y như con khác
  const r = Math.random(), kill = (NEN - (K.drip ? K.drip[0] * K.drip[1] : 0)) / total;
  if (r >= kill) {
    const win = K.drip && r < kill + K.drip[1] ? K.drip[0] * b.bet : 0; board.add('banca', b.bet, win);
    if (win) { cong(s, win); say({ roi: { f: f.i, s: i, win } }); } return P.seasonNet(p, win - b.bet);
  }
  const nap = sp === 'nap' ? K.nap : 0, x = caught.length ? total : K.xs ? core.pick(K.xs) : HX, win = b.bet * (x - nap), net = win - b.bet; // nap: phần thưởng đổ vào bình Siêu Pháo thay vì trả tiền
  if (nap) { p.stats.caNo = Math.round(((p.stats.caNo || 0) + nap * b.bet) * 10) / 10; send(p, { t: 'bn', now: t, nap: C.BETS.indexOf(b.bet) }); }
  board.add('banca', b.bet, win); cong(s, win); P.seasonNet(p, net);
  if (sp === 'dan') { cong(s, freeVal(s) - K.free * b.bet); s.free = K.free; s.fbet = b.bet; send(p, { t: 'bn', now: t, dan: K.free, db: C.BETS.indexOf(b.bet) }); } // một phần thưởng là đạn; đạn miễn phí cũ quy ra tiền
  if (chain) { const at = S.fishPos(f, t); say({ fx: { k: sp, s: i, x: Math.round(at.x), y: Math.round(at.y), ids: caught.map((q) => q.i), ...(sp === 'lien3' ? { pts: caught.pts, lan: caught.lan } : {}) } }); }
  const fr = sp === 'dan' ? K.free : 0, xt = x - nap; if (lenNac(p, f)) say({ nac: { f: f.i, n: f.n, s: i, win, x } }); else { fish.delete(f.i); say({ die: f.i, by: i, win: win - fr * b.bet, x: xt - fr }); }
  for (const q of caught) { fish.delete(q.i); say({ die: q.i, by: i, win: 0, x: C.FISH[q.k].x }); }
  collect(p, [f.k, ...caught.map((q) => q.k)], [win - fr * b.bet]); tickets(p, x - nap, b.bet);
  celebrate(p, K, x, win, net, 1 + caught.length);
  if (sp === 'de') deCon(f, t); else if (sp === 'doi') samLe(f); tranXet(p, f, t);
  if (K.sp === 'bang') freeze(t); else if (K.sp === 'trong') danhTrong(p);
}
// BA HŨ PHIẾU: viên nào trúng cá cũng góp một chút phiếu. Mỗi hũ có một mức nổ rút sẵn, ai góp viên làm đầy thì ăn cả hũ
const huMoi = (k) => ({ v: C.HU[k].bat, no: core.rnd(C.HU[k].tu, C.HU[k].den) }); let hu = C.HU.map((_, k) => huMoi(k)), huCu = '';
const huPub = () => hu.map((q) => Math.floor(q.v));
function huPhieu(p, i, v) {
  hu.forEach((q, k) => {
    q.v += C.HU[k].gop * v; if (q.v < q.no) return; const ve = Math.floor(q.v); hu[k] = huMoi(k); potDirty = true; themVe(p, ve); say({ huNo: { k, s: i, ve }, hu: huPub() });
    if (k) core.khoe(p, 'ca', `Nổ Hũ ${C.HU[k].n}, được ${ve.toLocaleString('vi-VN')} phiếu`);
    if (k) toastAll(`🏺 ${p.name} làm nổ Hũ ${C.HU[k].n} ở sạp bắn cá, được ${ve.toLocaleString('vi-VN')} phiếu!`, k === 2 ? 'big' : undefined);
  });
}
// Hũ Thần Tài: mỗi viên đạn trúng cá góp vào hũ 2% tiền đạn, và có cơ may nổ đúng bằng (2% tiền đạn / tiền trong hũ),
// nên trung bình ai cũng được lại đúng phần mình góp, hũ to hay nhỏ cũng vậy
function jackpot(p, i, bet, muc = bet) {
  huPhieu(p, i, S.bnVe(muc) * bet / muc);
  const add = C.JACKPOT * bet; p.stats.caNo = Math.round(((p.stats.caNo || 0) + C.SIEU * bet) * 10) / 10; /* giữ một số lẻ: đạn 1 điểm chỉ cất 0,6 xu, làm tròn là lệch */
  potDirty = true;
  if (!(Math.random() > 1 - add / pot)) { pot += add; return; }
  const win = Math.round(pot); pot = C.JP_SEED; cong(seats[i], win); P.seasonNet(p, win); board.add('banca', 0, win);
  if (win - bet > p.stats.bestWin) p.stats.bestWin = win - bet;
  if (win - bet >= 300000) P.track(p, 'big_win');
  say({ jp: { s: i, win } }); board.result('banca', `Nổ hũ ${fmt(win)}`);
  core.khoe(p, 'ca', `Nổ Hũ Thần Tài ${fmt(win)} chợ`);
  toastAll(`🏮 NỔ HŨ! ${p.name} trúng Hũ Thần Tài ${fmt(win)} chợ ở sạp bắn cá!`, 'big');
}
// HỘI THI: mỗi giờ lúc rưỡi, trong 5 phút ai hạ được nhiều cá nhất. Điểm giữ theo người nên đứng dậy ngồi lại không mất
let thi = null, thiAt = 0; // { by: mã người chơi → { p, d }, moi: có điểm mới chưa báo }
const thiXep = () => [...thi.by.values()].sort((a, b) => b.d - a.d);
const thiPub = (p) => { if (!thi) return null; const x = thiXep(), i = x.findIndex((q) => q.p === p); return { left: S.bnThi(core.time()), top: x.slice(0, 3).map((q) => [q.p.name, q.d]), me: i < 0 ? 0 : x[i].d, hang: i + 1, n: x.length }; };
function thiDiem(p, x) { if (!thi || !S.bnThi(core.time())) return; const q = thi.by.get(p.token) || { p, d: 0 }; q.p = p; q.d += Math.min(C.THI.TRAN, Math.max(1, Math.round(x))); thi.by.set(p.token, q); thi.moi = 1; }
function thiTick(t) {
  const on = S.bnThi(core.time()) > 0;
  if (on && !thi) { thi = { by: new Map(), moi: 0 }; for (const s of seated()) send(s.p, { t: 'bn', now: t, thi: thiPub(s.p), thiMo: 1 }); toastAll(`🏆 Hội thi bắn cá bắt đầu! ${C.THI.MS / 60000} phút, ai hạ nhiều cá nhất ở sạp ông Cường?`); return; }
  if (thi && !on) return thiXong(t);
  if (thi && thi.moi && t - thiAt > 900) { thiAt = t; thi.moi = 0; for (const s of seated()) send(s.p, { t: 'bn', now: t, thi: thiPub(s.p) }); }
}
function thiXong(t) {
  const x = thiXep(), du = x.filter((q) => q.d >= C.THI.MOC[0][0]), top = x.slice(0, 3).map((q) => [q.p.name, q.d]); thi = null;
  for (const q of du) {
    const h = du.indexOf(q), moc = C.THI.MOC.filter(([d]) => q.d >= d).pop()[1], v = moc + (du.length > 1 ? C.THI.HANG[h] || 0 : 0), p = q.p; q.ve = v; themVe(p, v); if (du.length > 1 && !h) p.stats.caThi++; P.checkAch(p);
    toast(p, `🏆 Hội thi bắn cá: ${q.d} điểm, hạng ${h + 1}. Thưởng ${v} phiếu quà!`, 'win');
  }
  for (const s of seated()) { const q = x.find((k) => k.p === s.p); send(s.p, { t: 'bn', now: t, thi: null, thiXong: { top, me: q ? q.d : 0, hang: q ? x.indexOf(q) + 1 : 0, ve: q && q.ve || 0 } }); }
  if (du.length > 1) toastAll(`🏆 ${du[0].p.name} vô địch hội thi bắn cá với ${du[0].d} điểm!`, 'big');
}
/* SĂN TRÙM CHUNG: Thuồng Luồng ba đầu đứng giữa bể, cả bàn cùng rút thanh máu. Tiền rơi ngay từng viên nên hoàn vốn y như bắn con khác;
   hạ được trong giờ thì ai góp sức cũng có phiếu, chia theo công. */
const rutNho = (K) => { let r = Math.random(); for (const [x, q] of K.nho) { if (r < q) return x; r -= q; } return 0; };
const raidPub = (t) => (raid ? { i: raid.f.i, k: raid.f.k, mau: Math.max(0, Math.ceil(raid.mau)), dau: raid.dau, left: Math.max(0, raid.until - t) } : null);
const TRUM = C.FISH.map((f, i) => (f.sp === 'raid' ? i : -1)).filter((i) => i >= 0); let trumKe = 0; // các trùm chung thay phiên nhau
function raidMo(t = now()) {
  const R = C.RAID, k = TRUM[trumKe++ % TRUM.length], dau = R.MAU + R.THEM * (Math.max(1, seated().length) - 1), f = add(k, t, { dir: 1, d: R.MS + 9000 });
  raid = { f, mau: dau, dau, until: t + R.MS, by: new Map(), moi: 0 }; bossAt = Math.max(bossAt, raid.until + 9000); tideAt = Math.max(tideAt, raid.until + 16000); nvAt = Math.max(nvAt, raid.until + 12000);
  say({ add: [f], raid: raidPub(t), raidMo: 1 }); if (t >= callAt && seated().length < C.SEATS) { callAt = t + 600000; toastAll(`${C.FISH[k].bt} ${C.FISH[k].name} trồi lên ở sạp bắn cá ông Cường! Vô đánh chung lấy phiếu quà!`); }
}
function danhRaid(p, d, t) { if (!raid) return; const q = raid.by.get(p.token) || { p, d: 0 }; q.p = p; q.d += Math.min(d, raid.mau); raid.by.set(p.token, q); raid.mau -= d; raid.moi = 1; if (raid.mau <= 1e-6) raidXong(t, true); }
function raidXong(t, won) {
  const R = C.RAID, o = raid, x = [...o.by.values()].sort((a, b) => b.d - a.d), du = x.filter((q) => q.d >= 5), all = du.reduce((a, q) => a + q.d, 0) || 1; raid = null; raidAt = t + core.rnd(...R.NGHI); fish.delete(o.f.i); say({ raid: null, die: o.f.i, by: -1, win: 0, x: 0 });
  for (const q of du) { const p = q.p, v = won ? R.VE + Math.round(R.CHIA * du.length * q.d / all) : R.AN_UI; q.ve = v; themVe(p, v); if (won) { p.stats.caRaid++; collect(p, [o.f.k]); P.checkAch(p); core.khoe(p, 'ca', `Hạ trùm ${C.FISH[o.f.k].name}${du.length > 1 ? ` cùng ${du.length - 1} người` : ''}`); } }
  const top = x.slice(0, 3).map((q) => [q.p.name, Math.round(q.d / o.dau * 100)]); for (const s of seated()) { const q = x.find((z) => z.p === s.p); send(s.p, { t: 'bn', now: t, raidXong: { k: o.f.k, won: won ? 1 : 0, top, ve: q && q.ve || 0 } }); }
  if (won) toastAll(`${C.FISH[o.f.k].bt} ${du.map((q) => q.p.name).slice(0, 4).join(', ')} đã hạ ${C.FISH[o.f.k].name} ở sạp bắn cá!`, 'big');
}
function raidTick(t) {
  if (raid) { if (t >= raid.until) raidXong(t, false); else if (raid.moi && t - raidSay > 220) { raidSay = t; raid.moi = 0; say({ raid: raidPub(t) }); } return; }
  if (t >= raidAt && !nv && t >= iceEnd && t >= spawnAt && ![...fish.values()].some((f) => C.FISH[f.k].boss)) raidMo(t);
}
// PHIẾU QUÀ: như máy ngoài siêu thị nhả phiếu, đổi quà ở quầy. Chỉ lấy đồ để khoe, không đổi ra tiền
let trongDen = 0; // trống đồng đang vang tới lúc này
function danhTrong(p) { trongDen = now() + C.TRONG.MS; say({ trong: C.TRONG.MS, ten: p.name }); }
function tickets(p, x, bet) {
  const n = Math.max(1, Math.round(x * S.bnVe(bet) * (S.bnVang(core.time()) ? C.VANG.X : 1) * (now() < trongDen ? C.TRONG.X : 1))), d = P.ensureDay(p); p.stats.caVe += n; p.stats.caVeAll += n; d.ca = (d.ca || 0) + n; congTuan(p, n); thiDiem(p, x); nhatNgoc(p, n); lenCap(p);
}
core.sangTuan = () => tuanTick();
// BẢNG VÀNG HÔM NAY: mỗi người một cú ăn hệ số cao nhất trong ngày; nửa đêm trao phiếu ba người đầu. Lưu chung với hũ
let bang = { d: '', ds: [], qua: null }; const soNgay = (d) => +d.replace(/-/g, '');
function ngayTick() {
  const d = S.vnDay(core.time()); if (bang.d === d) return; const cu = bang; bang = { d, ds: [], qua: cu.ds[0] ? { n: cu.ds[0].n, k: cu.ds[0].k, x: cu.ds[0].x } : null }; potDirty = true; if (!cu.d || cu.d > d || !cu.ds.length) return;
  const m = soNgay(cu.d), top = cu.ds.slice(0, C.NGAY.length); top.forEach((q, i) => { const p = players.get(q.i); if (!p || p.stats.caNgay >= m) return; p.stats.caNgay = m; /* mỗi ngày chỉ nhận một lần, máy chủ có sập cũng không trao lại */ p.stats.caVe += C.NGAY[i]; p.stats.caVeAll += C.NGAY[i]; lenCap(p); if (p.ws) toast(p, `👑 Cú ăn ×${q.x} hôm qua đứng hạng ${i + 1} Bảng vàng sạp bắn cá, thưởng ${C.NGAY[i]} phiếu!`, 'big'); else p.stats.caNgayH = i + 1; });
  toastAll(`👑 Bảng vàng bắn cá hôm qua: ${top.map((q, i) => `${['🥇', '🥈', '🥉'][i]} ${q.n} ×${q.x}`).join(' ')}. Ngày mới, bảng trống trơn, ai mở hàng nào!`, 'big');
}
function ghiBang(p, k, x, win) {
  if (!p.username || x < 10) return; ngayTick(); const cu = bang.ds.find((q) => q.i === p.id), dau = bang.ds[0], pha = !dau || x > dau.x; if (cu && (x < cu.x || (x === cu.x && win <= cu.w))) return;
  if (cu) Object.assign(cu, { n: p.name, k, x, w: win }); else bang.ds.push({ i: p.id, n: p.name, k, x, w: win }); bang.ds.sort((a, b) => b.x - a.x || b.w - a.w); bang.ds.length = Math.min(bang.ds.length, 10); potDirty = true;
  if (pha && x >= 50) say({ kl: { n: p.name, k, x } });
}
function chao(p) { const g = p.stats.caNgayH; if (g) { p.stats.caNgayH = 0; if (C.NGAY[g - 1]) toast(p, `👑 Lúc bạn vắng: bạn hạng ${g} Bảng vàng ngày ở sạp bắn cá, đã nhận ${C.NGAY[g - 1]} phiếu!`, 'big'); }
  const h = p.stats.caTuan; if (!h) return; p.stats.caTuan = 0; if (C.TUAN[h - 1]) toast(p, `🎟️ Lúc bạn vắng: bạn hạng ${h} Đua phiếu tuần ở sạp bắn cá, đã nhận ${C.TUAN[h - 1].toLocaleString('vi-VN')} phiếu!`, 'big'); }
const congTuan = (p, n) => { const w = P.ensureWeek(p); w.ca = (w.ca || 0) + n; };
let tuan = null; // tuần đang đua; sang tuần mới thì trao thưởng tuần cũ một lần
const topTuan = (wk, n = 5) => [...players.values()].filter((p) => p.username && p.daily && p.daily.wk && p.daily.wk.week === wk && p.daily.wk.ca > 0).sort((a, b) => b.daily.wk.ca - a.daily.wk.ca).slice(0, n);
function tuanTick() {
  const wk = S.vnWeek(core.time()); if (tuan === wk) return; const cu = tuan; tuan = wk; potDirty = true; if (!cu || cu > wk) return; const top = topTuan(cu, C.TUAN.length); if (!top.length) return;
  for (const p of players.values()) if (p.daily && p.daily.wk && p.daily.wk.week === cu) p.daily.wk.ca = 0; // xoá hết số tuần cũ: máy chủ có sập ngay sau đó cũng không ai được trao lần hai
  top.forEach((p, i) => { if (!p.ws) p.stats.caTuan = i + 1; p.stats.caVe += C.TUAN[i]; p.stats.caVeAll += C.TUAN[i]; toast(p, `🎟️ Bạn hạng ${i + 1} Đua phiếu ${S.weekLabel(cu)} ở sạp bắn cá, thưởng ${C.TUAN[i].toLocaleString('vi-VN')} phiếu!`, 'big'); lenCap(p); });
  toastAll(`🎟️ Đua phiếu ${S.weekLabel(cu)} ở sạp bắn cá: ${top.map((p, i) => `${['🥇', '🥈', '🥉'][i]} ${p.name}`).join(' ')}. Tuần mới bắt đầu, ai cũng từ số 0!`, 'big');
}
function themVe(p, v) { const d = P.ensureDay(p); p.stats.caVe += v; p.stats.caVeAll += v; d.ca = (d.ca || 0) + v; congTuan(p, v); lenCap(p); } // mọi phiếu kiếm được ngoài chuyện hạ cá đều đi qua đây
function lenCap(p) { // đủ phiếu thì lên cấp tay súng, mỗi cấp thưởng phiếu một lần
  const s = p.stats, k = S.bnCap(s.caVeAll); if (k <= s.caCap) return; let v = 0; while (s.caCap < k) v += C.CAP[++s.caCap][3]; s.caVe += v; send(p, { t: 'bn', now: now(), cap: k, ve: v }); say({ seats: seatPub() }); P.checkAch(p);
  if (k >= 4) toastAll(`${C.CAP[k][2]} ${p.name} lên cấp ${C.CAP[k][1]} ở sạp bắn cá!`);
}
// BẠN MÁY: bể vắng thì có một hai bạn máy ngồi bắn cho vui, tên có 🤖. Chỉ hạ cá nhỏ, không đụng tới tiền, hũ, trùm chung, nhiệm vụ hay hội thi của ai
function mayTick(t) {
  const can = C.MAY.SO[seated().length] || 0, co = may.filter(Boolean).length;
  if (t >= mayAt && co !== can) {
    mayAt = t + core.rnd(4000, 9000); if (co > can) may[may.findIndex(Boolean)] = null;
    else { const trong = seats.map((s, i) => (!s && !may[i] ? i : -1)).filter((i) => i >= 0), ten = C.MAY.TEN.filter((n) => !may.some((q) => q && q.ten === n)); if (trong.length) may[core.pick(trong)] = { ten: core.pick(ten), lv: core.pick(MUC_MAY), ban: t + 1500, ha: t + 7000 }; }
    say({ seats: seatPub() });
  }
  may.forEach((q, i) => {
    if (!q || t < q.ban) return; const ds = visible(t).filter((z) => C.FISH[z.f.k].sp !== 'raid' && z.at.x > 40 && z.at.x < C.W - 40); if (!ds.length) return; const nho = ds.filter((z) => { const F = C.FISH[z.f.k]; return F.x <= 12 && !F.sp && !F.boss && !z.f.vua && !(nv && nv.k === z.f.k); });
    if (t >= q.ha && nho.length) { q.ha = t + core.rnd(5000, 12000); const z = core.pick(nho), F = C.FISH[z.f.k]; fish.delete(z.f.i); say({ die: z.f.i, by: i, win: F.x * C.BETS[q.lv], x: F.x }); }
    const z = core.pick(ds), xa = Math.hypot(z.at.x - gunX(i), GUN_Y - z.at.y), toi = S.fishPos(z.f, t + xa / C.SPEED * 1000); q.ban = t + (Math.random() < .08 ? core.rnd(1800, 4200) : core.rnd(230, 620)); if (Math.random() < .04) q.lv = core.pick(MUC_MAY);
    say({ shot: [i, Math.round(core.clamp(Math.atan2(toi.x - gunX(i), Math.max(1, GUN_Y - toi.y)), -1.4, 1.4) * 1000) / 1000, q.lv] });
  });
}
// MƯA LÌ XÌ: vài phút một lần bao đỏ rơi khắp bể, ai chạm bao nào thì lượm phiếu của bao đó, mỗi người lượm riêng không giành nhau
function muaMo(t = now()) {
  const M = C.MUA; mua = { at: t, ds: Array.from({ length: M.N }, (_, i) => [Math.round(core.rnd(70, C.W - 70)), Math.round(1800 + i / M.N * (M.MS - 3600)), Math.round(core.rnd(3000, 4300))]), by: new Map() }; say({ mua: { at: t, ds: mua.ds } });
}
function luom(p, m, t = now()) {
  if (!mua || seatOf(p) < 0 || !Number.isInteger(m.i) || !mua.ds[m.i]) return; const [, b, d] = mua.ds[m.i], u = t - mua.at; if (u < b - 300 || u > b + d + 700) return;
  const q = mua.by.get(p.token) || { p, co: new Set(), v: 0 }; if (q.co.has(m.i) || q.co.size >= C.MUA.TRAN) return; let r = Math.random(); const v = (C.MUA.GIA.find(([, w]) => (r -= w) < 0) || C.MUA.GIA[0])[0];
  q.p = p; q.co.add(m.i); q.v += v; mua.by.set(p.token, q); send(p, { t: 'bn', now: t, bao: m.i, ve: v, n: q.co.size }); themVe(p, v);
}
function muaTick(t) {
  if (mua) { if (t < mua.at + C.MUA.MS + 3000) return; const x = [...mua.by.values()].sort((a, b) => b.v - a.v); mua = null; muaAt = t + core.rnd(...C.MUA.NGHI); for (const q of x) if (seatOf(q.p) >= 0) send(q.p, { t: 'bn', now: t, mua: null, ve: q.v, nhat: x.length > 1 ? { n: x[0].p.name, v: x[0].v } : null }); return; }
  if (t >= muaAt && !raid && t >= iceEnd) muaMo(t);
}
// BẢY VIÊN NGỌC: kiếm phiếu thì thỉnh thoảng nhặt được một viên còn thiếu, đủ bảy viên Rồng Thần hiện ra quay phiếu rồi gom lại từ đầu
function nhatNgoc(p, n) {
  const N = C.NGOC, s = p.stats; if (Math.random() >= Math.min(.6, n * N.P)) return; const thieu = [0, 1, 2, 3, 4, 5, 6].filter((i) => !(s.caNgoc >> i & 1)), i = core.pick(thieu); s.caNgoc |= 1 << i;
  if (thieu.length > 1) { send(p, { t: 'bn', now: now(), ngoc: s.caNgoc, vien: i }); return; }
  let r = Math.random(); const v = (N.QUAY.find(([, w]) => (r -= w) < 0) || N.QUAY[0])[0]; s.caNgoc = 0; s.caRong++; themVe(p, v); send(p, { t: 'bn', now: now(), ngoc: 127, vien: i, rong: v }); P.checkAch(p);
  toastAll(`🐲 ${p.name} gom đủ bảy viên ngọc, Rồng Thần hiện ra tặng ${v.toLocaleString('vi-VN')} phiếu!`, v >= 5000 ? 'big' : undefined);
}
const topAll = () => [...players.values()].filter((p) => p.username && p.stats.caVeAll > 0).sort((a, b) => b.stats.caVeAll - a.stats.caVeAll).slice(0, 5).map((p) => ({ i: p.id, n: p.name, v: p.stats.caVeAll, c: p.stats.caCap || 0 })); // bảng vàng từ trước tới nay
const topDay = () => { const day = S.vnDay(core.time()); return [...players.values()].filter((p) => p.username && p.daily && p.daily.day === day && p.daily.ca > 0).sort((a, b) => b.daily.ca - a.daily.ca).slice(0, 5).map((p) => ({ i: p.id, n: p.name, v: p.daily.ca })); };
function shelf(p) { if (inZone(p, 'banca')) send(p, { t: 'bn', now: now(), qua: topDay(), vang: topAll(), tuan: topTuan(S.vnWeek(core.time())).map((q) => ({ i: q.id, n: q.name, v: q.daily.wk.ca })), bang: bang.ds.slice(0, 5), homqua: bang.qua }); } // quầy quà: bảng tay súng hôm nay
const hasGun = (p, k) => !!(p.stats.caSung & (1 << k));
function swap(p, m) { // đổi phiếu lấy quà
  const k = Number.isInteger(m.i) ? m.i : -1, q = C.QUA[k]; if (!q || !inZone(p, 'banca')) return;
  if (q.g ? hasGun(p, k) : p.owned.includes(q.id)) return toast(p, 'Món này bạn có rồi');
  if (p.stats.caVe < q.ve) return toast(p, `Còn thiếu ${(q.ve - p.stats.caVe).toLocaleString('vi-VN')} phiếu nữa mới đổi được`);
  p.stats.caVe -= q.ve; const name = q.g ? q.n : S.ITEMS[q.id].name;
  if (q.g) { p.stats.caSung |= 1 << k; p.stats.sung = k + 1; say({ seats: seatPub() }); } else { p.owned.push(q.id); p.equip[S.ITEMS[q.id].slot] = q.id; }
  toastAll(`🎁 ${p.name} vừa đổi được ${name} ở quầy quà bắn cá!`, q.ve >= 14000 ? 'big' : undefined); P.checkAch(p);
}
function wield(p, m) { // chọn súng: 0 là súng của sạp
  const k = Number.isInteger(m.i) ? m.i : -1; if (k !== 0 && !(k > 0 && k <= C.QUA.length && hasGun(p, k - 1))) return;
  p.stats.sung = k; say({ seats: seatPub() });
}
function kieuDan(p, m) { // kiểu đạn và lưới: chưa có thì đổi bằng phiếu, có rồi thì chọn; 0 là đạn thường
  const k = Number.isInteger(m.i) ? m.i : -1, q = C.DAN[k - 1], s = p.stats; if (k !== 0 && !q || !inZone(p, 'banca')) return;
  if (k && !(s.caDanCo & (1 << (k - 1)))) { if (m.mua !== 1) return; if (s.caVe < q.ve) return toast(p, `Còn thiếu ${(q.ve - s.caVe).toLocaleString('vi-VN')} phiếu nữa mới đổi được`); s.caVe -= q.ve; s.caDanCo |= 1 << (k - 1); toastAll(`✨ ${p.name} vừa đổi được đạn ${q.n} ở sạp bắn cá!`, q.ve >= 15000 ? 'big' : undefined); P.checkAch(p); }
  s.caKieu = k; say({ seats: seatPub() });
}
function linhVat(p, m) { // linh vật cạnh súng: chưa có thì đổi bằng phiếu, có rồi thì chọn; 0 là cất
  const k = Number.isInteger(m.i) ? m.i : -1, q = C.LINH[k - 1], s = p.stats; if (k !== 0 && !q || !inZone(p, 'banca')) return;
  if (k && !(s.caLinhCo & (1 << (k - 1)))) { if (m.mua !== 1) return; if (s.caVe < q.ve) return toast(p, `Còn thiếu ${(q.ve - s.caVe).toLocaleString('vi-VN')} phiếu nữa mới rước được`); s.caVe -= q.ve; s.caLinhCo |= 1 << (k - 1); toastAll(`🐾 ${p.name} vừa rước ${q.n} về ngồi cạnh súng ở sạp bắn cá!`, q.ve >= 20000 ? 'big' : undefined); P.checkAch(p); }
  s.caLinh = k; say({ seats: seatPub() });
}
/* NHIỆM VỤ CẢ BỂ: cả bàn cùng hạ đủ số con của một loài trong một phút. Ai có góp thì được chọn một trong ba rương phiếu;
   ba rương rút sẵn trước khi chọn, chọn xong mở cả ba cho xem. Chỉ thưởng phiếu quà, không thưởng tiền. */
const nvPub = (t) => (nv ? { k: nv.k, n: nv.n, need: nv.need, left: Math.max(0, nv.until - t) } : null);
function mission(t, pickOne = core.pick(C.NV.K)) {
  const [k, base, more] = pickOne; nv = { k, n: 0, need: base + more * (seated().length - 1), until: t + C.NV.MS, by: new Map() }; say({ nv: nvPub(t) });
}
function missionOver(t, won) {
  const by = nv.by; nv = null; nvAt = t + core.rnd(...C.NV.REST); say({ nv: null, nvx: won ? 1 : 0 }); if (!won) return;
  for (const p of by.keys()) {
    p.stats.caNv++; ruong.set(p.token, { p, vals: [0, 1, 2].map(chest), until: t + C.NV.PICK }); send(p, { t: 'bn', now: t, ruong: { ms: C.NV.PICK } }); P.checkAch(p);
  }
}
function chest() { let r = Math.random(); for (const [v, w] of C.NV.CHEST) { if (r < w) return v; r -= w; } return C.NV.CHEST[0][0]; }
function openChest(p, m) {
  const r = ruong.get(p.token), i = m && m.i; if (!r || !Number.isInteger(i) || i < 0 || i > 2) return;
  ruong.delete(p.token); const v = r.vals[i]; themVe(p, v); send(p, { t: 'bn', now: now(), mo: { i, vals: r.vals } });
  if (v >= 2000) toastAll(`🎟️ ${p.name} mở trúng rương ${v.toLocaleString('vi-VN')} phiếu ở sạp bắn cá!`, 'big');
}
function moGiup(t) {
  for (const r of ruong.values()) if (t >= r.until) openChest(r.p, { i: Math.floor(Math.random() * 3) }); // không chọn thì mở giúp một rương
}
function missionTick(t) {
  moGiup(t);
  if (nv && t >= nv.until) missionOver(t, false);
  else if (!nv && !raid && t >= nvAt && tideAt - t > C.NV.MS + 3000 && t >= spawnAt) mission(t); // đừng để sóng lớn cuốn mất cá giữa nhiệm vụ
}
function count(p, kinds) { // cá vừa hạ có đúng loài đang cần không
  const n = nv ? kinds.filter((k) => k === nv.k).length : 0; if (!n) return; nv.n += n; nv.by.set(p, (nv.by.get(p) || 0) + n);
  const t = now(); if (nv.n >= nv.need) missionOver(t, true); else say({ nv: nvPub(t) });
}
function donHang(p, kinds) { // hạ đúng loài trong đơn hàng của ngày thì đếm, đủ thì trả phiếu ngay
  const d = P.ensureDay(p), don = S.bnDon(d.day); let ve = 0, xong = -1, doi = false;
  don.forEach((q, i) => { const co = S.bnDonLa(d.caDon, i), them = Math.min(q.n - co, kinds.filter((k) => k === q.k).length); if (them <= 0) return; doi = true; d.caDon += them * 100 ** i; if (co + them >= q.n) { ve += q.ve; xong = i; } });
  if (!doi) return; const het = xong >= 0 && don.every((q, i) => S.bnDonLa(d.caDon, i) >= q.n); if (het) ve += C.DON.THEM;
  if (ve) { p.stats.caVe += ve; p.stats.caVeAll += ve; d.ca = (d.ca || 0) + ve; congTuan(p, ve); } send(p, { t: 'bn', now: now(), don: d.caDon, xong, ve, het }); if (ve) lenCap(p);
}
function bingo(p, kinds) { // đánh dấu ô trên thẻ bingo, đủ hàng nào trả phiếu hàng đó ngay
  const d = P.ensureDay(p), B = C.BINGO, cu = d.caBi || 0; let v = cu; S.bnBingo(d.day).forEach((k, i) => { if (kinds.some((q) => (k < 0 ? C.FISH[q].boss || C.FISH[q].sp === 'raid' : q === k))) v |= 1 << i; }); if (v === cu) return;
  d.caBi = v; const hang = S.biHang(v) - S.biHang(cu), du = v === 511, ve = hang * B.HANG + (du ? B.DU : 0); send(p, { t: 'bn', now: now(), bi: v, hang, du, ve }); if (ve) themVe(p, ve);
  if (du) toastAll(`🎴 ${p.name} đánh dấu đủ thẻ bingo cá hôm nay!`, 'big');
}
function haiTrinh(p, l, kinds, so = 0) { // ải đang làm: cá vừa hạ (l = 'ca') hay mốc liên hoàn (l = 'lien')
  const s = p.stats, A = S.bnAi(s.caAi || 0); if (!A) return; const n = A.l === 'lien' ? (l === 'lien' ? so : 0) : l === 'lien' ? 0 : kinds.filter((k) => { const F = C.FISH[k]; if (F.nac && [...fish.values()].some((f) => f.k === k)) return false; /* cá chép mới lên nấc, còn đang bơi */ return A.l === 'tong' || (A.l === 'ca' ? k === A.k : A.l === 'to' ? F.x >= 20 : A.l === 'trum' ? !!F.boss : !!F.sp && F.sp !== 'raid'); }).length; if (!n) return;
  const moi = A.l === 'lien' ? Math.max(s.caAiN, n) : s.caAiN + n; if (moi === s.caAiN) return; if (moi < A.n) { s.caAiN = moi; return send(p, { t: 'bn', now: now(), ai: [s.caAi, moi] }); }
  s.caAi++; s.caAiN = 0; send(p, { t: 'bn', now: now(), ai: [s.caAi, 0], ve: A.ve }); themVe(p, A.ve);
  if (s.caAi % 5 === 0) toastAll(s.caAi >= 40 ? `🏯 ${p.name} đã đi hết Hành trình biển Đông, tới tận Long Cung!` : `⛵ ${p.name} vượt qua ${A.vung}, thuyền nhắm tới ${S.bnAi(s.caAi).vung}!`, s.caAi >= 40 ? 'big' : undefined); P.checkAch(p);
}
function lienHoan(p, n, t = now()) { // hạ cá nối tiếp nhau thì lên số, tới mốc có phiếu
  const s = seats[seatOf(p)], L = C.LIEN; if (!s || !n) return; const cu = s.lh && t - s.lhAt <= L.CACH ? s.lh : 0; s.lhAt = t; s.lh = cu + n; const ve = L.MOC.filter(([m]) => cu < m && s.lh >= m).reduce((a, [, v]) => a + v, 0);
  haiTrinh(p, 'lien', [], s.lh); if (s.lh >= 3) send(p, { t: 'bn', now: t, lh: s.lh, ve }); if (ve) themVe(p, ve); if (s.lh >= L.MOC[L.MOC.length - 1][0]) s.lh = 0;
}
const cleanSo = (d) => { const lay = (a, max) => C.FISH.map((_, i) => (Array.isArray(a) && Number.isInteger(a[i]) && a[i] > 0 ? Math.min(a[i], max) : 0)); return { n: lay(d && d.n, 1e7), m: lay(d && d.m, 1e12) }; };
const soCa = (p) => p.cs || (p.cs = cleanSo());
function huyChuong(p, kinds, an) { // đếm từng loài, giữ kỷ lục ăn lớn nhất, đủ mốc thì trao huy chương kèm phiếu
  const o = soCa(p); kinds.forEach((k, i) => {
    const cu = S.huyBac(k, o.n[k]); o.n[k]++; if (an && an[i] > o.m[k]) o.m[k] = an[i]; const b = S.huyBac(k, o.n[k]); if (b <= cu) return;
    p.stats.caHuy = (p.stats.caHuy || 0) + b - cu; const v = S.HUY.VE[b - 1]; themVe(p, v); toast(p, `${S.HUY.BT[b - 1]} Huy chương ${S.HUY.TEN[b - 1]} ${C.FISH[k].name}: hạ đủ ${S.huyMoc(k)[b - 1]} con, thưởng ${v} phiếu!`); P.checkAch(p);
  });
}
const xemSo = (p) => send(p, { t: 'bn', now: now(), so: soCa(p) });
function collect(p, kinds, an) { // ghi loài mới vào sổ cá, chỉ lấy tiếng, không thưởng tiền
  huyChuong(p, kinds, an);
  count(p, kinds); donHang(p, kinds); bingo(p, kinds); haiTrinh(p, 'ca', kinds); lienHoan(p, kinds.length);
  for (const k of kinds) if (!S.dexHas(p.stats, k)) {
    const o = S.dexO(k); p.stats[o] = (p.stats[o] || 0) + 2 ** (k % 52);
    toast(p, `📘 Sổ cá có thêm ${C.FISH[k].name} (${S.dexCount(p.stats)}/${C.FISH.length})`);
  }
}
function celebrate(p, K, x, win, net, n) {
  if (x >= 8) board.result('banca', `${K.name} ×${x}`);
  if (net > p.stats.bestWin) p.stats.bestWin = net; ghiBang(p, C.FISH.indexOf(K), x, win);
  for (let k = 0; k < n; k++) P.track(p, 'ban_ca');
  if (net >= 300000) P.track(p, 'big_win');
  if (x >= 40 || net >= S.BIG_WIN) core.khoe(p, 'ca', `${K.nac ? 'Bắn trúng' : 'Hạ'} ${K.name} ×${x}, ăn ${fmt(win)} chợ`);
  if (net >= S.BIG_WIN) toastAll(`🐟 ${p.name} ${K.nac ? 'bắn trúng' : 'hạ'} ${K.name} ở sạp ông Cường, ăn ${fmt(win)} chợ!`, 'big');
  else if (x >= 50) toastZone('banca', `🐟 ${p.name} ${K.nac ? 'bắn trúng' : 'hạ được'} ${K.name} ×${x}!`);
}
// cá đang bơi trong khung hình, kèm chỗ đứng
const visible = (t) => [...fish.values()].map((f) => ({ f, at: S.fishPos(f, t) })).filter((q) => q.at.u >= 0 && q.at.u <= 1 && q.at.x >= 0 && q.at.x <= C.W);
function around(f, sp, t, i) { // đám bị lây: nóc bom nổ theo vòng, sứa điện giật 6 con gần nhất; không lây sang trùm và cá đặc biệt
  const c = S.fishPos(f, t);
  if (sp === 'khoan') { // mũi khoan đi thẳng từ súng người bắn qua con cua, con nào nằm trên đường thì dính
    const gx = gunX(i), ux = c.x - gx, uy = c.y - GUN_Y, L = Math.hypot(ux, uy) || 1;
    return visible(t).filter((q) => { const F = C.FISH[q.f.k], dx = q.at.x - gx, dy = q.at.y - GUN_Y;
      return q.f !== f && !q.f.vua && !F.boss && !F.sp && dx * ux + dy * uy > 0 && Math.abs(dx * uy - dy * ux) / L < F.r + 26; }).slice(0, C.SKILL_MAX).map((q) => q.f);
  }
  if (sp === 'vua') return visible(t).filter((q) => q.f !== f && q.f.k === f.k && !q.f.vua).slice(0, C.SKILL_MAX).map((q) => q.f);
  if (sp === 'lien3') { // nổ tại chỗ rồi nhảy tới hai con bất kỳ nổ tiếp; mỗi con chỉ dính một lần
    const ds = visible(t).filter((q) => q.f !== f && !q.f.vua && !C.FISH[q.f.k].boss && !C.FISH[q.f.k].sp), pts = [c, ...[0, 1].map(() => (ds.length ? core.pick(ds).at : { x: core.rnd(120, C.W - 120), y: core.rnd(120, 380) }))], out = []; out.lan = []; out.pts = pts.map((q) => [Math.round(q.x), Math.round(q.y)]);
    pts.forEach((o, n) => { for (const q of ds) if (out.length < C.SKILL_MAX && !out.includes(q.f) && Math.hypot(q.at.x - o.x, q.at.y - o.y) <= C.BOM3.R) { out.push(q.f); out.lan.push(n); } }); return out;
  }
  const near = visible(t).filter((q) => q.f !== f && !q.f.vua && !C.FISH[q.f.k].boss && !C.FISH[q.f.k].sp).map((q) => ({ f: q.f, d: Math.hypot(q.at.x - c.x, q.at.y - c.y) })).sort((a, b) => a.d - b.d);
  if (sp === 'xoay') return near.filter((q) => q.d <= 280 && C.FISH[q.f.k].x <= 8).slice(0, C.SKILL_MAX).map((q) => q.f);
  return (sp === 'no' ? near.filter((q) => q.d <= 170).slice(0, C.SKILL_MAX) : near.slice(0, 6)).map((q) => q.f);
}
function deCon(f, t) { // cá bống mẹ vừa bị hạ: đàn con bung ra từ chỗ đó, bơi toả hai phía như cá thường nên hoàn vốn không đổi
  const k = C.FISH.findIndex((q) => q.id === 'bongcon'), at = S.fishPos(f, t), m = C.FISH[k].r * 2.2, L = C.W + 2 * m, born = [];
  for (let n = 0; n < C.FISH[f.k].con; n++) {
    let dir = n % 2 ? 1 : -1; const u = (d) => (d > 0 ? at.x + m : C.W + m - at.x) / L; if (u(dir) > .72) dir = -dir; const u0 = core.clamp(u(dir), 0, .72), d = Math.round(core.rnd(12000, 19000)), y1 = core.rnd(80, C.H - 140);
    born.push(add(k, t, { dir, d, b: Math.round(t - d * u0), y1, y0: (at.y - y1 * u0) / (1 - u0), a: 0, w: 0, ph: 0, ...(t < iceEnd ? { fa: t, fd: iceEnd - t } : {}) }));
  }
  say({ add: born, de: [Math.round(at.x), Math.round(at.y)] });
}
// SƠN TINH ĐẤU THUỶ TINH: hai trùm vào bể từ hai phía. Ai hạ được một bên thì bên kia thắng trận, người từng giúp hạ cũng có phiếu
let tran = null; const DOI = ['sontinh', 'thuytinh'].map((id) => C.FISH.findIndex((f) => f.id === id)); // { i: [số con cá hai bên], by: mã người chơi → { p, n: [số phát trúng mỗi bên] } }
function tranMo(t) {
  tideAt = Math.max(tideAt, t + 34000); // đừng để sóng lớn cuốn mất trận đang đánh dở
  const d = Math.random() < .5 ? 1 : -1, ds = DOI.map((k, i) => add(k, t, { dir: i ? -d : d, d: 32000 })); tran = { i: ds.map((f) => f.i), by: new Map() }; return ds;
}
function tranDanh(p, f, n) { if (!tran) return; const b = tran.i.indexOf(f.i); if (b < 0) return; const q = tran.by.get(p.token) || { p, n: [0, 0] }; q.p = p; q.n[b] += n; tran.by.set(p.token, q); }
function tranXet(p, f, t) { // p vừa hạ f
  const b = tran ? tran.i.indexOf(f.i) : -1; if (b < 0) return; const { by } = tran, T = C.DAU; tran = null; const thang = 1 - b;
  say({ tranXong: { k: DOI[thang], thua: DOI[b], ten: p.name } }); toastAll(`⚔️ ${p.name} hạ ${C.FISH[DOI[b]].name}, ${C.FISH[DOI[thang]].name.split(' ').slice(0, 2).join(' ')} thắng trận ở sạp bắn cá!`);
  for (const q of by.values()) { const v = (q.n[b] >= T.TOI ? T.VE : 0) + (q.p === p ? T.MAY : 0); if (v && seatOf(q.p) >= 0) { themVe(q.p, v); send(q.p, { t: 'bn', now: t, tranVe: v }); } }
}
function samLe(f) { // đôi sam: hạ một con thì con còn lại tăng gấp đôi hệ số (và khó hạ gấp đôi, nên hoàn vốn không đổi)
  const q = fish.get(f.ban); if (!q || q.k !== f.k || q.an) return; q.an = C.FISH[q.k].x; say({ doi: [q.i, q.an] });
}
let nuotAt = 0; // cá mập háu đói: chừng một giây nuốt một con cá nhỏ gần miệng, hệ số của nó cộng thêm hệ số con vừa nuốt
function nuot(t) {
  if (t < nuotAt) return; nuotAt = t + 900; let ds = null;
  for (const f of [...fish.values()]) {
    const K = C.FISH[f.k]; if (K.sp !== 'nuot' || S.bnHe(f) >= K.den || !fish.has(f.i)) continue; ds = ds || visible(t); const me = ds.find((q) => q.f === f); if (!me) continue; const mx = me.at.x + Math.cos(me.at.ang) * K.r * .8;
    const moi = ds.filter((q) => fish.has(q.f.i) && !q.f.vua && !C.FISH[q.f.k].boss && !C.FISH[q.f.k].sp && C.FISH[q.f.k].x <= 15).map((q) => [q.f, Math.hypot(q.at.x - mx, q.at.y - me.at.y)]).filter((q) => q[1] <= C.NUOT).sort((a, b) => a[1] - b[1])[0]; if (!moi) continue;
    fish.delete(moi[0].i); f.an = (f.an || 0) + C.FISH[moi[0].k].x; say({ an: { f: f.i, q: moi[0].i, n: f.an } });
  }
}
function freeze(t) {
  iceEnd = t + C.FREEZE;
  for (const f of fish.values()) {
    if (f.fa !== undefined && t <= f.fa + f.fd) f.fd += t + C.FREEZE - (f.fa + f.fd);
    else { if (f.fa !== undefined) { if (f.m0 === undefined) f.m0 = f.b; f.b += f.fd; } f.fa = t; f.fd = C.FREEZE; }
  }
  say({ fish: [...fish.values()], bang: C.FREEZE });
}
// Vũ khí đặc biệt: tiền chia đều cho các con trong tầm, mỗi con quay riêng như một viên đạn cỡ đó, nên hoàn vốn y như bắn thường
function skill(p, m, t = now()) {
  const i = seatOf(p), s = seats[i], K = typeof m.k === 'string' && Object.prototype.hasOwnProperty.call(C.SKILLS, m.k) ? C.SKILLS[m.k] : null;
  if (!s || !K || !playing() || !C.BETS.includes(m.bet)) return;
  const sieu = m.k === 'sieu'; if (sieu) m = { ...m, bet: C.BETS.filter((b) => b * K.cost <= p.stats.caNo).pop() }; if (sieu && !m.bet) return toast(p, 'Bình Siêu Pháo chưa đầy, bắn trúng thêm cá nhé!');
  if (!sieu && t < rate(p, t).skillAt) return toast(p, 'Vũ khí đang nạp, chờ xíu nhé!');
  const gx = gunX(i);
  let x = 0, y = 0, a = 0, dist;
  if (m.k === 'nguloi') { const f = Number.isInteger(m.f) ? fish.get(m.f) : null; if (!f) return; dist = (q) => (q.f === f ? 0 : 1); const at = S.fishPos(f, t); x = Math.round(at.x); y = Math.round(at.y); a = Math.round(core.clamp(Math.atan2(at.x - gx, Math.max(1, GUN_Y - at.y)), -1.5, 1.5) * 1000) / 1000; } // một quả dồn hết vào một con
  else if (m.k === 'bom') { if (!core.isNum(m.x) || !core.isNum(m.y)) return; x = core.clamp(Math.round(m.x), 0, C.W); y = core.clamp(Math.round(m.y), 0, C.H); dist = (q) => Math.hypot(q.at.x - x, q.at.y - y) - C.FISH[q.f.k].r * .5 - K.r; }
  else { if (!core.isNum(m.a)) return; a = Math.round(core.clamp(m.a, -1.5, 1.5) * 1000) / 1000; const dx = Math.sin(a), dy = -Math.cos(a); dist = (q) => { const u = q.at.x - gx, v = q.at.y - GUN_Y; return u * dx + v * dy < 0 ? 1 : Math.abs(u * dy - v * dx) - C.FISH[q.f.k].r * .8 - K.wide; }; }
  const list = visible(t).filter((q) => dist(q) <= 0).sort((q, w) => Math.hypot(q.at.x - gx, q.at.y - GUN_Y) - Math.hypot(w.at.x - gx, w.at.y - GUN_Y)).slice(0, C.SKILL_MAX);
  if (!list.length) return toast(p, 'Không có con cá nào trong tầm, chưa tốn tiền');
  const cost = m.bet * K.cost; if (sieu) { p.stats.caNo = Math.round((p.stats.caNo - cost) * 10) / 10; p.stats.caSieu++; } else if (!tra(s, cost)) return toast(p, `${K.n} tốn ${cost / C.DV} điểm, ghé quầy mua thêm nhé`);
  if (!sieu) rate(p, t).skillAt = t + C.SKILL_CD; s.last = t; if (!s.counted) { s.counted = true; p.stats.games++; }
  say({ fx: { k: m.k, s: i, x, y, a, ids: list.map((q) => q.f.i) } });
  if (!sieu) jackpot(p, i, cost, m.bet); const von = sieu ? 0 : cost, them = sieu ? 1 / NEN : 1; // Siêu Pháo trả lại đủ phần đã cất nên tính theo 100%
  const share = cost / list.length; let got = 0, n = 0, best = null; const an = [], da = [];
  for (const q of list) {
    const F = C.FISH[q.f.k];
    if (F.sp === 'raid') { const w = Math.round(share * them * rutNho(F)); got += w; if (w) say({ roi: { f: q.f.i, s: i, win: w } }); danhRaid(p, K.cost / list.length, t); continue; }
    tranDanh(p, q.f, K.cost / list.length); if (Math.random() >= NEN * them / S.bnHe(q.f, t)) continue;
    const mul = F.xs ? core.pick(F.xs) : S.bnHe(q.f, t), win = Math.round(share * mul);
    got += win; n++; an.push(win); da.push(q.f.k); if (lenNac(p, q.f)) say({ nac: { f: q.f.i, n: q.f.n, s: i, win, x: mul } }); else { fish.delete(q.f.i); say({ die: q.f.i, by: i, win, x: mul }); } if (!best || mul > best.mul) best = { F, mul, win };
  }
  cong(s, got); board.add('banca', von, got); P.seasonNet(p, got - von);
  collect(p, da, an); if (got) tickets(p, got / m.bet, m.bet);
  if (best) celebrate(p, best.F, best.mul, got, got - von, n);
  for (const q of list) if (!fish.has(q.f.i)) { const h = C.FISH[q.f.k].sp; if (h === 'de') deCon(q.f, t); else if (h === 'doi') samLe(q.f); tranXet(p, q.f, t); }
  if (list.some((q) => C.FISH[q.f.k].sp === 'trong' && !fish.has(q.f.i))) danhTrong(p);
  if (list.some((q) => C.FISH[q.f.k].sp === 'bang' && !fish.has(q.f.i))) freeze(t); // hạ rùa đồng hồ bằng bom, laser cũng đóng băng
}
let vang = null; // vừa vào Giờ vàng thì báo cả chợ một câu
function tick(t) {
  tuanTick(); ngayTick();
  const v = S.bnVang(core.time()) > 0; if (v !== vang) { if (v && vang === false) toastAll(`🎟️ Giờ vàng ở sạp bắn cá: từ giờ tới ${new Date(core.time() + 7 * 3600e3).getUTCHours() + 1} giờ, hạ cá được gấp đôi phiếu quà!`, 'big'); vang = v; }
  seats.forEach((s) => {
    if (!s) return;
    if (!s.p.ws || players.get(s.p.id) !== s.p || !inZone(s.p, 'banca')) return leave(s.p); // rời sạp hoặc rớt mạng
    for (const [id, b] of s.live) if (t - b.at > LIFE) { s.live.delete(id); cong(s, b.bet); }
  });
  if (t >= noAt) { noAt = t + 600; const h = huPub().join(); if (h !== huCu && seated().length) { huCu = h; say({ hu: huPub() }); } for (const s of seated()) if (s.no !== s.p.stats.caNo) { s.no = s.p.stats.caNo; send(s.p, { t: 'bn', now: t, no100: s.no }); } }
  thiTick(t);
  if (seats.every(Boolean)) { const s = seats.reduce((a, b) => (b.last < a.last ? b : a)); if (t - s.last > IDLE) { leave(s.p); toast(s.p, '🐟 Bể đang đủ người mà bạn nghỉ tay lâu rồi, nhường ghế một chút nhé. Ngồi lại lúc nào cũng được!'); } }
  if (!seated().length) { if (fish.size) fish.clear(); if (nv) { nv = null; nvAt = t + core.rnd(...C.NV.REST); } if (raid) { raid = null; raidAt = t + core.rnd(...C.RAID.NGHI); } if (mua) { mua = null; muaAt = t + core.rnd(...C.MUA.NGHI); } moGiup(t); may.fill(null); return; }
  mayTick(t);
  missionTick(t); raidTick(t); muaTick(t);
  for (const f of fish.values()) if (gone(f, t)) fish.delete(f.i);
  if (tran && tran.i.some((i) => !fish.has(i))) { tran = null; say({ tranHoa: 1 }); } // một bên đã bơi đi mất: hoà
  const born = [];
  if (t < iceEnd) return; // đang đóng băng thì không thả thêm cá
  nuot(t);
  if (t >= tideAt) { sweep(t); return; }
  if (t >= bossAt) { // trùm ra một con, hoặc cả nhóm; đang có một con thì vẫn có thể thêm con nữa bơi cùng
    bossAt = t + 25000 + Math.random() * 14000;
    const co = [...fish.values()].filter((f) => C.FISH[f.k].boss);
    if (!co.length && Math.random() >= C.DAU.P && Math.random() < C.NHOM.P) { const n = core.pick(C.NHOM.DS.map((_, i) => i).filter((i) => i !== nhomCu)); nhomCu = n; const ds = nhomTrum(t, n); born.push(...ds); say({ nhom: n }); call(C.FISH[ds[0].k], t); }
    else if (co.length < 2 && !tran) { if (!co.length && Math.random() < C.DAU.P) { born.push(...tranMo(t)); say({ tran: 1 }); call(C.FISH[DOI[1]], t); } else { const k = core.pick(BOSSES.filter((i) => i !== lastBoss && !co.some((f) => f.k === i))); lastBoss = k; born.push(kieuBoi(add(k, t))); say({ boss: k }); call(C.FISH[k], t); } }
  }
  if (t >= spawnAt && fish.size < (raid ? 13 : FULL)) {
    spawnAt = t + 450; const fresh = nv && Math.random() < .5 ? spawn(t, nv.k) : spawn(t);
    if (Math.random() < 0.05 && C.FISH[fresh[0].k].x <= 8 && ![...fish.values()].some((f) => f.vua)) fresh[0].vua = 1;
    born.push(...fresh);
  }
  if (born.length) say({ add: born });
}
function napBang(b) { // bản ghi cũ: ô nào hỏng thì bỏ ô đó
  if (!b || typeof b.d !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(b.d) || !Array.isArray(b.ds)) return; const so = (v) => Number.isFinite(v) && v >= 0, ok = (q) => q && typeof q.n === 'string' && C.FISH[q.k] && so(q.x);
  bang = { d: b.d, ds: b.ds.filter((q) => ok(q) && q.i !== undefined && so(q.w)).slice(0, 10).map((q) => ({ i: q.i, n: q.n.slice(0, 24), k: q.k, x: q.x, w: q.w })), qua: ok(b.qua) ? { n: b.qua.n.slice(0, 24), k: b.qua.k, x: b.qua.x } : null };
}
const pending = (tk) => seats.reduce((a, s) => a + (s && s.p.token === tk ? [...s.live.values()].reduce((x, b) => x + b.bet, freeVal(s)) : 0), 0);
module.exports = {
  zone: 'banca', quayXu, conXu, nhomTrum, tranMo, tran: () => tran, sit, leave, shot, hit, skill, freeze, nuot, haiTrinh, themVe, around, tide, sweep, scene: () => scene, FORMS, tick, pending, fish, seatOf, add, spawn, seats: () => seats, may: () => may, mission, muaMo, luom, mua: () => mua, raidMo, raid: () => raid, nv: () => nv, ruong, pot: () => pot, LIFE,
  // tiền trong hũ lưu lại để khởi động lại không mất phần người chơi đã góp
  potDirty: () => potDirty, touchPot() { potDirty = true; }, savePot() { potDirty = false; return { pot: Math.round(pot), tuan, bang: JSON.parse(JSON.stringify(bang)), hu: hu.map((q) => [Math.round(q.v * 100) / 100, Math.round(q.no)]) }; }, hu: () => hu, huPhieu,
  tuanTick, ngayTick, ghiBang, bang: () => bang, chao, tuan: () => tuan,
  loadPot(d) { napBang(d && d.bang); if (d && typeof d.tuan === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.tuan)) tuan = d.tuan; if (!potDirty && d && core.isNum(d.pot)) pot = core.clamp(Math.round(d.pot), C.JP_SEED, 1e9); if (!potDirty && d && Array.isArray(d.hu)) d.hu.forEach((q, k) => { if (hu[k] && Array.isArray(q) && core.isNum(q[0]) && core.isNum(q[1])) hu[k] = { v: core.clamp(q[0], C.HU[k].bat, C.HU[k].den), no: core.clamp(q[1], C.HU[k].tu, C.HU[k].den) }; }); },
  open() { seats.forEach((s) => s && refund(s)); seats = Array(C.SEATS).fill(null); may.fill(null); fish.clear(); nv = null; raid = null; tran = null; trongDen = 0; trumKe = 0; mua = null; thi = null; nvAt = raidAt = muaAt = 0; ruong.clear(); },
  handlers: { bn_xu: quayXu, bn_sit: (p, m) => sit(p, m), bn_leave: leave, bn_shot: (p, m) => shot(p, m), bn_hit: (p, m) => hit(p, m), bn_skill: (p, m) => { if (m && m.k === 'sieu') skill(p, m); }, // laser, bom, ngư lôi, khoá mục tiêu đã bỏ theo ý chủ game
    bn_doi: swap, bn_lixi: (p, m) => luom(p, m), bn_sung: wield, bn_kieu: kieuDan, bn_linh: linhVat, bn_qua: shelf, bn_ruong: openChest, bn_so: xemSo },
  pub() { return { pot: Math.round(pot / 1000) * 1000, who: seated().map((s) => s.p.name), kl: bang.ds[0] ? [bang.ds[0].n, bang.ds[0].k, bang.ds[0].x] : null }; },
  me(p) { const s = seats[seatOf(p)]; return { caXu: s ? conXu(s) : 0 }; },
  cleanSo, huyChuong, gio: () => [nvAt, raidAt, muaAt], openChest, lienHoan, themVe,
};
