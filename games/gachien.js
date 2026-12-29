'use strict';
// GÀ CHIẾN: mỗi người nuôi một con, ngày tập mấy lượt, đem so tài với gà của người khác (kể cả người đang vắng) hoặc gà của dân làng.
// Không cược tiền. Trận đấu tính hết ở máy chủ rồi gửi từng đòn cho máy người chơi diễn lại.
const core = require('../lib/core');
const P = require('../lib/progress');
const { S, players, now, send, toast, playing, pay, fmt, clamp, isNum } = core;
const C = S.GACHIEN, CS = ['da', 'nh', 'be'];
const day = () => S.vnDay(core.time()), int = (x, a, b, d) => (isNum(x) ? clamp(Math.round(x), a, b) : d);
const clean = (d) => (!d || typeof d.n !== 'string' ? null : {
  n: core.cleanText(d.n, C.TEN) || 'Gà nhà', c: C.MAU[d.c] ? d.c : 0, da: int(d.da, C.TU, C.MAX, C.TU), nh: int(d.nh, C.TU, C.MAX, C.TU), be: int(d.be, C.TU, C.MAX, C.TU), pts: int(d.pts, 0, 9999, 1000), w: int(d.w, 0, 1e6, 0), l: int(d.l, 0, 1e6, 0),
  day: typeof d.day === 'string' ? d.day.slice(0, 10) : '', tap: int(d.tap, 0, C.TAP, 0), dau: int(d.dau, 0, C.DAU, 0), vs: (Array.isArray(d.vs) ? d.vs : []).filter((x) => typeof x === 'string').slice(0, C.DAU),
  log: (Array.isArray(d.log) ? d.log : []).filter((x) => x && typeof x.n === 'string' && isNum(x.at)).slice(0, 5).map((x) => ({ n: x.n.slice(0, 40), w: x.w ? 1 : 0, at: x.at })),
});
const today = (g) => { const d = day(); if (g.day !== d) Object.assign(g, { day: d, tap: 0, dau: 0, vs: [] }); return g; };
// một trận: trả về bên thắng và từng đòn [bên đánh, sát thương, 1 = trúng cựa]; sát thương 0 là hụt
const hpOf = (g) => 60 + g.be * 3;
function fight(a, b) {
  const g = [a, b], hp = g.map(hpOf), hits = []; let s = a.nh === b.nh ? (Math.random() < .5 ? 0 : 1) : a.nh > b.nh ? 0 : 1;
  for (let i = 0; i < C.DON && hp[0] > 0 && hp[1] > 0; i++, s = 1 - s) {
    const x = g[s], y = g[1 - s]; if (Math.random() >= clamp(.75 + (x.nh - y.nh) * .01, .45, .95)) { hits.push([s, 0, 0]); continue; }
    const crit = Math.random() < .12, d = Math.max(1, Math.round((3 + x.da * .35) * core.rnd(.8, 1.2) * (crit ? 1.8 : 1))); hp[1 - s] = Math.max(0, hp[1 - s] - d); hits.push([s, d, crit ? 1 : 0]);
  }
  const r = hp.map((h, i) => h / hpOf(g[i])); return { win: r[0] === r[1] ? (Math.random() < .5 ? 0 : 1) : r[0] > r[1] ? 0 : 1, hits };
}
const elo = (a, b, won) => Math.round(C.K * ((won ? 1 : 0) - 1 / (1 + 10 ** ((b - a) / 400))));
const NPC = C.LANG.map(([n, own, pts, v, c], i) => ({ id: 'lang' + i, own, g: { n, c, da: v, nh: v, be: v, pts, w: 0, l: 0 } }));
const all = () => [...players.values()].filter((p) => p.username && p.gc).map((p) => ({ id: p.id, own: p.name, g: p.gc, p }));
function rivals(p) { // năm đối thủ điểm gần mình nhất, mỗi con gặp tối đa hai trận một ngày
  const g = p.gc, n = (id) => g.vs.filter((x) => x === id).length;
  return [...all().filter((q) => q.id !== p.id), ...NPC].filter((q) => n(q.id) < C.GAP).sort((a, b) => Math.abs(a.g.pts - g.pts) - Math.abs(b.g.pts - g.pts)).slice(0, 5).sort((a, b) => b.g.pts - a.g.pts);
}
const face = (g) => ({ n: g.n, c: g.c, da: g.da, nh: g.nh, be: g.be, pts: g.pts });
function view(p, more) {
  if (!p.username) return; const g = p.gc && today(p.gc), top = all().filter((q) => q.g.w + q.g.l > 0).sort((a, b) => b.g.pts - a.g.pts).slice(0, 8).map((q) => ({ n: q.g.n, own: q.own, pts: q.g.pts, me: q.id === p.id ? 1 : 0 }));
  send(p, { t: 'gc', g: g || null, ds: g ? rivals(p).map((q) => ({ id: q.id, own: q.own, ...face(q.g) })) : [], top, ...more });
}
function nuoi(p, m) {
  if (!playing() || !p.username || p.gc || !Number.isInteger(m.c) || !C.MAU[m.c]) return; const n = core.cleanText(m.n, C.TEN); if (n.length < 2) return toast(p, 'Đặt tên cho gà đã nhé'); if (p.mute > now()) return toast(p, '🔇 Bạn đang bị khoá chat nên chưa đặt tên được', 'lose');
  if (!pay(p, C.GIA)) return toast(p, `Mua gà con hết ${fmt(C.GIA)}, bạn chưa đủ tiền`, 'lose'); p.gc = clean({ n, c: m.c, day: day() }); toast(p, `🐓 ${n} về nhà rồi, cho tập đi nào!`, 'win'); view(p);
}
function tap(p, m) {
  const g = p.gc; if (!playing() || !g || !CS.includes(m.k)) return; today(g); if (g.tap >= C.TAP) return toast(p, 'Hôm nay gà tập đủ rồi, cho nó nghỉ'); if (g[m.k] >= C.MAX) return toast(p, 'Chỉ số này đã tới mức cao nhất');
  if (!pay(p, C.TAP_GIA)) return toast(p, `Một lượt tập hết ${fmt(C.TAP_GIA)} tiền thóc`, 'lose'); g.tap++; g[m.k]++; view(p);
}
function dau(p, m) {
  const g = p.gc; if (!playing() || !g || typeof m.id !== 'string') return; today(g); if (now() - (p.lastGc || 0) < 1500) return; if (g.dau >= C.DAU) return toast(p, `Mỗi ngày đấu ${C.DAU} trận thôi, mai đấu tiếp nhé`);
  const q = rivals(p).find((x) => x.id === m.id); if (!q) return toast(p, 'Đối thủ này không còn trong danh sách'); p.lastGc = now(); g.dau++; g.vs.push(q.id);
  const me = face(g), foe = face(q.g), r = fight(g, q.g), won = r.win === 0, d = elo(g.pts, q.g.pts, won); g.pts = Math.max(0, g.pts + d); g[won ? 'w' : 'l']++;
  if (q.p) { const h = q.p.gc; h.pts = Math.max(0, h.pts + (won ? -C.THU : C.THU)); h.log.unshift({ n: `${g.n} (${p.name})`.slice(0, 40), w: won ? 0 : 1, at: now() }); h.log.length = Math.min(5, h.log.length); }
  if (won) { p.money += C.THUONG; P.track(p, 'gc_win'); } view(p, { tran: { me, foe: { ...foe, own: q.own }, hits: r.hits, won: won ? 1 : 0, d, tien: won ? C.THUONG : 0 } });
}
module.exports = { clean, fight, elo, hpOf, NPC, open() { }, tick() { }, pending() { return 0; }, pub() { return null; }, me() { return null; }, handlers: { gc_xem: (p) => view(p), gc_nuoi: nuoi, gc_tap: tap, gc_dau: dau } };
