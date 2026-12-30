'use strict';
// XỔ SỐ NGỌC NHÂN (trò trong game, tiền ảo, không liên quan xổ số ngoài đời): vé 6 số, mỗi ngày xổ một lần lúc 16:15, cơ cấu giải như vé thật. Số liệu ở S.XOSO.
const core = require('../lib/core');
const P = require('../lib/progress');
const board = require('../lib/board');
const { S, players, toast, toastAll, pay, fmt, short, playing, send } = core;
const X = S.XOSO;

let draws = [], dirty = false, moi = false; // kết quả 7 kỳ gần nhất, kỳ mới nhất đứng đầu
const dm = (day) => `${day.slice(8)}/${day.slice(5, 7)}`;
const num = (digits) => String(Math.floor(Math.random() * 10 ** digits)).padStart(digits, '0');
const roll = () => Object.fromEntries(X.GIAI.map(([k, , digits, count]) => [k, Array.from({ length: count }, () => num(digits))]));
const mine = (p) => p.vso || (p.vso = { t: [] });
const holds = (p, day) => mine(p).t.filter((v) => v[0] === day).length;

// Trả thưởng mọi vé đã tới kỳ
function settle() {
  const byDay = new Map(draws.map((d) => [d.day, d.kq]));
  for (const p of players.values()) {
    const v = p.vso; if (!v || !v.t.some((x) => byDay.has(x[0]))) continue;
    const due = v.t.filter((x) => byDay.has(x[0])); v.t = v.t.filter((x) => !byDay.has(x[0]));
    const day = due.reduce((s, x) => (x[0] > s ? x[0] : s), due[0][0]), hits = [];
    let win = 0;
    for (const [d, so] of due) for (const [name, amt] of S.xsoDo(so, byDay.get(d))) { win += amt; hits.push([d, so, name, amt]); }
    const cost = due.length * X.PRICE;
    v.last = { day, n: due.length, win, hits: hits.slice(0, 40), told: false };
    board.add('xoso', cost, win);
    if (!win) continue;
    p.money += win; P.seasonNet(p, win);
    if (win >= X.LOUD) toastAll(`🎉 ${p.name} trúng vé số ${fmt(win)}!`, 'big');
  }
}
function tick() {
  if (moi) { moi = false; settle(); } // vừa bật máy: máy trước tắt ngang lúc đang phát thưởng thì phát nốt cho người còn sót
  const due = S.xsoDrawn(core.time()), have = new Set(draws.map((d) => d.day));
  // kỳ hôm nay, cộng các kỳ cũ còn vé chưa dò (máy chủ tắt đúng giờ xổ)
  const need = new Set(have.has(due) || (draws[0] && draws[0].day > due) ? [] : [due]);
  for (const p of players.values()) for (const [d] of (p.vso && p.vso.t) || []) if (d <= due && !have.has(d)) need.add(d);
  if (need.size) {
    for (const day of need) draws.push({ day, kq: roll() });
    draws.sort((a, b) => (a.day < b.day ? 1 : -1));
    settle(); draws = draws.slice(0, 7); dirty = true;
    toastAll(`🎟️ Đã xổ số ngày ${dm(draws[0].day)}: đặc biệt ${draws[0].kq.db[0]}. Mở 🎟️ Vé số để dò!`);
  }
  for (const p of players.values()) {
    const l = p.ws && p.vso && p.vso.last; if (!l || l.told) continue;
    l.told = true;
    toast(p, l.win ? `🎟️ Vé số ngày ${dm(l.day)}: bạn trúng ${fmt(l.win)}!` : `🎟️ Vé số ngày ${dm(l.day)}: ${l.n} tờ chưa trúng, mai thử lại nhé`, l.win ? 'win' : 'lose');
  }
}
// mua của người bán dạo: phải đứng gần, số phải nằm trong xấp của họ, mỗi khách một tờ một số, tối đa PER tờ
function buyNear(p, m) {
  const i = m.nb, ng = X.NGUOI[i], day = S.xsoDay(core.time());
  if (!ng || typeof m.so !== 'string') return;
  const at = S.vsAt(i, core.time());
  if (Math.hypot(p.x - at.x * S.TILE, p.y - at.y * S.TILE) > X.NEAR * S.TILE) return toast(p, `${ng.ten} đi xa mất rồi, đuổi theo chút nha`);
  if (!S.vsSheaf(day, i).includes(m.so)) return;
  const his = mine(p).t.filter((v) => v[0] === day && v[2] === i);
  if (his.some((v) => v[1] === m.so)) return toast(p, 'Tờ này bạn mua rồi');
  if (his.length >= X.PER) return toast(p, `Mỗi người chỉ mua của ${ng.ten} tối đa ${X.PER} tờ một ngày`);
  if (holds(p, day) >= X.MAX) return toast(p, `Mỗi kỳ mua tối đa ${X.MAX} tờ, bạn mua đủ rồi`);
  if (!pay(p, X.PRICE)) return toast(p, `Không đủ ${fmt(X.PRICE)} mua vé`);
  mine(p).t.push([day, m.so, i]); P.seasonNet(p, -X.PRICE);
  toast(p, `🎟️ ${ng.ten}: "Tờ ${m.so} đẹp lắm, chúc trúng nha!"`);
}
function buy(p, m) {
  if (!playing()) return;
  if (Number.isInteger(m.nb)) return buyNear(p, m);
  const so = typeof m.so === 'string' && m.so ? m.so : null, n = Number.isInteger(m.n) && m.n > 0 ? Math.min(m.n, X.MAX) : 1;
  if (so && !/^\d{6}$/.test(so)) return toast(p, 'Số vé gồm đúng 6 chữ số');
  const day = S.xsoDay(core.time()), left = X.MAX - holds(p, day);
  if (left <= 0) return toast(p, `Mỗi kỳ mua tối đa ${X.MAX} tờ, bạn mua đủ rồi`);
  const k = Math.min(n, left), cost = k * X.PRICE;
  if (!pay(p, cost)) return toast(p, `Không đủ ${fmt(cost)} mua ${k} tờ`);
  for (let i = 0; i < k; i++) mine(p).t.push([day, so || num(6)]);
  P.seasonNet(p, -cost);
  toast(p, `🎟️ Mua ${k} tờ vé số ${so ? so : 'ngẫu nhiên'} (${short(cost)}), chờ xổ 16:15 ngày ${dm(day)}`);
}
function look(p) { send(p, { t: 'vs', draws }); }

module.exports = {
  zone: 'xoso', buy, look, tick,
  open() { }, pending() { return 0; },
  pub() { const day = S.xsoDay(core.time()); return { day, at: S.xsoAt(day), last: draws[0] ? draws[0].day : null }; },
  handlers: { vs_mua: buy, vs_xem: look },
  me(p) { const v = p.vso; return { vso: v ? { t: v.t, last: v.last || null } : null }; },
  // lưu kết quả qua lần khởi động lại
  dirty: () => dirty, touch() { dirty = true; }, save() { dirty = false; return { draws }; },
  load(d) { if (d && Array.isArray(d.draws)) draws = d.draws.filter((x) => x && typeof x.day === 'string' && x.kq && X.GIAI.every(([k]) => Array.isArray(x.kq[k]))).slice(0, 7); moi = true; },
  draws: () => draws, reset() { draws = []; dirty = false; },
};
