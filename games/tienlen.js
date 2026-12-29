'use strict';
// TIẾN LÊN: 3 chiếu, mỗi chiếu 4 chỗ, thiếu người thì NPC vào đánh cùng. Luật bài ở public/tienlen.js.
// Mỗi người đặt trước một mức cố định: nhất lời 1 phần, nhì lời nửa phần, ba mất nửa, bét mất hết; làng thu 5% tiền lời.
// Không tính vào BXH tuần (tránh nhiều tài khoản ngồi chung dồn tiền cho nhau).
const core = require('../lib/core');
const TL = require('../public/tienlen');
const { S, players, now, toast, toastAll, inZone, pay, fmt, playing } = core;

const guard = require('../lib/guard');
const P = require('../lib/progress');
const C = S.TIENLEN, BOTS = ['Bà Sáu', 'Chú Bảy', 'Cậu Út', 'Dì Mận', 'Bác Tám', 'Thím Ba'];
let tables = [];
const blank = (b, round = 0) => ({ b, round, phase: 'wait', until: 0, seats: [], turn: 0, last: null, pass: new Set(), rank: [], first: false });
const man = (s) => (s.tk ? players.get(s.tk) : null);
const find = (p) => { for (const tb of tables) { const i = tb.seats.findIndex((s) => s.tk === p.token); if (i >= 0 && tb.phase !== 'result') return { tb, i, s: tb.seats[i] }; } return null; };
const say = (tb, text, kind) => { for (const s of tb.seats) if (s.tk) toast(man(s), text, kind); };

const full = (p) => (P.ensureDay(p).tl || 0) >= C.DAY_WIN; // thắng ròng hôm nay đã chạm trần
const FULL_SAY = `🃏 Hôm nay bạn thắng tiến lên đủ ${fmt(C.DAY_WIN)} rồi, mai đánh tiếp nhé`;
function join(p, m) {
  const tb = Number.isInteger(m.b) ? tables[m.b] : null; if (!tb || !playing() || !inZone(p, 'tienlen')) return;
  if (find(p)) return toast(p, 'Bạn đang ngồi một chiếu rồi');
  if (tb.phase !== 'wait') return toast(p, 'Chiếu này đang đánh, chờ ván sau nhé');
  if (tb.seats.length >= 4) return toast(p, 'Chiếu đủ người rồi');
  if (full(p)) return toast(p, FULL_SAY);
  const bet = C.BETS[tb.b]; if (!pay(p, bet)) return toast(p, `💸 Chiếu này cần đặt ${fmt(bet)}`);
  tb.seats.push({ tk: p.token, name: p.name, hand: [], auto: false, miss: 0, go: false });
  const t = now(); if (tb.seats.length === 4) deal(tb, t); else if (tb.seats.length === 1) tb.until = t + C.WAIT; else say(tb, `🪑 ${p.name} ngồi vào chiếu`);
}
function leave(p) {
  const x = find(p); if (!x) return;
  if (x.tb.phase === 'play') { x.s.auto = true; hurry(x.tb); return toast(p, '🤖 Máy đánh giúp bạn tới hết ván'); }
  x.tb.seats.splice(x.i, 1); p.money += C.BETS[x.tb.b]; if (!x.tb.seats.length) x.tb.until = 0;
}
function go(p) { // khỏi chờ thêm người, cho NPC vào
  const x = find(p); if (!x || x.tb.phase !== 'wait') return;
  if (x.tb.seats.length < C.MIN[x.tb.b]) return toast(p, `Chiếu này cần ít nhất ${C.MIN[x.tb.b]} người thật`);
  x.s.go = true; if (x.tb.seats.every((s) => s.go)) deal(x.tb, now());
}
function again(p) { // bấm lúc xem kết quả: hết ván thì ngồi lại ngay, khỏi chờ
  for (const tb of tables) if (tb.phase === 'result') { const s = tb.seats.find((x) => x.tk === p.token); if (s) { s.again = !s.again; if (tb.seats.every((x) => !x.tk || x.again)) tb.until = Math.min(tb.until, now() + 1500); } }
}
function reseat(tb, t) {
  const nt = tables[tb.b] = blank(tb.b, tb.round), bet = C.BETS[tb.b];
  for (const s of tb.seats) { const p = s.again && man(s); if (!p || !p.ws || !inZone(p, 'tienlen') || find(p)) continue; if (full(p)) { toast(p, FULL_SAY); continue; } if (!pay(p, bet)) { toast(p, `💸 Chiếu này cần đặt ${fmt(bet)}`); continue; } nt.seats.push({ tk: p.token, name: p.name, hand: [], auto: false, miss: 0, go: true }); }
  if (nt.seats.length) { nt.until = t + C.WAIT; if (nt.seats.length >= C.MIN[nt.b]) deal(nt, t); }
}
function back(p) { const x = find(p); if (x && x.s.auto && inZone(p, 'tienlen')) { x.s.auto = false; x.s.miss = 0; if (x.tb.turn === x.i) x.tb.until = now() + C.TURN; } }

