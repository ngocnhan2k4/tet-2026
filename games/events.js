'use strict';
// SỰ KIỆN CẢ CHỢ: cứ 8–12 phút một lần khi có người chơi, kéo cả chợ về một chỗ.
//  lixi: Ông Địa rải bao lì xì khắp chợ, chạy tới nhặt · nien: Niên thú phá chợ, cùng ném pháo đuổi đi
//  santa: ông già Noel vừa chạy vừa rơi quà · snow: đại chiến ném tuyết (chỉ dịp Noel)
//  keoco: hai đội kéo dây, bấm liên tục · dovui: 3 câu đố Tết, đáp án ở games/dovui.js
//  congan: 12 giây chạy khỏi các khu cược, ai còn ở lại bị phạt · sale: đồ thường trong shop giảm 20%
const core = require('../lib/core');
const P = require('../lib/progress');
const shop = require('./shop');
const { S, now, rnd, pick, online, toast, toastAll, near, perk, fmt, playing } = core;

const BANK = require('./dovui');
const KINDS = ['lixi', 'nien', 'congan', 'sale', 'keoco', 'dovui'];
const BET_ZONES = ['baucua', 'daga', 'loto'];
const LEN = { lixi: 45000, sao: 45000, nien: 80000, congan: 12000, sale: 120000, santa: 65000, snow: 180000, keoco: S.KEO.LEN, dovui: S.DOVUI.INTRO + S.DOVUI.N * (S.DOVUI.ASK + S.DOVUI.SHOW) + 500 };
const ROUTE = [[3, 16], [41, 16], [15.9, 16], [15.9, 28], [41, 28], [3, 28], [15.9, 28], [15.9, 16]].map(([x, y]) => ({ x: x * S.TILE, y: y * S.TILE }));
const G = { ev: null, next: 0, last: '', bag: [], war: false, party: false };
const party = () => S.noelParty(core.time());
const soon = () => (party() || demCuoi() ? rnd(3, 4) : rnd(8, 12)) * 60000;
// Dịp Noel: thêm ông già Noel; giờ hẹn 20:30 tối 24 thì chỉ có sự kiện vui, không có công an
const demCuoi = () => Math.abs(core.time() - S.TDL.at) < 15 * 60000; // quanh giao thừa dương lịch: toàn việc vui, dồn dập
const kinds = () => (demCuoi() ? ['sao', 'keoco', 'dovui', 'nien'] : S.tdlOpen(core.time()) ? [...KINDS, 'sao', 'sao'] : party() ? ['santa', 'nien', 'lixi', 'keoco'] : S.noelOpen(core.time()) ? [...KINDS, 'santa'] : KINDS);
const warTime = () => { const d = core.time() - S.NOEL_WAR; return d >= 0 && d < 5 * 60000; };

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
  if (kind === 'lixi' || kind === 'sao') {
    const n = Math.min(90, 30 + online().length * 6);
    ev.drops = Array.from({ length: n }, (_, id) => { const o = pick(OPEN); return { id, x: Math.round(o.x + rnd(-5, 5)), y: Math.round(o.y + rnd(-5, 5)), v: dropValue() * (kind === 'sao' ? 2 : 1) }; });
    ev.got = new Map();
    toastAll(kind === 'sao' ? '🌠 MƯA SAO NĂM MỚI! Sao 2027 rơi khắp chợ, mỗi ngôi sao đáng gấp đôi bao lì xì!' : '🧧 ÔNG ĐỊA RẢI LỘC! Lì xì rơi khắp chợ, chạy đi nhặt mau!', 'big');
  } else if (kind === 'santa') {
    ev.drops = []; ev.got = new Map(); ev.id = 0; ev.nextDrop = t + 800; ev.leg = 0; ev.x = ROUTE[0].x; ev.y = ROUTE[0].y;
    toastAll('🎅 ÔNG GIÀ NOEL LẠC VÀO CHỢ TẾT! Vừa chạy vừa rơi quà, đuổi theo nhặt mau!', 'big');
  } else if (kind === 'snow') {
    ev.score = new Map();
    toastAll(`⛄ ĐẠI CHIẾN NÉM TUYẾT! 3 phút, ném trúng nhiều nhất được ${fmt(S.NOEL_KING.reward)} và danh hiệu "${S.NOEL_KING.title}"!`, 'big');
  } else if (kind === 'nien') {
    ev.n0 = Math.max(1, online().length); ev.max = ev.hp = 220 + 180 * ev.n0; ev.dmg = new Map(); ev.leg = 0; ev.x = ROUTE[0].x; ev.y = ROUTE[0].y;
    toastAll('👹 NIÊN THÚ TỚI PHÁ CHỢ! Lại gần rồi ném pháo đuổi nó đi!', 'big');
  } else if (kind === 'keoco') {
    ev.team = new Map(); ev.taps = new Map(); ev.pos = 0; ev.at = t; online().slice().sort(() => Math.random() - 0.5).forEach((p, i) => ev.team.set(p.token, i % 2));
    toastAll('💪 KÉO CO! Bấm KÉO (phím F) thật nhanh để kéo dây về phe mình!', 'big');
  } else if (kind === 'dovui') {
    const D = S.DOVUI, bag = BANK.map((_, i) => i).sort(() => Math.random() - 0.5).filter((i) => !(G.asked || []).includes(i)).slice(0, D.N); G.asked = [...bag, ...(G.asked || [])].slice(0, BANK.length - D.N);
    ev.qs = bag.map((i) => { const [q, ...a] = BANK[i], o = a.map((_, k) => k).sort(() => Math.random() - 0.5); return { q, a: o.map((k) => a[k]), right: o.indexOf(0) }; });
    ev.i = -1; ev.phase = 'intro'; ev.next = t + D.INTRO; ev.ans = new Map(); ev.got = new Map();
    toastAll('❓ ĐỐ VUI TẾT! Bà Tám ra 3 câu, trả lời đúng có thưởng!', 'big');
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
  if (ev.kind === 'lixi' || ev.kind === 'sao') {
    const best = [...ev.got].sort((a, b) => b[1] - a[1])[0], p = best && core.players.get(best[0]);
    toastAll(p ? `${ev.kind === 'sao' ? '🌠 Sao rơi hết rồi!' : '🧧 Hết lộc rồi!'} Nhặt giỏi nhất: ${p.name} với ${fmt(best[1])}.` : '🧧 Hết giờ rồi, chẳng ai nhặt được gì!');
  } else if (ev.kind === 'santa') {
    const best = [...ev.got].sort((a, b) => b[1] - a[1])[0], p = best && core.players.get(best[0]);
    toastAll(p ? `🎅 Ông già Noel về rồi! Nhặt giỏi nhất: ${p.name} với ${fmt(best[1])}.` : '🎅 Ông già Noel về rồi, chẳng ai nhặt hộp nào!');
  } else if (ev.kind === 'snow') {
    const best = [...ev.score].sort((a, b) => b[1] - a[1])[0], p = best && core.players.get(best[0]);
    if (!p) return toastAll('⛄ Hết giờ ném tuyết, chẳng ai trúng ai!');
    p.money += S.NOEL_KING.reward;
    if (p.username && !p.wtitles.includes(S.NOEL_KING.title)) p.wtitles.push(S.NOEL_KING.title);
    toastAll(`⛄ ${p.name} là VUA NÉM TUYẾT với ${best[1]} lần trúng! Thưởng ${fmt(S.NOEL_KING.reward)}.`, 'big');
  } else if (ev.kind === 'nien') {
    const won = ev.hp <= 0, sum = [...ev.dmg.values()].reduce((a, c) => a + c, 0), n = ev.dmg.size;
    toastAll(won ? '🎉 Niên thú bỏ chạy! Cả chợ được thưởng!' : '👹 Niên thú phá xong rồi đi mất. Lần sau ném pháo mạnh tay hơn nhé!', 'big');
    const paid = Math.min(n, ev.n0 + 2); // quỹ theo số người lúc Niên tới, gọi thêm nick phụ vào đập một cái cũng không phình quỹ
    for (const [tk, d] of ev.dmg) { // nửa quỹ chia đều, nửa chia theo công
      const p = core.players.get(tk); if (!p) continue;
      const amt = won ? Math.round((100000 * paid / n + 100000 * paid * d / sum) / 1000) * 1000 : 30000;
      p.money += amt; toast(p, `👹 Thưởng đuổi Niên thú: +${fmt(amt)}`, 'win');
      if (won) P.track(p, 'nien');
    }
  } else if (ev.kind === 'keoco') {
    const K = S.KEO, w = ev.pos === 0 ? -1 : ev.pos < 0 ? 0 : 1; let n = 0;
    for (const [tk, s] of ev.team) { const p = core.players.get(tk); if (!p || (ev.taps.get(tk) || 0) < K.MIN) continue; n++; const win = s === w, amt = win ? K.WIN : K.LOSE; p.money += amt; toast(p, `💪 ${win ? 'Phe bạn thắng' : w < 0 ? 'Hoà nhau' : 'Phe bạn thua'}: +${fmt(amt)}`, 'win'); P.track(p, 'keo'); if (win) P.track(p, 'keo_win'); }
    toastAll(!n ? '💪 Dây nằm im, chẳng ai kéo!' : w < 0 ? '💪 Hai phe kéo ngang nhau, HOÀ!' : `💪 PHE ${w ? 'XANH' : 'ĐỎ'} THẮNG KÉO CO!`, 'big');
  } else if (ev.kind === 'dovui') {
    const best = [...ev.got].sort((a, b) => b[1] - a[1])[0], p = best && core.players.get(best[0]);
    toastAll(p ? `❓ Hết câu đố! Giỏi nhất: ${p.name}, thưởng ${fmt(best[1])}.` : '❓ Hết câu đố, chẳng ai trả lời đúng. Bà Tám buồn hiu!');
  } else if (ev.kind === 'congan') {
    const caught = [];
    for (const p of online()) {
      if (inBet(p)) { const f = Math.min(p.money, 50000); p.money -= f; caught.push(p.name); toast(p, `👮 Bị phạt ${fmt(f)} vì tụ tập!`, 'lose'); }
      else if (ev.inside.has(p.token)) { p.money += 50000; toast(p, '🏃 Chạy kịp! Bà con thưởng 50.000 xu', 'win'); }
    }
    toastAll(caught.length ? `👮 Công an tóm được: ${caught.join(', ')}. Còn lại giải tán!` : '👮 Công an tới nơi thì chẳng còn ai. Chạy nhanh thật!', 'big');
  }
}
function walk(ev, step) { // đi vòng quanh chợ theo ROUTE
  const to = ROUTE[(ev.leg + 1) % ROUTE.length], d = Math.hypot(to.x - ev.x, to.y - ev.y);
  if (d <= step) { ev.x = to.x; ev.y = to.y; ev.leg = (ev.leg + 1) % ROUTE.length; } else { ev.x += (to.x - ev.x) / d * step; ev.y += (to.y - ev.y) / d * step; }
}
function snowHit(p) { const ev = G.ev; if (ev && ev.kind === 'snow') ev.score.set(p.token, (ev.score.get(p.token) || 0) + 1); }
const warOn = () => !!G.ev && G.ev.kind === 'snow';
function tug(p, t = now()) { // kéo co: mỗi lần bấm là một nhịp, bấm nhanh hơn 9 lần mỗi giây thì không tính thêm
  const ev = G.ev, K = S.KEO; if (!playing() || !ev || ev.kind !== 'keoco' || t - (p.lastTug || 0) < K.GAP) return; p.lastTug = t;
  if (!ev.team.has(p.token)) { const n = [0, 0]; for (const [tk, s] of ev.team) if ((core.players.get(tk) || {}).ws) n[s]++; ev.team.set(p.token, n[0] <= n[1] ? 0 : 1); }
  const s = ev.team.get(p.token); ev.taps.set(p.token, (ev.taps.get(p.token) || 0) + 1); ev.pos = core.clamp(ev.pos + (s ? 1 : -1) * K.FORCE / Math.max(1, pullers(ev, s)), -100, 100);
}
const pullers = (ev, s) => { let n = 0; for (const [tk, k] of ev.team) if (k === s && (ev.taps.get(tk) || 0) > 0 && (core.players.get(tk) || {}).ws) n++; return n; };
function reply(p, m) { // chọn đáp án đố vui, mỗi câu một lần
  const ev = G.ev, v = m.v; if (!playing() || !ev || ev.kind !== 'dovui' || ev.phase !== 'ask' || ev.ans.has(p.token) || ![0, 1, 2, 3].includes(v)) return; ev.ans.set(p.token, v);
}
function quizStep(ev, t) {
  const D = S.DOVUI; if (t < ev.next && !(ev.phase === 'ask' && online().length && online().every((p) => ev.ans.has(p.token)))) return;
  if (ev.phase === 'ask') {
    ev.phase = 'show'; ev.next = t + D.SHOW; let first = true;
    for (const [tk, v] of ev.ans) { const p = core.players.get(tk); if (!p) continue; if (v !== ev.qs[ev.i].right) { toast(p, '❌ Sai mất rồi!', 'lose'); continue; }
      const amt = D.WIN + (first ? D.FIRST : 0); p.money += amt; ev.got.set(tk, (ev.got.get(tk) || 0) + amt); toast(p, `✅ Đúng rồi${first ? ', nhanh nhất chợ' : ''}! +${fmt(amt)}`, 'win'); first = false; P.track(p, 'quiz'); }
    return;
  }
  if (++ev.i >= ev.qs.length) return finish(t);
  ev.phase = 'ask'; ev.ans = new Map(); ev.next = t + D.ASK;
}
function hit(p) { // nút hành động của sự kiện: kéo dây, hoặc ném pháo vào Niên thú
  const ev = G.ev, t = now(); if (ev && ev.kind === 'keoco') return tug(p, t);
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
  if (!ev && online().length) {
    if (warTime() && !G.war) { G.war = true; return start('snow', t); }
    if (party() && !G.party) { G.party = true; G.bag = []; toastAll('🎄 ĐẠI HỘI NOEL BẮT ĐẦU! 1 tiếng sự kiện liên tục, 21:00 đại chiến ném tuyết!', 'big'); return start('santa', t); }
  }
  if (!ev) {
    if (!online().length) { G.next = 0; return; }
    if (!G.next) G.next = t + rnd(2, 3) * 60000; // có người vào chợ vắng: sự kiện đầu tới sớm
    else if (t >= G.next) { if (!G.bag.length) G.bag = kinds().slice().sort(() => Math.random() - 0.5); start(G.bag.pop(), t); }
    return;
  }
  if (ev.kind === 'santa') {
    walk(ev, 62 * dt);
    if (t >= ev.nextDrop && t < ev.until - 5000 && ev.drops.length < 90) {
      ev.nextDrop = t + Math.max(350, 1100 - 110 * online().length);
      let x = ev.x + rnd(-14, 14), y = ev.y + rnd(-14, 14); if (S.solidAt(x, y)) { x = ev.x; y = ev.y; }
      ev.drops.push({ id: ev.id++, x: Math.round(x), y: Math.round(y), v: dropValue() });
    }
  }
  if (ev.drops) {
    for (const p of online()) if (!p.drive && !p.ride) for (let i = ev.drops.length - 1; i >= 0; i--) {
      const d = ev.drops[i]; if (!near(p, d, 13)) continue;
      ev.drops.splice(i, 1);
      const amt = Math.round(d.v * (1 + (perk(p, 'kinh_ram') ? 0.2 : 0) + (P.luck(p) === 'daicat' ? 0.2 : 0)));
      p.money += amt; ev.got.set(p.token, (ev.got.get(p.token) || 0) + amt);
      toast(p, `${ev.kind === 'santa' ? '🎁' : ev.kind === 'sao' ? '🌠' : '🧧'} +${fmt(amt)}`, 'win'); P.track(p, 'pick');
      if (d.v >= 200000) toastAll(`🎊 ${p.name} nhặt được ${ev.kind === 'santa' ? 'hộp quà' : ev.kind === 'sao' ? 'ngôi sao' : 'bao lì xì'} TO ${fmt(amt)}!`, 'big');
    }
    if (!ev.drops.length && ev.kind !== 'santa') return finish(t);
  } else if (ev.kind === 'nien') {
    walk(ev, 38 * dt);
    if (ev.hp <= 0) return finish(t);
  }
  if (ev.kind === 'dovui') return quizStep(ev, t);
  if (ev.kind === 'keoco') { // bên nào không có ai kéo thì dân làng vào kéo giúp
    const K = S.KEO, a = pullers(ev, 0), b = pullers(ev, 1); if (a || b) { if (!a) ev.pos -= K.NPC * K.FORCE * dt; if (!b) ev.pos += K.NPC * K.FORCE * dt; ev.pos = core.clamp(ev.pos, -100, 100); }
    if (Math.abs(ev.pos) >= 100) return finish(t);
  }
  if (t >= ev.until) finish(t);
}
module.exports = {
  KINDS, kinds, OPEN, snowHit, warOn, start, finish, hit, tick, state: G,
  open() { G.ev = null; G.next = 0; G.bag = []; G.war = G.party = false; shop.sale.until = 0; },
  tug, reply,
  handlers: { ev_hit: hit, ev_ans: reply },
  pending() { return 0; },
  pub(t) {
    const ev = G.ev; if (!ev) return null;
    const o = { kind: ev.kind, left: Math.max(0, ev.until - t) };
    if (ev.drops) o.drops = ev.drops.map((d) => [d.id, d.x, d.y, d.v >= 50000 ? 1 : 0]);
    if (ev.kind === 'santa') Object.assign(o, { x: Math.round(ev.x), y: Math.round(ev.y) });
    if (ev.kind === 'snow') o.top = [...ev.score].map(([tk, n]) => { const p = core.players.get(tk); return p && { id: p.id, name: p.name, n }; }).filter(Boolean).sort((a, b) => b.n - a.n).slice(0, 5);
    if (ev.kind === 'keoco') Object.assign(o, { pos: Math.round(ev.pos), n: [pullers(ev, 0), pullers(ev, 1)] });
    if (ev.kind === 'dovui') { const q = ev.qs[ev.i]; Object.assign(o, { ph: ev.phase, i: ev.i, of: ev.qs.length, next: Math.max(0, ev.next - t), n: ev.ans.size, q: q ? q.q : '', a: q ? q.a : [], right: ev.phase === 'show' && q ? q.right : -1 }); }
    if (ev.kind === 'nien') Object.assign(o, { x: Math.round(ev.x), y: Math.round(ev.y), hp: ev.hp, max: ev.max });
    return o;
  },
  me(p) { const ev = G.ev, k = ev && ev.kind; return { keo: k === 'keoco' && ev.team.has(p.token) ? { s: ev.team.get(p.token), n: ev.taps.get(p.token) || 0 } : null, dv: k === 'dovui' && ev.ans.has(p.token) ? ev.ans.get(p.token) : -1, snow: warOn() ? G.ev.score.get(p.token) || 0 : 0 }; },
};
