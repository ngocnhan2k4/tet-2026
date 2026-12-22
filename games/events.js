'use strict';
// SỰ KIỆN CẢ CHỢ: cứ 8–12 phút một lần khi có người chơi, kéo cả chợ về một chỗ.
//  lixi: Ông Địa rải bao lì xì khắp chợ, chạy tới nhặt · nien: Niên thú phá chợ, cùng ném pháo đuổi đi
//  congan: 12 giây chạy khỏi các khu cược, ai còn ở lại bị phạt · sale: đồ thường trong shop giảm 20%
const core = require('../lib/core');
const P = require('../lib/progress');
const shop = require('./shop');
const { S, now, rnd, pick, online, toast, toastAll, near, wearing, fmt, playing } = core;

const KINDS = ['lixi', 'nien', 'congan', 'sale'];
const BET_ZONES = ['baucua', 'race', 'xidach', 'cao', 'daga', 'loto'];
const LEN = { lixi: 45000, nien: 80000, congan: 12000, sale: 120000 };
const ROUTE = [[3, 16], [41, 16], [15.9, 16], [15.9, 28], [41, 28], [3, 28], [15.9, 28], [15.9, 16]].map(([x, y]) => ({ x: x * S.TILE, y: y * S.TILE }));
const G = { ev: null, next: 0, last: '', bag: [] };
const soon = () => rnd(8, 12) * 60000;

