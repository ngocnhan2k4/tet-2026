'use strict';
// OẲN TÙ TÌ: thách đấu người đứng gần, cược tay đôi. Nhà cái không ăn đồng nào.
// Không tính vào BXH tuần (tránh hai tài khoản tự dồn tiền cho nhau để leo hạng).
// Có tài khoản mới trong trận thì chơi cho vui, cược 0 xu (chặn lập tài khoản phụ rồi thua cố ý).
const core = require('../lib/core');
const P = require('../lib/progress');
const guard = require('../lib/guard');
const { S, players, now, toast, toastAll, near, fmt, playing } = core;

const INVITE = 15000, PICK = 9000, SHOW = 3500, MAX_TIE = 3;
const duels = new Map(); // token -> trận (cả hai người trỏ cùng một trận)
const other = (d, tk) => (d.a === tk ? d.b : d.a);
const beats = (x, y) => (x - y + 3) % 3 === 1; // 0 kéo, 1 búa, 2 bao: búa>kéo, bao>búa, kéo>bao

function close(d) { duels.delete(d.a); duels.delete(d.b); }
function invite(p, m) {
  const q = players.get(m.to), bet = m.amount | 0;
  if (!playing() || !q || q === p || !q.ws || !S.CHIPS.includes(bet)) return;
  const full = guard.room(p) < bet || guard.room(q) < bet, fun = guard.young(p) || guard.young(q) || full, amt = fun ? 0 : bet;
  if (!near(p, q, S.RPS_RANGE)) return toast(p, 'Lại gần hơn mới thách đấu được!');
  if (duels.has(p.token)) return toast(p, 'Bạn đang có một trận chưa xong!');
  if (duels.has(q.token)) return toast(p, `${q.name} đang bận oẳn tù tì với người khác`);
  if (now() - (p.lastInvite || 0) < 2000) return toast(p, 'Từ từ, vài giây nữa hãy thách tiếp'); // chống bấm liên tục làm phiền người khác
  if (p.money < amt) return toast(p, '💸 Không đủ tiền cược!');
  if (q.money < amt) return toast(p, `${q.name} không đủ ${fmt(amt)}, cược nhỏ hơn đi!`);
  p.lastInvite = now();
  const d = { a: p.token, b: q.token, amt, phase: 'invite', until: now() + INVITE, picks: {}, tie: 0, win: null, paid: true };
  duels.set(d.a, d); duels.set(d.b, d);
  if (fun) toast(p, guard.young(p) || guard.young(q) ? `🌱 ${guard.young(p) ? 'Bạn' : q.name} là tài khoản mới nên trận này chơi cho vui, không ăn tiền` : `🧧 Hôm nay ${guard.room(p) < bet ? 'bạn' : q.name} đã nhận đủ tiền từ người khác nên trận này chơi cho vui`);
  toast(q, `✊ ${p.name} thách bạn oẳn tù tì ${fun ? 'cho vui' : fmt(amt)}!`, 'secret');
}
function answer(p, m) {
  const d = duels.get(p.token); if (!d || d.phase !== 'invite') return;
  const a = players.get(d.a), b = players.get(d.b);
  if (!m.ok || p.token !== d.b) { close(d); toast(a, p === a ? 'Đã huỷ lời thách đấu' : `🙅 ${p.name} không chơi, sợ rồi!`); if (p === a) toast(b, `${a.name} rút lời thách đấu`); return; }
  if (a.money < d.amt || b.money < d.amt) { close(d); for (const x of [a, b]) toast(x, 'Có người không đủ tiền, huỷ trận'); return; }
  a.money -= d.amt; b.money -= d.amt; d.paid = false;
  d.phase = 'pick'; d.until = now() + PICK;
}
function pickHand(p, m) {
  const d = duels.get(p.token), v = m.v | 0;
  if (!d || d.phase !== 'pick' || v < 0 || v > 2 || d.picks[p.token] !== undefined) return;
  d.picks[p.token] = v;
  if (d.picks[other(d, p.token)] !== undefined) reveal(d, now());
}
function reveal(d, t) {
  for (const tk of [d.a, d.b]) if (d.picks[tk] === undefined) d.picks[tk] = Math.floor(Math.random() * 3); // hết giờ thì ra đại
  const x = d.picks[d.a], y = d.picks[d.b], a = players.get(d.a), b = players.get(d.b);
  d.phase = 'show'; d.until = t + SHOW; d.win = x === y ? null : beats(x, y) ? d.a : d.b;
  if (d.win === null) {
    if (++d.tie >= MAX_TIE) { a.money += d.amt; b.money += d.amt; d.paid = true; for (const z of [a, b]) toast(z, d.amt ? `🤝 Hoà ${MAX_TIE} lần, trả lại tiền cược` : `🤝 Hoà ${MAX_TIE} lần rồi, nghỉ thôi`); }
    return;
  }
  const w = players.get(d.win), l = players.get(other(d, d.win));
  w.money += d.amt * 2; d.paid = true; guard.gave(l, w, d.amt, 'oẳn tù tì');
  toast(w, `🏆 Thắng ${l.name}${d.amt ? `: +${fmt(d.amt)}` : '!'}`, 'win'); toast(l, `😵 Thua ${w.name}${d.amt ? `: -${fmt(d.amt)}` : ' rồi!'}`, 'lose');
  if (d.amt >= 500000) toastAll(`✊ ${w.name} hạ ${l.name} oẳn tù tì, ăn ${fmt(d.amt)}!`);
  if (d.amt) { w.stats.games++; l.stats.games++; }
  P.track(w, 'rps_play'); P.track(l, 'rps_play'); P.track(w, 'rps_win');
}
function tick(t) {
  for (const d of new Set(duels.values())) {
    if (t < d.until) continue;
    if (d.phase === 'invite') { close(d); toast(players.get(d.a), 'Không ai trả lời lời thách đấu'); }
    else if (d.phase === 'pick') reveal(d, t);
    else if (d.paid) close(d);
    else { d.picks = {}; d.phase = 'pick'; d.until = t + PICK; } // hoà: oẳn lại
  }
}
module.exports = {
  duels, beats, invite, answer, pickHand, reveal,
  open() { duels.clear(); },
  tick,
  handlers: { rps_invite: invite, rps_answer: answer, rps_pick: pickHand },
  pending(token) { const d = duels.get(token); return d && !d.paid ? d.amt : 0; },
  pub() { return null; },
  me(p) {
    const d = duels.get(p.token); if (!d) return { rps: null };
    const o = players.get(other(d, p.token)), show = d.phase === 'show';
    return { rps: { phase: d.phase, left: Math.max(0, d.until - now()), foe: o ? o.name : '?', foeId: o ? o.id : null, amt: d.amt, mineInvite: d.a === p.token, tie: d.tie, my: d.picks[p.token] ?? null, foePick: show ? d.picks[other(d, p.token)] : null, win: show ? (d.win === null ? 0 : d.win === p.token ? 1 : -1) : null } };
  },
};