function deal(tb, t) {
  const names = BOTS.slice().sort(() => Math.random() - 0.5); while (tb.seats.length < 4) tb.seats.push({ tk: null, name: names.pop(), hand: [], auto: true });
  const d = [...Array(52).keys()]; for (let i = 51; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  for (let i = tb.seats.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [tb.seats[i], tb.seats[j]] = [tb.seats[j], tb.seats[i]]; }
  tb.seats.forEach((s, i) => { s.hand = TL.sort(d.slice(i * 13, i * 13 + 13)); });
  Object.assign(tb, { phase: 'play', round: tb.round + 1, last: null, pass: new Set(), rank: [], first: true, turn: tb.seats.findIndex((s) => s.hand.includes(TL.FIRST)) });
  clock(tb, t);
}
function clock(tb, t) { const s = tb.seats[tb.turn]; tb.until = t + (s.auto ? 1000 + Math.random() * 1000 : C.TURN); }
function hurry(tb) { if (tb.phase === 'play' && tb.seats[tb.turn].auto) tb.until = Math.min(tb.until, now() + 1200); }

// Một lượt: cards = null là bỏ lượt. Trả về câu báo lỗi, hoặc '' nếu xong
function act(tb, i, cards, t) {
  const s = tb.seats[i]; if (tb.phase !== 'play' || tb.turn !== i) return 'Chưa tới lượt bạn';
  if (!cards) { if (!tb.last) return 'Bạn đang được đánh trước, chọn bài đi'; tb.pass.add(i); }
  else {
    if (!Array.isArray(cards) || !cards.length || cards.length > 13 || new Set(cards).size !== cards.length || !cards.every((c) => Number.isInteger(c) && s.hand.includes(c))) return 'Chọn lại bài nhé';
    const ty = TL.type(cards); if (!ty) return 'Các lá này không thành bộ';
    if (tb.first && !cards.includes(TL.FIRST)) return 'Lượt đầu phải có lá 3 bích';
    if (tb.last && !TL.beats(ty, TL.type(tb.last.cards))) return 'Bộ này không đè được';
    if (tb.last && ty.t !== TL.type(tb.last.cards).t) say(tb, `💥 ${s.name} chặt ${tb.seats[tb.last.by].name} bằng ${TL.NAME[ty.t].toLowerCase()}!`, 'big');
    s.hand = s.hand.filter((c) => !cards.includes(c)); tb.last = { cards: TL.sort(cards), by: i }; tb.first = false;
    if (!s.hand.length) { tb.rank.push(i); if (tb.rank.length === 3) { tb.rank.push(tb.seats.findIndex((x) => x.hand.length)); finish(tb, t); return ''; } }
  }
  for (let k = 1; k <= 4; k++) { // tới người kế tiếp còn bài và chưa bỏ lượt; quay về người vừa đánh thì hết vòng
    let j = (i + k) % 4;
    if (j === tb.last.by) { tb.last = null; tb.pass.clear(); while (!tb.seats[j].hand.length) j = (j + 1) % 4; tb.turn = j; break; }
    if (tb.seats[j].hand.length && !tb.pass.has(j)) { tb.turn = j; break; }
  }
  clock(tb, t); return '';
}
function play(p, m) { const x = find(p); if (!x) return; const e = act(x.tb, x.i, m.c === null ? null : m.c || [], now()); if (e) toast(p, e); else { x.s.miss = 0; x.s.auto = false; } }
function finish(tb, t) {
  const bet = C.BETS[tb.b]; tb.phase = 'result'; tb.until = t + C.RESULT;
  // phần thắng lấy từ người thật cùng chiếu cũng tính vào giới hạn nhận trong ngày, kẻo tài khoản phụ cố tình thua
  const lost = (me) => tb.rank.reduce((s, i, r) => s + (tb.seats[i] !== me && man(tb.seats[i]) ? Math.max(0, bet - Math.round(bet * C.PAY[r])) : 0), 0);
  tb.rank.forEach((i, r) => {
    const s = tb.seats[i], p = man(s); s.out = Math.round(bet * C.PAY[r]) - bet; if (!p) return;
    const all = lost(s); let human = Math.min(Math.max(0, s.out), all), cutNew = 0; p.stats.games++;
    if (human) tb.rank.forEach((k, r2) => { // phần ăn từ tài khoản mới có hạn trong ngày, như tặng tiền
      const o = man(tb.seats[k]), l = o && o !== p ? Math.max(0, bet - Math.round(bet * C.PAY[r2])) : 0; if (!l || !guard.young(o)) return; const part = Math.round(human * l / all); cutNew += part - guard.fromYoung(o, p, part);
    });
    if (cutNew > 0) { human -= cutNew; s.out -= cutNew; toast(p, `🌱 Phần ăn từ tài khoản mới có hạn mỗi ngày, ${fmt(cutNew)} không được cộng`); }
    const over = Math.max(0, human - guard.room(p));
    if (over) { s.out -= over; toast(p, `🧧 Hôm nay bạn đã nhận đủ tiền từ người khác, phần ${fmt(over)} không được cộng`); }
    guard.receive(p, human - over);
    const d = P.ensureDay(p), cut = Math.max(0, (d.tl || 0) + s.out - C.DAY_WIN);
    if (s.out > 0 && cut > 0) { s.out -= Math.min(cut, s.out); toast(p, FULL_SAY); }
    d.tl = (d.tl || 0) + s.out;
    p.money += bet + s.out; toast(p, `🃏 Tiến lên: bạn về ${['NHẤT', 'nhì', 'ba', 'bét'][r]} → ${s.out > 0 ? '+' : ''}${fmt(s.out)}`, s.out > 0 ? 'win' : 'lose');
    if (r === 0 && bet >= 200000) toastAll(`🃏 ${p.name} về nhất chiếu tiến lên ${fmt(bet)}!`);
  });
}
function botMove(tb, i) {
  const s = tb.seats[i], min = Math.min(...tb.seats.filter((x, k) => k !== i && x.hand.length).map((x) => x.hand.length));
  return TL.think(s.hand, tb.last && tb.last.cards, min, tb.first);
}
function tickTable(tb, t) {
  if (tb.phase === 'wait') {
    for (let i = tb.seats.length - 1; i >= 0; i--) { const p = man(tb.seats[i]); if (!p || !p.ws || !inZone(p, 'tienlen')) { if (p) { p.money += C.BETS[tb.b]; toast(p, 'Bạn rời chiếu, trả lại tiền đặt'); } tb.seats.splice(i, 1); } } // đi mất thì trả tiền
    if (!tb.seats.length) tb.until = 0; else if (t >= tb.until) { if (tb.seats.length >= C.MIN[tb.b]) deal(tb, t); else tb.until = t + C.WAIT; }
    return;
  }
  if (tb.phase === 'result') { if (t >= tb.until) reseat(tb, t); return; }
  for (const s of tb.seats) if (s.tk && !s.auto) { const p = man(s); if (!p || !p.ws || !inZone(p, 'tienlen')) { s.auto = true; hurry(tb); if (p) toast(p, '🤖 Bạn rời chiếu, máy đánh giúp tới hết ván'); } }
  if (t < tb.until) return;
  const i = tb.turn, s = tb.seats[i]; let mv = botMove(tb, i);
  if (!s.auto) { if (++s.miss >= 2) { s.auto = true; toast(man(s), '🤖 Hết giờ hai lần, máy đánh giúp. Bấm "Tôi đánh tiếp" để giành lại'); } if (tb.last) mv = null; else if (!tb.first) mv = [s.hand[0]]; }
  if (act(tb, i, mv, t)) act(tb, i, tb.last ? null : [tb.first ? TL.FIRST : s.hand[0]], t);
}

module.exports = {
  zone: 'tienlen', tables: () => tables, act, deal, botMove, tickTable, blank,
  open() { tables = C.BETS.map((_, b) => blank(b)); }, tick(t) { for (const tb of tables) tickTable(tb, t); },
  handlers: { tl_join: join, tl_leave: leave, tl_go: go, tl_play: play, tl_back: back, tl_again: again },
  pending(token) { let s = 0; for (const tb of tables) if (tb.phase !== 'result' && tb.seats.some((x) => x.tk === token)) s += C.BETS[tb.b]; return s; },
  pub() { return null; },
  me(p) { // chỉ gửi cho người ở gần chiếu; bài trên tay chỉ chủ của nó thấy, tới lúc hết ván mới lật
    const near = inZone(p, 'tienlen'); if (!near && !find(p)) return { tl: null }; const t = now();
    return { tl: tables.map((tb) => { const i = tb.seats.findIndex((s) => s.tk === p.token), end = tb.phase === 'result'; return {
      ph: tb.phase, left: Math.max(0, tb.until - t), rd: tb.round, turn: tb.turn, last: tb.last, first: tb.first, rank: tb.rank, me: i, go: i >= 0 && !!tb.seats[i].go, again: i >= 0 && !!tb.seats[i].again, hand: i >= 0 ? tb.seats[i].hand : null,
      s: tb.seats.map((s, k) => ({ n: s.name, bot: !s.tk, auto: !!s.auto, c: s.hand.length, ps: tb.pass.has(k), h: end ? s.hand : null, out: end ? s.out : null })) }; }) };
  },
};