// Ô đi tới được từ điểm xuất phát (để bao lì xì không rơi vào chỗ kẹt)
const OPEN = (() => {
  const T = S.TILE, seen = new Set(), q = [[Math.floor(S.SPAWN.x / T), Math.floor(S.SPAWN.y / T)]], out = [];
  while (q.length) {
    const [x, y] = q.pop(), k = x + ',' + y;
    if (x < 0 || y < 0 || x >= S.MAP_W || y >= S.MAP_H || seen.has(k) || S.solidAt(x * T + 8, y * T + 8)) continue; // chỉ rơi trong khu chợ
    seen.add(k); out.push({ x: x * T + 8, y: y * T + 8 });
    q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return out;
})();
const dropValue = () => { const r = Math.random(); return r < 0.6 ? 10000 : r < 0.88 ? 20000 : r < 0.98 ? 50000 : 200000; };

function start(kind, t = now()) {
  if (G.ev) finish(t);
  const ev = G.ev = { kind, until: t + LEN[kind] };
  G.last = kind;
  if (kind === 'lixi') {
    const n = Math.min(90, 30 + online().length * 6);
    ev.drops = Array.from({ length: n }, (_, id) => { const o = pick(OPEN); return { id, x: Math.round(o.x + rnd(-5, 5)), y: Math.round(o.y + rnd(-5, 5)), v: dropValue() }; });
    ev.got = new Map();
    toastAll('🧧 ÔNG ĐỊA RẢI LỘC! Lì xì rơi khắp chợ, chạy đi nhặt mau!', 'big');
  } else if (kind === 'nien') {
    ev.max = ev.hp = 220 + 180 * Math.max(1, online().length); ev.dmg = new Map(); ev.leg = 0; ev.x = ROUTE[0].x; ev.y = ROUTE[0].y;
    toastAll('👹 NIÊN THÚ TỚI PHÁ CHỢ! Lại gần rồi ném pháo đuổi nó đi!', 'big');
  } else if (kind === 'congan') {
    ev.inside = new Set(online().filter(inBet).map((p) => p.token));
    toastAll('👮 CÔNG AN KIỂM TRA! 12 giây nữa ai còn ở khu cược sẽ bị phạt, chạy ra ngoài mau!', 'big');
  } else {
    shop.sale.until = ev.until;
    toastAll(`🏷️ PHIÊN CHỢ GIẢM GIÁ! Đồ thường trong Shop và chữ Thầy đồ giảm ${S.SALE_OFF * 100}% trong 2 phút.`, 'big');
  }
}
const inBet = (p) => BET_ZONES.some((z) => core.inZone(p, z));
function finish(t = now()) {
  const ev = G.ev; if (!ev) return;
  G.ev = null; G.next = t + soon();
  if (ev.kind === 'lixi') {
    const best = [...ev.got].sort((a, b) => b[1] - a[1])[0], p = best && core.players.get(best[0]);
    toastAll(p ? `🧧 Hết lộc rồi! Nhặt giỏi nhất: ${p.name} với ${fmt(best[1])}.` : '🧧 Hết giờ rải lộc, chẳng ai nhặt bao nào!');
  } else if (ev.kind === 'nien') {
    const won = ev.hp <= 0, sum = [...ev.dmg.values()].reduce((a, c) => a + c, 0), n = ev.dmg.size;
    toastAll(won ? '🎉 Niên thú bỏ chạy! Cả chợ được thưởng!' : '👹 Niên thú phá xong rồi đi mất. Lần sau ném pháo mạnh tay hơn nhé!', 'big');
    for (const [tk, d] of ev.dmg) { // nửa quỹ chia đều, nửa chia theo công
      const p = core.players.get(tk); if (!p) continue;
      const amt = won ? Math.round((100000 + 100000 * n * d / sum) / 1000) * 1000 : 30000;
      p.money += amt; toast(p, `👹 Thưởng đuổi Niên thú: +${fmt(amt)}`, 'win');
      if (won) P.track(p, 'nien');
    }
  } else if (ev.kind === 'congan') {
    const caught = [];
    for (const p of online()) {
      if (inBet(p)) { const f = Math.min(p.money, 50000); p.money -= f; caught.push(p.name); toast(p, `👮 Bị phạt ${fmt(f)} vì tụ tập!`, 'lose'); }
      else if (ev.inside.has(p.token)) { p.money += 50000; toast(p, '🏃 Chạy kịp! Bà con thưởng 50.000đ', 'win'); }
    }
    toastAll(caught.length ? `👮 Công an tóm được: ${caught.join(', ')}. Còn lại giải tán!` : '👮 Công an tới nơi thì chẳng còn ai. Chạy nhanh thật!', 'big');
  }
}
function hit(p) { // ném pháo vào Niên thú
  const ev = G.ev, t = now();
  if (!playing() || !ev || ev.kind !== 'nien' || t - (p.lastHit || 0) < 600) return;
  if (!near(p, ev, S.NIEN_RANGE)) return toast(p, 'Lại gần Niên thú hơn nữa!');
  p.lastHit = t;
  const crit = Math.random() < 0.12, dmg = Math.min(ev.hp, Math.round(rnd(8, 14) * (crit ? 3 : 1)));
  ev.hp -= dmg; ev.dmg.set(p.token, (ev.dmg.get(p.token) || 0) + dmg);
  const msg = JSON.stringify({ t: 'fx', k: 'nien', from: p.id, dmg, crit });
  for (const q of online()) core.send(q, msg);
}
function tick(t, dt = 0.05) {
  const ev = G.ev;
  if (!ev) {
    if (!online().length) { G.next = 0; return; }
    if (!G.next) G.next = t + rnd(2, 3) * 60000; // có người vào chợ vắng: sự kiện đầu tới sớm
    else if (t >= G.next) { if (!G.bag.length) G.bag = [...KINDS].sort(() => Math.random() - 0.5); start(G.bag.pop(), t); }
    return;
  }
  if (ev.kind === 'lixi') {
    for (const p of online()) for (let i = ev.drops.length - 1; i >= 0; i--) {
      const d = ev.drops[i]; if (!near(p, d, 13)) continue;
      ev.drops.splice(i, 1);
      const amt = Math.round(d.v * (1 + (wearing(p, 'kinh_ram') ? 0.2 : 0) + (P.luck(p) === 'daicat' ? 0.2 : 0)));
      p.money += amt; ev.got.set(p.token, (ev.got.get(p.token) || 0) + amt);
      toast(p, `🧧 +${fmt(amt)}`, 'win'); P.track(p, 'pick');
      if (d.v >= 200000) toastAll(`🎊 ${p.name} nhặt được bao lì xì TO ${fmt(amt)}!`, 'big');
    }
    if (!ev.drops.length) return finish(t);
  } else if (ev.kind === 'nien') {
    const to = ROUTE[(ev.leg + 1) % ROUTE.length], d = Math.hypot(to.x - ev.x, to.y - ev.y), step = 38 * dt;
    if (d <= step) { ev.x = to.x; ev.y = to.y; ev.leg = (ev.leg + 1) % ROUTE.length; } else { ev.x += (to.x - ev.x) / d * step; ev.y += (to.y - ev.y) / d * step; }
    if (ev.hp <= 0) return finish(t);
  }
  if (t >= ev.until) finish(t);
}
module.exports = {
  KINDS, OPEN, start, finish, hit, tick, state: G,
  open() { G.ev = null; G.next = 0; G.bag = []; shop.sale.until = 0; },
  handlers: { ev_hit: hit },
  pending() { return 0; },
  pub(t) {
    const ev = G.ev; if (!ev) return null;
    const o = { kind: ev.kind, left: Math.max(0, ev.until - t) };
    if (ev.kind === 'lixi') o.drops = ev.drops.map((d) => [d.id, d.x, d.y, d.v >= 50000 ? 1 : 0]);
    if (ev.kind === 'nien') Object.assign(o, { x: Math.round(ev.x), y: Math.round(ev.y), hp: ev.hp, max: ev.max });
    return o;
  },
  me() { return {}; },
};
